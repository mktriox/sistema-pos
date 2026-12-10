import { AfterViewInit, Component, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {Router, RouterLink} from '@angular/router'; // <-- IMPORTANTE: Necesario para el botón "Cerrar Turno"
import { ProductosService, Producto } from '../../services/productos.service';
import { DepartamentosService } from '../../services/departamentos.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { VentasService } from "../../services/ventas.service";
import { AuthService } from "../../../../core/services/auth.service";
import { ConfiguracionPosService } from '../../services/configuracion-pos.service';
import {SupabaseService} from "../../../../core/services/supabase.service";

interface ItemVenta {
  producto: Producto;
  cantidad: number;
  subtotal: number;
}

@Component({
  selector: 'app-punto-venta',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink], // <-- Añadido RouterLink
  template: `
    <!-- Barra superior de la caja (AHORA BIEN POSICIONADA) -->
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
      <h2 style="margin: 0; font-size: 1.2rem;">Caja Registradora</h2>
      <div style="display: flex; gap: 12px;">
        <a routerLink="/pos/cierre-caja" class="btn-primary btn-sm" style="text-decoration: none; background: #fef3c7; color: #92400e; border: 1px solid #fcd34d;">
          🔒 Cerrar Turno
        </a>
      </div>
    </div>

    <!-- Contenedor Principal del Grid (SOLO UNO) -->
    <div class="pos-container">

      <!-- PANEL IZQUIERDO: Tabla de Venta -->
      <div class="card panel-catalogo" style="display: flex; flex-direction: column; margin-bottom: 0; padding: 20px; overflow: hidden;">

        <!-- Buscador -->
        <div class="pos-buscador" style="display: flex; gap: 12px; margin-bottom: 20px; background: var(--bg-body); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
          <label style="font-weight: bold; color: var(--primary); margin: 0; display: flex; align-items: center;">Código:</label>
          <input
            #inputBusqueda
            type="text"
            placeholder="Escanea o ingresa el código..."
            style="flex: 1; font-size: 1.1rem; padding: 8px 12px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-main);"
            (keyup.enter)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">
          <button class="btn-success" style="padding: 8px 16px;" (click)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">✓ Agregar</button>
        </div>

        <!-- Tabla de productos -->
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
                  <td colspan="5" style="text-align: center; padding: 60px; color: var(--text-muted); font-size: 1.1rem;">
                    <span style="font-size: 3rem; display: block; margin-bottom: 12px; opacity: 0.3;">🛒</span>
                    Esperando primer escaneo...
                  </td>
                </tr>
              }
              @for (item of itemsVenta(); track item.producto.id) {
                <tr
                  [style.background]="ultimoProductoId() === item.producto.id ? 'var(--primary-light)' : 'transparent'"
                  (click)="ultimoProductoId.set(item.producto.id!)"
                  style="cursor: pointer;">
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

        <!-- Botonera Departamentos -->
        <div style="display: flex; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border);">
          @for (d of departamentos.departamentos(); track d.id) {
            <button class="btn-sm" style="background: var(--bg-hover); color: var(--text-main); border: 1px solid var(--border);" (click)="filtroDepartamento.set(d.id!); mostrarCatalogo.set(true)">
              {{ d.nombre }}
            </button>
          }
          <button class="btn-sm" style="background: var(--bg-hover); color: var(--text-main); border: 1px solid var(--border);" (click)="filtroDepartamento.set(''); mostrarCatalogo.set(true)">
            Ver Catálogo
          </button>
        </div>
      </div>

      <!-- PANEL DERECHO: Ticket y Cobro -->
      <div class="card panel-ticket"
           style="display: flex; flex-direction: column; margin-bottom: 0; padding: 20px; border-left: 4px solid var(--primary);">
        <h2 style="text-align: center; margin-bottom: 16px; font-size: 1.2rem;">🛒 Ticket Actual</h2>

        <!-- Selector de Método de Pago -->
        <div style="display: flex; gap: 8px; margin-bottom: 16px;">
          <button class="btn-sm"
                  [style.background]="metodoPago() === 'Efectivo' ? 'var(--primary)' : 'var(--bg-body)'"
                  [style.color]="metodoPago() === 'Efectivo' ? 'white' : 'var(--text-main)'"
                  style="flex: 1; border: 1px solid var(--border);"
                  (click)="metodoPago.set('Efectivo')">
            💵 Efectivo
          </button>
          <button class="btn-sm"
                  [style.background]="metodoPago() === 'Tarjeta' ? 'var(--primary)' : 'var(--bg-body)'"
                  [style.color]="metodoPago() === 'Tarjeta' ? 'white' : 'var(--text-main)'"
                  style="flex: 1; border: 1px solid var(--border);"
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
            <div
              [style.background]="ultimoProductoId() === item.producto.id ? 'var(--bg-hover)' : 'transparent'"
              [style.border-left]="ultimoProductoId() === item.producto.id ? '3px solid var(--primary)' : '3px solid transparent'"
              style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px dashed var(--border); transition: all 0.2s; cursor: pointer;"
              (click)="ultimoProductoId.set(item.producto.id!)">
              <div style="flex: 1;">
                <div style="font-weight: 600; font-size: 0.9rem;">{{ item.producto.nombre }}</div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">$ {{ item.producto.precio_venta | number:'1.0-0' }} x {{ item.cantidad }}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <strong style="min-width: 60px; text-align: right;">$ {{ item.subtotal | number:'1.0-0' }}</strong>
                <button class="btn-sm" style="padding: 2px 6px; background: #fee2e2; color: #ef4444;" (click)="quitarItem(item.producto.id!); $event.stopPropagation()">×</button>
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

        <!-- Campo de Fidelización -->
        <div style="margin-top: 16px; padding: 12px; background: var(--bg-body); border-radius: 8px; border: 1px dashed var(--border);">
          <label style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 4px; display: block;">Código Fidelización (Opcional)</label>
          <input
            type="text"
            [(ngModel)]="codigoFidelizacion"
            placeholder="Ej: CLI-0001"
            style="width: 100%; padding: 8px; font-size: 0.9rem; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-main);">
        </div>

        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 16px;">
          <button class="btn-success" style="padding: 16px; font-size: 1.2rem; font-weight: bold;" (click)="cobrar()" [disabled]="itemsVenta().length === 0">
            💵 COBRAR
          </button>
          <button class="btn-danger" style="padding: 10px; background: transparent; border: 1px solid var(--danger); color: var(--danger);" (click)="cancelarVenta()" [disabled]="itemsVenta().length === 0">
            Cancelar Venta
          </button>
        </div>
      </div>

    </div>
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

  @ViewChild('inputBusqueda') inputBusqueda!: ElementRef<HTMLInputElement>;

  itemsVenta = signal<ItemVenta[]>([]);
  filtroDepartamento = signal<string>('');
  ultimoProductoId = signal<string | null>(null);
  mostrarCatalogo = signal<boolean>(false);
  subtotal = signal(0);
  iva = signal(0);
  total = signal(0);
  codigoFidelizacion = '';
  metodoPago = signal<string>('Efectivo'); // Corregido el typo

  async ngAfterViewInit() {
    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);

    //Verificar si hay caja abierta antes de permitir vender
    if (this.supa.supabase){
      const { data } = await this.supa.supabase
        .from('cortes_caja')
        .select('id')
        .eq('usuario_id', this.authSvc.usuarioActual()?.id)
        .eq('estado','abierto')
        .single();
      if(!data){
        this.notify.warning('Debes abrir la caja antes de vender.');
        this.router.navigate(['/pos/apertura']);
      }
    }
  }

  obtenerProductosFiltrados(): Producto[] {
    const filtro = this.filtroDepartamento();
    const productos = this.productosSvc.productos().filter(p => p.activo);
    if (!filtro) return productos;
    return productos.filter(p => p.departamento_id === filtro);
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
    } else {
      this.notify.error(`Producto no encontrado: ${valorLimpio}`);
    }

    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 50);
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
      this.itemsVenta.set([...items, {
        producto,
        cantidad: 1,
        subtotal: producto.precio_venta
      }]);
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
    const subtotalSinIva = Math.round(totalConIva / 1.19);
    const ivaCalculado = totalConIva - subtotalSinIva;

    this.subtotal.set(subtotalSinIva);
    this.iva.set(ivaCalculado);
    this.total.set(totalConIva);
  }

  async cobrar() {
    if (this.itemsVenta().length === 0) return;

    try {
      const venta = {
        folio: '',
        subtotal: this.subtotal(),
        iva: this.iva(),
        total: this.total(),
        usuario_id: this.authSvc.usuarioActual()?.id,
        metodo_pago: this.metodoPago()
      };

      const detalles = this.itemsVenta().map(item => ({
        producto_id: item.producto.id,
        cantidad: item.cantidad,
        precio_unitario: item.producto.precio_venta,
        subtotal: item.subtotal
      }));

      const ventaGuardada = await this.ventasSvc.registrarVenta(venta, detalles);

      for (const item of this.itemsVenta()) {
        await this.productosSvc.descontarStock(
          item.producto.id!,
          item.cantidad,
          'Venta en caja',
          this.authSvc.usuarioActual()?.id
        );
      }

      // INTEGRACIÓN CON FIDELIZACIÓN
      if (this.codigoFidelizacion.trim() !== '') {
        await this.enviarAFidelizacion(this.codigoFidelizacion.trim(), this.total(), ventaGuardada.folio);
      }

      this.imprimirTicket(ventaGuardada, this.itemsVenta());

      this.notify.success(`Venta cobrada y stock actualizado.`);

      this.itemsVenta.set([]);
      this.ultimoProductoId.set(null);
      this.calcularTotales();
      this.mostrarCatalogo.set(false);
      this.codigoFidelizacion = ''; // Limpiar campo
      this.metodoPago.set('Efectivo'); // Volver al método por defecto
      this.inputBusqueda.nativeElement.value = '';

      setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);

    } catch (error: any) {
      this.notify.error('Error al procesar la venta: ' + error.message);
    }
  }

  async enviarAFidelizacion(codigoCliente: string, montoTotal: number, folioVenta: string) {
    const urlFidelizacion = 'https://gwjfknklnktzdwhyflsa.supabase.co/functions/v1/recibir-venta-pos';
    const keyFidelizacion = 'sb_publishable_-kmkxvwiihW8fGVWZ3Fmwg_Dgl7s4Bs';

    try {
      const response = await fetch(urlFidelizacion, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': keyFidelizacion
        },
        body: JSON.stringify({
          codigoCliente: codigoCliente,
          montoTotal: montoTotal,
          folioVenta: folioVenta
        })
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

    let filasHtml = '';
    detalles.forEach(d => {
      filasHtml += `
        <tr>
          <td>${d.cantidad}</td>
          <td>${d.producto.nombre}</td>
          <td style="text-align: right;">$${d.subtotal.toFixed(0)}</td>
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
        <div class="text-center bold" style="font-size: 16px;">${config?.nombre_negocio || 'MI NEGOCIO'}</div>
        <div class="text-center">${config?.ticket_titulo || 'TICKET DE VENTA'}</div>
        <div class="text-center">${fecha}</div>
        <div class="text-center">Atendido por: ${usuario}</div>
        <div class="line"></div>
        <div class="bold">Folio: ${ventaData.folio}</div>
        <div class="line"></div>
        <table>
          <thead><tr><th width="15%">Cant</th><th width="60%">Producto</th><th width="25%" style="text-align: right;">Total</th></tr></thead>
          <tbody>${filasHtml}</tbody>
        </table>
        <div class="line"></div>
        <div style="text-align: right; margin-top: 5px;">
          <div>Subtotal: $${ventaData.subtotal.toFixed(0)}</div>
          <div>IVA (19%): $${ventaData.iva.toFixed(0)}</div>
          <div class="total">TOTAL: $${ventaData.total.toFixed(0)}</div>
        </div>
        <div class="line"></div>
        <div class="text-center" style="margin-top: 10px; font-size: 10px;">${config?.ticket_mensaje || '¡¡Gracias por su compra!'}</div>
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
    if (doc) {
      doc.open();
      doc.write(ticketHtml);
      doc.close();
      iframe.onload = () => {
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
          setTimeout(() => document.body.removeChild(iframe), 1000);
        }, 300);
      };
    }
  }
}
