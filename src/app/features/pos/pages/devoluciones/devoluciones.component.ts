import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../../../core/services/supabase.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card" style="max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2>🔄 Historial de Tickets / Devoluciones</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin: 0;">Selecciona una venta de la lista para ver sus productos y devolverlos.</p>
        </div>
      </div>

      <!-- Filtros: Fecha y Buscador -->
      <div style="display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap;">
        <div class="form-group" style="flex: 1; min-width: 200px; margin: 0;">
          <label>Fecha de Ventas</label>
          <input type="date" [(ngModel)]="fechaFiltro" (ngModelChange)="cargarVentas()">
        </div>
        <div class="form-group" style="flex: 2; min-width: 250px; margin: 0;">
          <label>Buscar por Folio</label>
          <input type="text" [(ngModel)]="filtroFolio" (ngModelChange)="filtrarVentas()" placeholder="Ej: V-20261214-5542">
        </div>
      </div>

      <!-- Layout de 2 columnas: Lista y Detalle -->
      <div style="display: grid; grid-template-columns: 1fr 1.2fr; gap: 20px;">

        <!-- PANEL IZQUIERDO: Lista de ventas -->
        <div class="card" style="margin: 0; padding: 20px; overflow-y: auto; max-height: 600px;">
          <h3 style="font-size: 0.9rem; margin-bottom: 12px;">VENTAS DEL DÍA ({{ ventasFiltradas().length }})</h3>

          <div class="table-container">
            <table>
              <thead>
              <tr>
                <th>Folio</th>
                <th>Hora</th>
                <th>Total</th>
              </tr>
              </thead>
              <tbody>
                @if (ventasFiltradas().length === 0) {
                  <tr><td colspan="3" style="text-align: center; padding: 20px; color: var(--text-muted);">No hay ventas para esta fecha.</td></tr>
                }
                @for (v of ventasFiltradas(); track v.id) {
                  <tr (click)="seleccionarVenta(v)"
                      [style.background]="ventaSeleccionada()?.id === v.id ? 'var(--primary-light)' : ''"
                      style="cursor: pointer;">
                    <td><strong>{{ v.folio }}</strong></td>
                    <td>{{ v.fecha | date:'HH:mm' }}</td>
                    <td><strong style="color: var(--success);">$ {{ v.total | number:'1.0-0' }}</strong></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- PANEL DERECHO: Detalle de la venta y devolución -->
        <div class="card" style="margin: 0; padding: 20px;">
          @if (ventaSeleccionada()) {
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
              <h3 style="margin: 0;">Ticket {{ ventaSeleccionada().folio }}</h3>
              <span class="badge badge-info">Total: $ {{ ventaSeleccionada().total | number:'1.0-0' }}</span>
            </div>

            <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 16px;">
              Fecha: {{ ventaSeleccionada().fecha | date:'dd/MM/yyyy HH:mm' }} |
              Pago: {{ ventaSeleccionada().metodo_pago || 'Efectivo' }}
              @if (ventaSeleccionada().monto_devuelto > 0) {
                | <span style="color: var(--danger);">Devuelto: $ {{ ventaSeleccionada().monto_devuelto | number:'1.0-0' }}</span>
              }
            </div>

            <div class="table-container" style="margin-bottom: 16px;">
              <table>
                <thead>
                <tr>
                  <th>Producto</th>
                  <th>Cant.</th>
                  <th>Precio</th>
                  <th>Devolver</th>
                </tr>
                </thead>
                <tbody>
                  @for (detalle of detallesVenta(); track detalle.id) {
                    <tr>
                      <td><strong>{{ detalle.nombre }}</strong></td>
                      <td>{{ detalle.cantidad }}</td>
                      <td>$ {{ detalle.precio_unitario | number:'1.0-0' }}</td>
                      <td>
                        <input type="number"
                               [ngModel]="cantidadesDevolver()[detalle.id] || 0"
                               (ngModelChange)="actualizarCantidadDevolver(detalle.id, $event)"
                               [max]="detalle.cantidad"
                               min="0"
                               style="width: 70px; text-align: center;">
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="form-group">
              <label>Motivo de Devolución</label>
              <input type="text" [(ngModel)]="motivo" placeholder="Ej: Producto defectuoso, cambio de producto...">
            </div>

            <div style="display: flex; gap: 10px; margin-top: 16px;">
              <button class="btn-success" style="flex: 1;"
                      (click)="procesarDevolucion()"
                      [disabled]="totalDevolver() === 0">
                ✅ Devolver Artículos (Total: $ {{ totalDevolver() | number:'1.0-0' }})
              </button>
              <button class="btn-danger" style="background: transparent; border: 1px solid var(--border); color: var(--text-main);" (click)="cerrarDetalle()">
                Cancelar
              </button>
            </div>
          } @else {
            <div style="text-align: center; padding: 60px 20px; color: var(--text-muted);">
              <span style="font-size: 3rem; display: block; margin-bottom: 12px; opacity: 0.3;">📋</span>
              <p>Selecciona una venta de la lista para ver su detalle.</p>
            </div>
          }
        </div>
      </div>
    </div>
  `
})
export class DevolucionesComponent {
  private supa = inject(SupabaseService);
  private authSvc = inject(AuthService);
  private notify = inject(NotificationService);

  fechaFiltro = new Date().toISOString().split('T')[0];
  filtroFolio = '';

  ventas = signal<any[]>([]);
  ventasFiltradas = signal<any[]>([]);
  ventaSeleccionada = signal<any>(null);
  detallesVenta = signal<any[]>([]);
  cantidadesDevolver = signal<Record<string, number>>({});
  motivo = '';

  constructor() {
    this.cargarVentas();
  }

  async cargarVentas() {
    if (!this.supa.supabase) return;

    const inicio = `${this.fechaFiltro}T00:00:00`;
    const fin = `${this.fechaFiltro}T23:59:59`;

    const { data, error } = await this.supa.supabase
      .from('ventas')
      .select('*')
      .gte('fecha', inicio)
      .lte('fecha', fin)
      .order('fecha', { ascending: false });

    if (error) {
      console.error('Error cargando ventas:', error);
      return;
    }

    this.ventas.set(data || []);
    this.filtrarVentas();
  }

  filtrarVentas() {
    let lista = this.ventas();
    if (this.filtroFolio.trim()) {
      lista = lista.filter(v => v.folio.toLowerCase().includes(this.filtroFolio.toLowerCase()));
    }
    this.ventasFiltradas.set(lista);
  }

  async seleccionarVenta(venta: any) {
    this.ventaSeleccionada.set(venta);
    this.cantidadesDevolver.set({});

    const { data: detalles } = await this.supa.supabase
      .from('ventas_detalle')
      .select('*, productos(nombre, codigo_barras)')
      .eq('venta_id', venta.id);

    if (detalles) {
      const detallesConNombre = detalles.map(d => ({
        id: d.id,
        producto_id: d.producto_id,
        nombre: d.productos?.nombre || 'Producto',
        cantidad: d.cantidad,
        precio_unitario: d.precio_unitario,
        subtotal: d.subtotal
      }));
      this.detallesVenta.set(detallesConNombre);
    }
  }

  cerrarDetalle() {
    this.ventaSeleccionada.set(null);
    this.detallesVenta.set([]);
    this.cantidadesDevolver.set({});
    this.motivo = '';
  }

  actualizarCantidadDevolver(detalleId: string, cantidad: number) {
    const detalle = this.detallesVenta().find(d => d.id === detalleId);
    if (!detalle) return;

    if (cantidad < 0) cantidad = 0;
    if (cantidad > detalle.cantidad) cantidad = detalle.cantidad;

    this.cantidadesDevolver.update(map => ({ ...map, [detalleId]: cantidad }));
  }

  totalDevolver() {
    const cantidades = this.cantidadesDevolver();
    return this.detallesVenta().reduce((acc, d) =>
      acc + (cantidades[d.id] || 0) * Number(d.precio_unitario), 0);
  }

  async procesarDevolucion() {
    const venta = this.ventaSeleccionada();
    const detalles = this.detallesVenta();
    const cantidades = this.cantidadesDevolver();

    if (!venta || this.totalDevolver() === 0) {
      return this.notify.error('Debes seleccionar al menos un producto para devolver');
    }

    try {
      for (const detalle of detalles) {
        const cantidad = cantidades[detalle.id] || 0;
        if (cantidad <= 0) continue;

        const montoDevuelto = cantidad * Number(detalle.precio_unitario);

        await this.supa.supabase.from('devoluciones').insert([{
          venta_id: venta.id,
          producto_id: detalle.producto_id,
          cantidad: cantidad,
          monto_devuelto: montoDevuelto,
          motivo: this.motivo,
          usuario_id: this.authSvc.usuarioActual()?.id
        }]);

        const { data: prodData } = await this.supa.supabase
          .from('productos')
          .select('stock_actual')
          .eq('id', detalle.producto_id)
          .single();

        if (prodData) {
          await this.supa.supabase
            .from('productos')
            .update({ stock_actual: prodData.stock_actual + cantidad })
            .eq('id', detalle.producto_id);

          await this.supa.supabase.from('movimientos_inventario').insert([{
            producto_id: detalle.producto_id,
            cantidad: cantidad,
            tipo: 'entrada',
            motivo: `Devolución venta ${venta.folio}: ${this.motivo}`,
            usuario_id: this.authSvc.usuarioActual()?.id
          }]);
        }
      }

      const nuevoMontoDevuelto = Number(venta.monto_devuelto || 0) + this.totalDevolver();
      await this.supa.supabase
        .from('ventas')
        .update({ monto_devuelto: nuevoMontoDevuelto })
        .eq('id', venta.id);

      this.notify.success('Devolución procesada correctamente.');
      this.cerrarDetalle();
      this.cargarVentas(); // Recargar la lista

    } catch (e: any) {
      this.notify.error('Error al procesar devolución: ' + e.message);
    }
  }
}
