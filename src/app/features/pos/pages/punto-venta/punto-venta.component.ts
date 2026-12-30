import { AfterViewInit, Component, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ProductosService, Producto } from '../../services/productos.service';
import { DepartamentosService } from '../../services/departamentos.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { VentasService } from "../../services/ventas.service";
import { AuthService } from "../../../../core/services/auth.service";
import { ConfiguracionPosService } from '../../services/configuracion-pos.service';
import { SupabaseService } from "../../../../core/services/supabase.service";
import { SucursalesService } from "../../services/sucursales.service";
import { environment } from "../../../../../environments/environment";

interface ItemVenta {
  producto: Producto;
  cantidad: number;
  subtotal: number;
}

@Component({
  selector: 'app-punto-venta',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <!-- Barra superior -->
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; width: 100%;">
      <h2 style="margin: 0; font-size: 1.2rem;">Caja Registradora</h2>
      <a routerLink="/pos/cierre-caja" class="btn-primary btn-sm"
         style="text-decoration: none; background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; padding: 8px 16px; border-radius: 6px;">
        🔒 Cerrar Turno
      </a>
    </div>

    <!-- Contenedor Principal -->
    <div class="pos-container">

      <!-- PANEL IZQUIERDO -->
      <div class="card panel-catalogo" style="display: flex; flex-direction: column; margin-bottom: 0;">
        <div class="pos-buscador" style="display: flex; gap: 12px; margin-bottom: 20px; background: var(--bg-body); padding: 12px; border-radius: 8px; border: 1px solid var(--border); position: relative;">
          <label style="font-weight: bold; color: var(--primary); margin: 0; display: flex; align-items: center;">Código:</label>
          <input
            #inputBusqueda
            type="text"
            placeholder="Escanea o ingresa el código..."
            style="flex: 1; font-size: 1.1rem; padding: 8px 12px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-main);"
            (keyup.enter)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">
          <button class="btn-success" style="padding: 8px 16px;" (click)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">✓ Agregar</button>

          <!-- Buscador manual -->
          <input
            #inputBuscarManual
            type="text"
            [ngModel]="busquedaManual()"
            (ngModelChange)="onBusquedaManual($event)"
            (keyup.escape)="cerrarBuscadorManual()"
            (keyup.enter)="seleccionarPrimerResultado()"
            placeholder="🔍 Buscar por nombre o código..."
            style="flex: 1; font-size: 1rem; padding: 8px 12px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-main);">
          <button class="btn-primary" style="padding: 8px 16px;" (click)="onBusquedaManual(busquedaManual())">🔍 Buscar</button>
          <button class="btn-primary" style="padding: 8px 16px; background: #fef3c7; color: #92400e; border: 1px solid #fcd34d;" (click)="abrirVentaLibre()">➕ Venta Libre</button>

          <!-- Dropdown de resultados -->
          @if (mostrarBuscadorManual() && busquedaManual().trim().length > 0) {
            <div style="position: absolute; top: 100%; left: 0; right: 0; z-index: 1000; background: var(--bg-card); border: 1px solid var(--border); border-radius: 8px; box-shadow: var(--shadow-md); max-height: 320px; overflow-y: auto; margin-top: 4px;">
              @if (productosManual().length === 0) {
                <div style="padding: 12px 16px; color: var(--text-muted); font-size: 0.9rem;">
                  No se encontraron productos para "{{ busquedaManual() }}".
                </div>
              } @else {
                @for (p of productosManual(); track p.id) {
                  <div (click)="seleccionarProductoManual(p)"
                       style="display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; cursor: pointer; border-bottom: 1px solid var(--border);"
                       onmouseover="this.style.background='var(--bg-body)'"
                       onmouseout="this.style.background='transparent'">
                    <div>
                      <div style="font-weight: 600; color: var(--text-main);">{{ p.nombre }}</div>
                      <div style="font-size: 0.8rem; color: var(--text-muted);">
                        Código: {{ p.codigo_barras }}
                        @if (p.departamento_id) {
                          · {{ obtenerNombreDepartamento(p.departamento_id) }}
                        }
                      </div>
                    </div>
                    <div style="text-align: right;">
                      <div style="font-weight: bold; color: var(--success);">$ {{ p.precio_venta | number:'1.0-0' }}</div>
                      <div style="font-size: 0.8rem;" [style.color]="p.stock_actual <= 0 ? 'var(--danger)' : 'var(--text-muted)'">
                        Stock: {{ p.stock_actual }} {{ p.unidad_medida }}
                      </div>
                    </div>
                  </div>
                }
              }
            </div>
          }
        </div>

        <div style="background: var(--bg-body); padding: 12px; border-radius: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.9rem; color: var(--text-muted);">Sucursal Activa:</span>
          <strong style="color: var(--primary);">
            @if (sucursalActiva()) {
              🏪 {{ obtenerNombreSucursal() }}
            } @else {
              ⚠️ No asignada
            }
          </strong>
        </div>

        <div class="table-container" style="flex: 1; overflow-y: auto;">
          <table>
            <thead style="position: sticky; top: 0; z-index: 10;">
            <tr>
              <th>Código</th>
              <th>Descripción del Producto</th>
              <th style="width: 100px;">Precio</th>
              <th style="width: 80px; text-align: center;">Cant.</th>
              <th style="width: 120px; text-align: right;">Importe</th>
            </tr>
            </thead>
            <tbody>
              @if (itemsVenta().length === 0) {
                <tr>
                  <td colspan="5" style="text-align: center; padding: 60px; color: var(--text-muted);">
                    Esperando primer escaneo...
                  </td>
                </tr>
              }
              @for (item of itemsVenta(); track item.producto.id) {
                <tr>
                  <td>{{ item.producto.codigo_barras }}</td>
                  <td><strong>{{ item.producto.nombre }}</strong></td>
                  <td>$ {{ item.producto.precio_venta | number:'1.0-0' }}</td>
                  <td style="text-align: center;">
                    <input type="number" [(ngModel)]="item.cantidad" (change)="actualizarCantidad(item)" min="1" style="width: 60px; text-align: center; padding: 4px;">
                  </td>
                  <td style="text-align: right; font-weight: bold; color: var(--success);">
                    $ {{ item.subtotal | number:'1.0-0' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- PANEL DERECHO -->
      <div class="card panel-ticket" style="display: flex; flex-direction: column; margin-bottom: 0; border-left: 4px solid var(--primary);">
        <h2 style="text-align: center; margin-bottom: 16px; font-size: 1.2rem;">🛒 Ticket Actual</h2>

        <div style="display: flex; gap: 8px; margin-bottom: 16px;">
          <button class="btn-sm"
                  [style.background]="metodoPago() === 'Efectivo' ? 'var(--primary)' : 'var(--bg-body)'"
                  [style.color]="metodoPago() === 'Efectivo' ? 'white' : 'var(--text-main)'"
                  style="flex: 1; border: 1px solid var(--border); padding: 8px 4px;"
                  (click)="metodoPago.set('Efectivo')">
            💵 Efectivo
          </button>
          <button class="btn-sm"
                  [style.background]="metodoPago() === 'Tarjeta' ? 'var(--primary)' : 'var(--bg-body)'"
                  [style.color]="metodoPago() === 'Tarjeta' ? 'white' : 'var(--text-main)'"
                  style="flex: 1; border: 1px solid var(--border); padding: 8px 4px;"
                  (click)="metodoPago.set('Tarjeta')">
            💳 Tarjeta
          </button>
        </div>

        <div style="flex: 1; overflow-y: auto; margin-bottom: 16px;">
          @if (itemsVenta().length === 0) {
            <div style="text-align: center; color: var(--text-muted); padding: 40px 0; font-size: 0.9rem;">
              Escanea un producto o<br>haz clic en el catálogo
            </div>
          }
          @for (item of itemsVenta(); track item.producto.id) {
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px dashed var(--border);">
              <div style="flex: 1;">
                <div style="font-weight: 600; font-size: 0.9rem;">{{ item.producto.nombre }}</div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">
                  $ {{ item.producto.precio_venta | number:'1.0-0' }} x {{ item.cantidad }}
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <strong style="min-width: 60px; text-align: right;">$ {{ item.subtotal | number:'1.0-0' }}</strong>
                <button class="btn-sm" style="padding: 2px 6px; background: #fee2e2; color: #ef4444;" (click)="quitarItem(item.producto.id!)">×</button>
              </div>
            </div>
          }
        </div>

        <div style="background: var(--bg-body); padding: 16px; border-radius: 8px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem;">
            <span>Subtotal:</span>
            <span>$ {{ subtotal() | number:'1.0-0' }}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem;">
            <span>IVA (19%):</span>
            <span>$ {{ iva() | number:'1.0-0' }}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 1.4rem; font-weight: bold; color: var(--success); margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border);">
            <span>Total:</span>
            <span>$ {{ total() | number:'1.0-0' }}</span>
          </div>
        </div>

        <div style="margin-top: 16px; padding: 12px; background: var(--bg-body); border-radius: 8px; border: 1px dashed var(--border);">
          <label style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 4px; display: block;">Código Fidelización (Opcional)</label>
          <input
            type="text"
            [(ngModel)]="codigoFidelizacion"
            (keyup.enter)="verificarDescuentos()"
            (blur)="verificarDescuentos()"
            placeholder="Ej: CLI-0001"
            style="width: 100%; padding: 8px; font-size: 0.9rem; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-main);">
        </div>

        @if (cuponDisponible()) {
          <div style="margin-top: 12px; padding: 12px; background: var(--warning-light); border-radius: 8px; border: 1px solid var(--warning);">
            <p style="margin: 0 0 8px 0; font-size: 0.85rem; font-weight: bold; color: #92400e;">
              🎟️ Descuento del {{ cuponDisponible().porcentaje }}% disponible
            </p>
            <button class="btn-sm"
                    [style.background]="descuentoAplicado() ? 'var(--success)' : 'var(--warning)'"
                    style="width: 100%; color: white;"
                    (click)="aplicarDescuento()">
              {{ descuentoAplicado() ? '✅ Descuento Aplicado' : 'Aplicar Descuento' }}
            </button>
          </div>
        }

        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 16px;">
          <button class="btn-success" style="padding: 16px; font-size: 1.2rem; font-weight: bold;" (click)="cobrar()" [disabled]="itemsVenta().length === 0">
            💵 COBRAR
          </button>
          <button class="btn-danger" style="padding: 10px; background: transparent; border: 1px solid var(--danger); color: var(--danger);" (click)="cancelarVenta()" [disabled]="itemsVenta().length === 0">
            Cancelar Venta
          </button>
          <button class="btn-primary" style="padding: 8px; background: transparent; border: 1px solid var(--border); color: var(--text-muted);" (click)="reimprimirUltimoTicket()" [disabled]="!ultimaVenta">
            🖨️ Reimprimir Último Ticket
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL VENTA LIBRE -->
    @if (modalVentaLibre()) {
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);">
        <div class="card" style="width: 90%; max-width: 400px; margin: 0;">
          <h2 style="margin-bottom: 20px;">➕ Venta a Granel / Libre</h2>
          <div class="form-group">
            <label>Descripción (Opcional)</label>
            <input type="text" [(ngModel)]="descripcionLibre" placeholder="Ej: Hielo a granel, Queso, etc.">
          </div>
          <div class="form-group">
            <label>Monto a Cobrar</label>
            <input type="number" [(ngModel)]="montoLibre" placeholder="0" style="font-size: 1.5rem; padding: 12px; font-weight: bold; color: var(--success);">
          </div>
          <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button class="btn-success" style="flex: 1;" (click)="agregarVentaLibre()">Agregar al Ticket</button>
            <button class="btn-danger" style="flex: 1; background: #f1f5f9; color: #475569;" (click)="modalVentaLibre.set(false)">Cancelar</button>
          </div>
        </div>
      </div>
    }
  `,
  styleUrls: ['./punto-venta.component.css']
})
export class PuntoVentaComponent implements AfterViewInit {
  private productosSvc = inject(ProductosService);
  public departamentos = inject(DepartamentosService);
  public notify = inject(NotificationService);
  private ventasSvc = inject(VentasService);
  private authSvc = inject(AuthService);
  public configuracionSvc = inject(ConfiguracionPosService);
  private router = inject(Router);
  private supa = inject(SupabaseService);
  public sucursalesSvc = inject(SucursalesService);


  @ViewChild('inputBusqueda') inputBusqueda!: ElementRef<HTMLInputElement>;
  @ViewChild('inputBuscarManual') inputBuscarManual!: ElementRef<HTMLInputElement>;

  itemsVenta = signal<ItemVenta[]>([]);
  filtroDepartamento = signal<string>('');
  ultimoProductoId = signal<string | null>(null);
  mostrarCatalogo = signal<boolean>(false);
  subtotal = signal(0);
  iva = signal(0);
  total = signal(0);
  codigoFidelizacion = '';
  metodoPago = signal<string>('Efectivo');
  sucursalActiva = signal<string | null>(null);
  modalVentaLibre = signal<boolean>(false);
  montoLibre: number | null = null;
  descripcionLibre = '';
  ultimaVenta: any = null;
  ultimosDetalles: any[] = [];
  descuentoFidelizacion = signal<number>(0);
  descuentoAplicado = signal<boolean>(false);
  cuponDisponible = signal<any>(null);

  // Buscador manual de productos
  busquedaManual = signal<string>('');
  productosManual = signal<Producto[]>([]);
  mostrarBuscadorManual = signal<boolean>(false);

  async ngAfterViewInit() {
    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);
    const user = this.authSvc.usuarioActual();
    if (user) {
      if (user.sucursal_id) {
        this.sucursalActiva.set(user.sucursal_id);
      } else if (user.negocio_id) {
        const { data } = await this.supa.supabase
          .from('sucursales')
          .select('id')
          .eq('negocio_id', user.negocio_id)
          .limit(1)
          .maybeSingle();
        if (data) {
          this.sucursalActiva.set(data.id);
        }
      }
    }
    if (this.supa.supabase) {
      const { data } = await this.supa.supabase
        .from('cortes_caja')
        .select('id')
        .eq('usuario_id', this.authSvc.usuarioActual()?.id)
        .eq('estado', 'abierto')
        .single();
      if (!data) {
        this.notify.warning('Debes abrir la caja antes de vender.');
        this.router.navigate(['/pos/apertura']);
      }
    }
  }

  procesarEntrada(valor: string) {
    const valorLimpio = valor.trim();
    if (!valorLimpio) return;
    this.mostrarCatalogo.set(true);
    let producto = this.productosSvc.productos().find(p => p.codigo_barras === valorLimpio);
    if (!producto) {
      producto = this.productosSvc.productos().find(p => p.nombre.toLowerCase().includes(valorLimpio.toLowerCase()));
    }
    if (producto) {
      this.agregarAlCarrito(producto);
      this.cerrarBuscadorManual();
    } else {
      // Fallback: abrir buscador manual con el texto ingresado
      this.busquedaManual.set(valorLimpio);
      this.buscarProductoManual(valorLimpio);
      this.notify.warning(`Código "${valorLimpio}" no encontrado. Selecciona un producto de la lista.`);
    }
    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 50);
  }

  // ---- Buscador manual ----
  onBusquedaManual(term: string) {
    this.busquedaManual.set(term);
    this.buscarProductoManual(term);
  }

  buscarProductoManual(term: string) {
    const t = (term ?? '').trim().toLowerCase();
    if (!t) {
      this.productosManual.set([]);
      this.mostrarBuscadorManual.set(false);
      return;
    }

    const encontrados = this.productosSvc.productos().filter(p =>
      p.codigo_barras?.toLowerCase().includes(t) ||
      p.nombre?.toLowerCase().includes(t)
    ).slice(0, 30);

    this.productosManual.set(encontrados);
    this.mostrarBuscadorManual.set(true);
  }

  seleccionarProductoManual(p: Producto) {
    this.agregarAlCarrito(p);
    this.cerrarBuscadorManual();
    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 50);
  }

  seleccionarPrimerResultado() {
    const lista = this.productosManual();
    if (lista.length > 0) this.seleccionarProductoManual(lista[0]);
  }

  cerrarBuscadorManual() {
    this.busquedaManual.set('');
    this.productosManual.set([]);
    this.mostrarBuscadorManual.set(false);
  }

  obtenerNombreDepartamento(id?: string): string {
    if (!id) return '';
    return this.departamentos.departamentos().find(d => d.id === id)?.nombre || '';
  }

  agregarAlCarrito(producto: Producto) {
    if (producto.stock_actual <= 0) {
      this.notify.error(`No hay stock disponible de ${producto.nombre}`);
      return;
    }
    const items = this.itemsVenta();
    const existente = items.find(i => i.producto.id === producto.id);
    if (existente) {
      if (existente.cantidad >= producto.stock_actual) {
        this.notify.warning(`Solo quedan ${producto.stock_actual} unidades de ${producto.nombre}`);
        return;
      }
      existente.cantidad++;
      existente.subtotal = existente.cantidad * existente.producto.precio_venta;
      this.itemsVenta.set([...items]);
    } else {
      this.itemsVenta.set([...items, { producto, cantidad: 1, subtotal: producto.precio_venta }]);
    }
    this.ultimoProductoId.set(producto.id!);
    this.calcularTotales();
    this.inputBusqueda.nativeElement.focus();
  }

  quitarItem(productoId: string) {
    this.itemsVenta.update(items => items.filter(i => i.producto.id !== productoId));
    if (this.ultimoProductoId() === productoId) {
      this.ultimoProductoId.set(null);
    }
    this.calcularTotales();
  }

  calcularTotales() {
    const totalConIva = this.itemsVenta().reduce((acc, item) => acc + item.subtotal, 0);

    let totalConDescuento = totalConIva;
    if (this.descuentoAplicado() && this.cuponDisponible()) {
      const porcentaje = this.cuponDisponible().porcentaje;
      totalConDescuento = totalConIva * (1 - porcentaje / 100);
    }

    const subtotalSinIva = Math.round(totalConDescuento / 1.19);
    const ivaCalculado = totalConDescuento - subtotalSinIva;

    this.subtotal.set(subtotalSinIva);
    this.iva.set(ivaCalculado);
    this.total.set(Math.round(totalConDescuento));
  }

  async cobrar() {
    if (this.itemsVenta().length === 0) return;
    if (!this.sucursalActiva()) {
      return this.notify.error('No se ha asignado una sucursal a este usuario.');
    }

    try {
      const venta = {
        subtotal: this.subtotal(),
        iva: this.iva(),
        total: this.total(),
        metodo_pago: this.metodoPago(),
        sucursal_id: this.sucursalActiva(),
        cliente_fidelizacion: this.codigoFidelizacion.trim() || null
      };

      const detalles = this.itemsVenta().map(item => ({
        producto_id: item.producto.id?.startsWith('granel-') ? null : item.producto.id,
        cantidad: item.cantidad,
        precio_unitario: item.producto.precio_venta,
        subtotal: item.subtotal,
        es_granel: item.producto.id?.startsWith('granel-') || false
      }));

      const resultado = await this.ventasSvc.registrarVenta(venta, detalles);

      if (this.codigoFidelizacion.trim() !== '') {
        await this.enviarAFidelizacion(
          this.codigoFidelizacion.trim(),
          this.total(),
          resultado.folio
        );
      }

      const ventaParaTicket = {
        ...venta,
        folio: resultado.folio
      };

      this.ultimaVenta = {
        folio: resultado.folio,
        subtotal: this.subtotal(),
        iva: this.iva(),
        total: this.total()
      };
      this.ultimosDetalles = this.itemsVenta().map(item => ({
        producto: { nombre: item.producto.nombre },
        cantidad: item.cantidad,
        subtotal: item.subtotal
      }));

      this.imprimirTicket(ventaParaTicket, this.itemsVenta());

      this.notify.success(`Venta ${resultado.folio} cobrada y stock actualizado.`);

      this.itemsVenta.set([]);
      this.ultimoProductoId.set(null);
      this.calcularTotales();
      this.mostrarCatalogo.set(false);
      this.codigoFidelizacion = '';
      this.metodoPago.set('Efectivo');
      this.inputBusqueda.nativeElement.value = '';
      this.cuponDisponible.set(null);
      this.descuentoAplicado.set(false);
      this.cerrarBuscadorManual();

      setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);

    } catch (error: any) {
      this.notify.error('Error al procesar la venta: ' + error.message);
    }
  }

  async enviarAFidelizacion(codigoCliente: string, montoTotal: number, folioVenta: string) {
    const urlFidelizacion = `${environment.fidelizacionUrl}/functions/v1/recibir-venta-pos`;
    const keyFidelizacion = environment.fidelizacionKey;
    try {
      const response = await fetch(urlFidelizacion, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': keyFidelizacion },
        body: JSON.stringify({ codigoCliente, montoTotal, folioVenta })
      });
      if (response.ok) {
        this.notify.success('Compra sumada al sistema de fidelización');
      } else {
        const errorData = await response.json();
        this.notify.warning('No se pudo sumar a fidelización: ' + errorData.error);
      }
    } catch (error) {
      console.error('Error conectando a fidelización', error);
      this.notify.warning('Error de red al conectar con fidelización');
    }
  }

  cancelarVenta() {
    if (confirm('¿Cancelar la venta actual?')) {
      this.itemsVenta.set([]);
      this.ultimoProductoId.set(null);
      this.calcularTotales();
      this.filtroDepartamento.set('');
      this.mostrarCatalogo.set(false);
      this.inputBusqueda.nativeElement.value = '';
      this.cuponDisponible.set(null);
      this.descuentoAplicado.set(false);
      this.cerrarBuscadorManual();
    }
  }

  @HostListener('window:keydown', ['$event'])
  manejarTeclado(event: KeyboardEvent) {
    const idUltimo = this.ultimoProductoId();
    if (!idUltimo) return;
    const item = this.itemsVenta().find(i => i.producto.id === idUltimo);
    if (!item) return;
    if (event.key === '+' || event.key === 'Add') {
      event.preventDefault();
      if (item.cantidad >= item.producto.stock_actual) {
        this.notify.warning(`Stock máximo alcanzado para ${item.producto.nombre}`);
        return;
      }
      item.cantidad++;
      item.subtotal = item.cantidad * item.producto.precio_venta;
      this.itemsVenta.set([...this.itemsVenta()]);
      this.calcularTotales();
    }
    if (event.key === '-' || event.key === 'Subtract') {
      event.preventDefault();
      if (item.cantidad > 1) {
        item.cantidad--;
        item.subtotal = item.cantidad * item.producto.precio_venta;
        this.itemsVenta.set([...this.itemsVenta()]);
        this.calcularTotales();
      } else {
        this.quitarItem(idUltimo);
      }
    }
    if (event.key === 'Delete' || event.key === 'Del') {
      event.preventDefault();
      this.quitarItem(idUltimo);
    }
  }

  actualizarCantidad(item: ItemVenta) {
    if (item.cantidad < 1) item.cantidad = 1;
    if (item.cantidad > item.producto.stock_actual) {
      item.cantidad = item.producto.stock_actual;
      this.notify.warning('No hay suficiente stock');
    }
    item.subtotal = item.cantidad * item.producto.precio_venta;
    this.itemsVenta.set([...this.itemsVenta()]);
    this.calcularTotales();
  }

  imprimirTicket(ventaData: any, detalles: any[]) {
    const config = this.configuracionSvc.config();
    const usuario = this.authSvc.usuarioActual()?.nombre || 'Cajero';
    const fecha = new Date().toLocaleString();
    const sucursal = this.obtenerNombreSucursal();

    const nombreNegocio = this.escapeHtml(config?.nombre_negocio || 'MI NEGOCIO');
    const tituloTicket  = this.escapeHtml(config?.ticket_titulo || 'TICKET DE VENTA');
    const mensajeTicket = this.escapeHtml(config?.ticket_mensaje || '¡¡Gracias por su compra!');
    const usuarioHtml   = this.escapeHtml(usuario);
    const sucursalHtml  = this.escapeHtml(sucursal);
    const fechaHtml     = this.escapeHtml(fecha);
    const folioHtml     = this.escapeHtml(ventaData.folio);

    let filasHtml = '';
    detalles.forEach(d => {
      filasHtml += `
        <tr>
          <td>${this.escapeHtml(d.cantidad)}</td>
          <td>${this.escapeHtml(d.producto.nombre)}</td>
          <td style="text-align: right;">$${this.escapeHtml(d.subtotal.toFixed(0))}</td>
        </tr>
      `;
    });

    const ticketHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          @page { margin: 0; }
          body { font-family: 'Courier New', Courier, monospace; width: 72mm; margin: 0; padding: 5mm; font-size: 12px; color: #000; }
          .text-center { text-align: center; }
          .bold { font-weight: bold; }
          .line { border-top: 1px dashed #000; margin: 5px 0; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { text-align: left; border-bottom: 1px solid #000; padding-bottom: 2px; }
          td { padding: 2px 0; }
          .total { font-size: 16px; font-weight: bold; text-align: right; margin-top: 10px; }
        </style>
      </head>
      <body>
        <div class="text-center bold" style="font-size: 16px;">${nombreNegocio}</div>
        <div class="text-center">${tituloTicket}</div>
        <div class="text-center" style="font-size: 10px;">Sucursal: ${sucursalHtml}</div>
        <div class="text-center">${fechaHtml}</div>
        <div class="text-center">Atendido por: ${usuarioHtml}</div>
        <div class="line"></div>
        <div class="bold">Folio: ${folioHtml}</div>
        <div class="line"></div>
        <table>
          <thead><tr><th width="15%">Cant</th><th width="60%">Producto</th><th width="25%" style="text-align: right;">Total</th></tr></thead>
          <tbody>${filasHtml}</tbody>
        </table>
        <div class="line"></div>
        <div style="text-align: right; margin-top: 5px;">
          <div>Subtotal: $${this.escapeHtml(ventaData.subtotal.toFixed(0))}</div>
          <div>IVA (19%): $${this.escapeHtml(ventaData.iva.toFixed(0))}</div>
          <div class="total">TOTAL: $${this.escapeHtml(ventaData.total.toFixed(0))}</div>
        </div>
        <div class="line"></div>
        <div class="text-center" style="margin-top: 10px; font-size: 10px;">${mensajeTicket}</div>
      </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(ticketHtml);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (e) {
        console.error('Error al imprimir', e);
      }
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 500);
    }, 300);
  }

  obtenerNombreSucursal(): string {
    const idSucursal = this.sucursalActiva();
    if (!idSucursal) return 'No asignada';
    const sucursal = this.sucursalesSvc.sucursales().find(s => s.id === idSucursal);
    return sucursal ? sucursal.nombre : idSucursal;
  }

  abrirVentaLibre() {
    this.descripcionLibre = '';
    this.montoLibre = null;
    this.modalVentaLibre.set(true);
  }

  agregarVentaLibre() {
    if (!this.montoLibre || this.montoLibre <= 0) {
      return this.notify.error('Ingresa un monto válido');
    }
    const descripcion = this.descripcionLibre.trim() || 'Venta a Granel';
    const productoGenerico: Producto = {
      id: 'granel-' + Date.now(),
      codigo_barras: 'GRANEL',
      nombre: descripcion,
      precio_venta: this.montoLibre,
      stock_actual: 9999,
      unidad_medida: 'PZA',
      precio_compra: 0,
      stock_minimo: 0,
      impuesto_porcentaje: 0,
      es_granel: true,
      activo: true
    };
    const nuevoItem: ItemVenta = {
      producto: productoGenerico,
      cantidad: 1,
      subtotal: this.montoLibre
    };
    this.itemsVenta.update(list => [...list, nuevoItem]);
    this.ultimoProductoId.set(nuevoItem.producto.id!);
    this.calcularTotales();
    this.modalVentaLibre.set(false);
  }

  reimprimirUltimoTicket() {
    if (!this.ultimaVenta || !this.ultimosDetalles.length) {
      return this.notify.warning('No hay un ticket reciente para reimprimir');
    }
    this.imprimirTicket(this.ultimaVenta, this.ultimosDetalles);
    this.notify.info('Reimprimiendo último ticket...');
  }

  async verificarDescuentos(): Promise<void> {
    const codigo = this.codigoFidelizacion.trim();

    if (!codigo) {
      this.cuponDisponible.set(null);
      this.descuentoAplicado.set(false);
      return;
    }

    try {
      const response = await fetch(
        `${environment.fidelizacionUrl}/functions/v1/obtener-descuentos-cliente`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': environment.fidelizacionKey
          },
          body: JSON.stringify({ codigoCliente: codigo })
        }
      );

      if (!response.ok) {
        this.cuponDisponible.set(null);
        this.descuentoAplicado.set(false);
        return;
      }

      const data = await response.json();

      if (data.descuentos && data.descuentos.length > 0) {
        const mejorDescuento = data.descuentos[0];
        this.cuponDisponible.set(mejorDescuento);
        this.notify.info(`🎟️ Cliente ${data.cliente?.nombre || 'desconocido'} tiene un descuento del ${mejorDescuento.porcentaje}% disponible.`);
      } else {
        this.cuponDisponible.set(null);
        this.descuentoAplicado.set(false);
      }

    } catch (e) {
      console.error('Error consultando fidelización', e);
      this.cuponDisponible.set(null);
      this.descuentoAplicado.set(false);
    }
  }

  aplicarDescuento() {
    this.descuentoAplicado.set(!this.descuentoAplicado());
    this.calcularTotales();
  }

  private escapeHtml(valor: unknown): string {
    if (valor === null || valor === undefined) return '';
    return String(valor)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
