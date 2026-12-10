import { AfterViewInit, Component, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductosService, Producto } from '../../services/productos.service';
import { DepartamentosService } from '../../services/departamentos.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {VentasService} from "../../services/ventas.service";
import {AuthService} from "../../../../core/services/auth.service";
import { ConfiguracionPosService } from '../../services/configuracion-pos.service';

interface ItemVenta {
  producto: Producto;
  cantidad: number;
  subtotal: number;
}

@Component({
  selector: 'app-punto-venta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="display: grid; grid-template-columns: 2.2fr 1fr; gap: 16px; height: calc(100vh - 140px); margin-top: 10px;">

      <!-- PANEL IZQUIERDO: Búsqueda y Tabla de Venta -->
      <!-- PANEL IZQUIERDO: Ticket de Venta (Estilo Abarrotes) -->
      <div class="card" style="display: flex; flex-direction: column; margin-bottom: 0; padding: 20px; overflow: hidden;">

        <!-- Buscador superior (igual al código del producto) -->
        <div style="display: flex; gap: 12px; margin-bottom: 20px; background: var(--bg-body); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
          <label style="font-weight: bold; color: var(--primary); margin: 0; display: flex; align-items: center;">Código:</label>
          <input
            #inputBusqueda
            type="text"
            placeholder="Escanea o ingresa el código..."
            style="flex: 1; font-size: 1.1rem; padding: 8px 12px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-main);"
            (keyup.enter)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">
          <button class="btn-success" style="padding: 8px 16px;" (click)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">✓ Agregar</button>
        </div>

        <!-- Tabla de productos en venta -->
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
                  <td>
                    <strong>{{ item.producto.nombre }}</strong>
                  </td>
                  <td>$ {{ item.producto.precio_venta | number:'1.0-0' }}</td>
                  <td style="text-align: center;">
                    <input
                      type="number"
                      [(ngModel)]="item.cantidad"
                      (change)="actualizarCantidad(item)"
                      min="1"
                      style="width: 60px; text-align: center; padding: 4px;">
                  </td>
                  <td style="text-align: right; font-weight: bold; color: var(--success);">
                    $ {{ item.subtotal | number:'1.0-0' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Botonera inferior (Opcional para agilizar) -->
        <div style="display: flex; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border);">
          @for (d of departamentos.departamentos(); track d.id) {
            <button class="btn-sm" style="background: var(--bg-hover); color: var(--text-main); border: 1px solid var(--border);" (click)="filtroDepartamento.set(d.id!); mostrarCatalogo.set(true)">
              {{ d.nombre }}
            </button>
          }
          <button class="btn-sm" style="background: var(--bg-hover); color: var(--text-main); border: 1px solid var(--border);" (click)="filtroDepartamento.set(''); mostrarCatalogo.set(true)">
            Ver Catálogo Completo
          </button>
        </div>
      </div>

      <!-- PANEL DERECHO: Ticket y Cobro -->
      <div class="card"
           [style.background]="ventaExitosa() ? '#16a34a' : 'var(--bg-card)'"
           [style.transition]="'background 0.3s ease'"
           style="display: flex; flex-direction: column; margin-bottom: 0; padding: 20px; border-left: 4px solid var(--primary);">
        <h2 style="text-align: center; margin-bottom: 16px; font-size: 1.2rem;">🛒 Ticket Actual</h2>

        <!-- Lista del Ticket -->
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

        <!-- Totales -->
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

        <!-- Acciones -->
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
  `
})
export class PuntoVentaComponent implements AfterViewInit {
  private productosSvc = inject(ProductosService);
  public departamentos = inject(DepartamentosService);
  public notify = inject(NotificationService);
  private ventasSvc = inject(VentasService);
  private authSvc = inject(AuthService);
  public configuracionSvc = inject(ConfiguracionPosService);

  @ViewChild('inputBusqueda') inputBusqueda!: ElementRef<HTMLInputElement>;

  itemsVenta = signal<ItemVenta[]>([]);
  filtroDepartamento = signal<string>('');
  ultimoProductoId = signal<string | null>(null);
  ventaExitosa = signal(false);
  mostrarCatalogo = signal<boolean>(false);
  subtotal = signal(0);
  iva = signal(0);
  total = signal(0);

  ngAfterViewInit() {
    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);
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

    this.mostrarCatalogo.set(true); // <-- NUEVO (por si estaba oculto)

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
    // 1. Validar si hay stock en absoluto
    if (producto.stock_actual <= 0) {
      this.notify.error(`No hay stock disponible de ${producto.nombre}`);
      return;
    }

    const items = this.itemsVenta();
    const existente = items.find(i => i.producto.id === producto.id);

    // 2. Si ya está en el carrito, validar que no supere el stock actual
    if (existente) {
      if (existente.cantidad >= producto.stock_actual) {
        this.notify.warning(`Solo quedan ${producto.stock_actual} unidades de ${producto.nombre}`);
        return;
      }
      existente.cantidad++;
      existente.subtotal = existente.cantidad * existente.producto.precio_venta;
      this.itemsVenta.set([...items]);
    } else {
      // 3. Si es nuevo, agregarlo con cantidad 1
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
    // Si eliminamos el producto seleccionado, quitamos el foco
    if (this.ultimoProductoId() === productoId) {
      this.ultimoProductoId.set(null);
    }
    this.calcularTotales();
  }

  calcularTotales() {
    //La suma de los precios(que ya incluyen IVA)
    const totalConIva = this.itemsVenta().reduce((acc, item) => acc + item.subtotal,0);
    //Desglosamos el IVA
    const subtotalSinIva = Math.round(totalConIva / 1.19);
    const ivaCalculado = totalConIva - subtotalSinIva;

    this.subtotal.set(subtotalSinIva);
    this.iva.set(ivaCalculado);
    this.total.set(totalConIva);
  }

  async cobrar() {
    if (this.itemsVenta().length === 0) return;

    try {
      // 1. Guardar la venta en Supabase (lo que ya teníamos)
      const venta = {
        folio: '',
        subtotal: this.subtotal(),
        iva: this.iva(),
        total: this.total(),
        usuario_id: this.authSvc.usuarioActual()?.id,
        metodo_pago: 'Efectivo'
      };

      const detalles = this.itemsVenta().map(item => ({
        producto_id: item.producto.id,
        cantidad: item.cantidad,
        precio_unitario: item.producto.precio_venta,
        subtotal: item.subtotal
      }));

      await this.ventasSvc.registrarVenta(venta, detalles);

      // 2. DESCONTAR STOCK (NUEVO)
      for (const item of this.itemsVenta()) {
        await this.productosSvc.descontarStock(
          item.producto.id!,
          item.cantidad,
          'Venta en caja',
          this.authSvc.usuarioActual()?.id
        );
      }

      //Preparar datos para el ticket
      const ventaParaTicket = {
        ...venta,
        folio: 'V-'+ Math.floor(Math.random()*10000)
      }
      const detallesParaTickets = this.itemsVenta().map(item => ({
        nombreProducto: item.producto.nombre,
        cantidad: item.cantidad,
        subtotal: item.subtotal
      }));
      //Lanzar impresion
      this.imprimirTicket(ventaParaTicket,detallesParaTickets);

      this.notify.success(`Venta cobrada y stock actualizado.`);

      // 3. Limpieza de pantalla
      this.itemsVenta.set([]);
      this.ultimoProductoId.set(null);
      this.calcularTotales();
      this.mostrarCatalogo.set(false);
      this.inputBusqueda.nativeElement.value = '';

      setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);

    } catch (error: any) {
      this.notify.error('Error al procesar la venta: ' + error.message);
    }
  }

  cancelarVenta() {
    if (confirm('¿Cancelar la venta actual?')) {
      this.itemsVenta.set([]);
      this.ultimoProductoId.set(null);
      this.calcularTotales();

      this.filtroDepartamento.set('');
      this.mostrarCatalogo.set(false); // <-- NUEVO
      this.inputBusqueda.nativeElement.value = '';
    }
  }

  @HostListener('window:keydown', ['$event'])
  manejarTeclado(event: KeyboardEvent) {
    const idUltimo = this.ultimoProductoId();
    if (!idUltimo) return;

    const item = this.itemsVenta().find(i => i.producto.id === idUltimo);
    if (!item) return;

    // 1. Tecla SUMAR (+)
    if (event.key === '+' || event.key === 'Add') {
      event.preventDefault();

      // Validar stock antes de sumar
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
  avisarSinStock(nombreProducto: string) {
    this.notify.error(`El producto "${nombreProducto}" no tiene stock disponible.`);
  }

  actualizarCantidad(item: ItemVenta) {
    if (item.cantidad < 1) item.cantidad = 1;
    // Validar que no supere el stock
    if (item.cantidad > item.producto.stock_actual) {
      item.cantidad = item.producto.stock_actual;
      this.notify.warning('No hay suficiente stock');
    }
    item.subtotal = item.cantidad * item.producto.precio_venta;
    this.itemsVenta.set([...this.itemsVenta()]);
    this.calcularTotales();
  }

  imprimirTicket(ventaData: any, detalles: any[]) {
    const config = this.configuracionSvc.config(); // Asumiendo que tienes el servicio inyectado
    const usuario = this.authSvc.usuarioActual()?.nombre || 'Cajero';
    const fecha = new Date().toLocaleString();

    // Generar filas de la tabla
    let filasHtml = '';
    detalles.forEach(d => {
      filasHtml += `
        <tr>
          <td>${d.cantidad}</td>
          <td>${d.nombreProducto}</td>
          <td style="text-align: right;">$${d.subtotal.toFixed(0)}</td>
        </tr>
      `;
    });

    // HTML del Ticket
    const ticketHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          @page { margin: 0; }
          body {
            font-family: 'Courier New', Courier, monospace;
            width: 72mm; /* Ancho imprimible típico de 80mm */
            margin: 0;
            padding: 5mm;
            font-size: 12px;
            color: #000;
          }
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
          <thead>
            <tr>
              <th width="15%">Cant</th>
              <th width="60%">Producto</th>
              <th width="25%" style="text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${filasHtml}
          </tbody>
        </table>

        <div class="line"></div>

        <div style="text-align: right; margin-top: 5px;">
          <div>Subtotal: $${ventaData.subtotal.toFixed(0)}</div>
          <div>IVA (19%): $${ventaData.iva.toFixed(0)}</div>
          <div class="total">TOTAL: $${ventaData.total.toFixed(0)}</div>
        </div>

        <div class="line"></div>

        <div class="text-center" style="margin-top: 10px; font-size: 10px;">
          ${config?.ticket_mensaje || '¡Gracias por su compra!'}
        </div>
      </body>
      </html>
    `;

    // Crear iframe oculto para imprimir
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

      // Esperar a que cargue y lanzar impresión
      iframe.onload = () => {
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();

          // Eliminar el iframe después de imprimir
          setTimeout(() => document.body.removeChild(iframe), 1000);
        }, 300);
      };
    }
  }
}
