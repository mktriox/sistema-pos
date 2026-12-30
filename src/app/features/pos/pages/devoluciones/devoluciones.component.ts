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
          <p style="color: var(--text-muted); font-size: 0.9rem; margin: 0;">
            Selecciona una venta de la lista para ver sus productos y devolverlos.
          </p>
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
          <input type="text" [(ngModel)]="filtroFolio" (ngModelChange)="filtrarVentas()"
                 placeholder="Ej: V-20261214-5542">
        </div>
      </div>

      <!-- Layout de 2 columnas: Lista y Detalle -->
      <div style="display: grid; grid-template-columns: 1fr 1.2fr; gap: 20px;">

        <!-- PANEL IZQUIERDO: Lista de ventas -->
        <div class="card" style="margin: 0; padding: 20px; overflow-y: auto; max-height: 600px;">
          <h3 style="font-size: 0.9rem; margin-bottom: 12px;">
            VENTAS DEL DÍA ({{ ventasFiltradas().length }})
          </h3>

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
                  <tr>
                    <td colspan="3" style="text-align: center; padding: 20px; color: var(--text-muted);">
                      No hay ventas para esta fecha.
                    </td>
                  </tr>
                }
                @for (v of ventasFiltradas(); track v.id) {
                  <tr (click)="seleccionarVenta(v)"
                      [style.background]="ventaSeleccionada()?.id === v.id ? 'var(--primary-light)' : ''"
                      style="cursor: pointer;">
                    <td><strong>{{ v.folio }}</strong></td>
                    <td>{{ v.fecha | date:'HH:mm' }}</td>
                    <td>
                      <strong style="color: var(--success);">
                        $ {{ (v.total - (v.monto_devuelto || 0)) | number:'1.0-0' }}
                      </strong>
                      @if (v.monto_devuelto > 0) {
                        <small style="text-decoration: line-through; color: var(--text-muted); display: block; font-size: 0.7rem;">
                          $ {{ v.total | number:'1.0-0' }}
                        </small>
                      }
                    </td>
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
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="badge badge-info">
                  Total: $ {{ (ventaSeleccionada().total - (ventaSeleccionada().monto_devuelto || 0)) | number:'1.0-0' }}
                </span>
                @if (ventaSeleccionada().monto_devuelto > 0) {
                  <small style="text-decoration: line-through; color: var(--text-muted);">
                    $ {{ ventaSeleccionada().total | number:'1.0-0' }}
                  </small>
                }
              </div>
            </div>

            <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 16px;">
              Fecha: {{ ventaSeleccionada().fecha | date:'dd/MM/yyyy HH:mm' }} |
              Pago: {{ ventaSeleccionada().metodo_pago || 'Efectivo' }}
              @if (ventaSeleccionada().monto_devuelto > 0) {
                | <span style="color: var(--danger);">
                    Devuelto: $ {{ ventaSeleccionada().monto_devuelto | number:'1.0-0' }}
                  </span>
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
                  @if (detallesVenta().length === 0) {
                    <tr>
                      <td colspan="4" style="text-align: center; padding: 16px; color: var(--text-muted);">
                        Cargando detalle...
                      </td>
                    </tr>
                  }
                  @for (detalle of detallesVenta(); track detalle.id) {
                    <tr>
                      <td><strong>{{ detalle.nombre }}</strong></td>
                      <td>
                        {{ detalle.cantidad }}
                        @if (detalle.ya_devuelto > 0) {
                          <small style="color: var(--text-muted); display: block; font-size: 0.7rem;">
                            {{ detalle.disponible }} disp.
                          </small>
                        }
                      </td>
                      <td>$ {{ detalle.precio_unitario | number:'1.0-0' }}</td>
                      <td>
                        @if (detalle.disponible > 0) {
                          <input type="number"
                                 [ngModel]="cantidadesDevolver()[detalle.id] || 0"
                                 (ngModelChange)="actualizarCantidadDevolver(detalle.id, $event)"
                                 [max]="detalle.disponible"
                                 min="0"
                                 style="width: 70px; text-align: center;">
                        } @else {
                          <span class="badge badge-warn">Devuelto completo</span>
                        }
                        @if (detalle.ya_devuelto > 0) {
                          <small style="color: var(--text-muted); display: block; font-size: 0.7rem;">
                            Ya devuelto: {{ detalle.ya_devuelto }} · Disp: {{ detalle.disponible }}
                          </small>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="form-group">
              <label>Motivo de Devolución</label>
              <input type="text" [(ngModel)]="motivo"
                     placeholder="Ej: Producto defectuoso, cambio de producto...">
            </div>

            <div style="display: flex; gap: 10px; margin-top: 16px;">
              <button class="btn-success" style="flex: 1;"
                      (click)="procesarDevolucion()"
                      [disabled]="totalDevolver() === 0">
                ✅ Devolver Artículos (Total: $ {{ totalDevolver() | number:'1.0-0' }})
              </button>
              <button class="btn-danger"
                      style="background: transparent; border: 1px solid var(--border); color: var(--text-main);"
                      (click)="cerrarDetalle()">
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
    this.detallesVenta.set([]);

    // 1. Detalle de la venta
    const { data: detalles, error } = await this.supa.supabase!
      .from('ventas_detalle')
      .select('id, cantidad, precio_unitario, subtotal, producto_id, productos(nombre, codigo_barras)')
      .eq('venta_id', venta.id);

    if (error) {
      console.error('Error cargando detalle:', error);
      this.notify.error('No se pudo cargar el detalle: ' + error.message);
      return;
    }

    // 2. Lo ya devuelto por producto en esta venta (dos pasos, sin !inner)
    const { data: devs, error: errDevs } = await this.supa.supabase!
      .from('devoluciones')
      .select('id')
      .eq('venta_id', venta.id);

    if (errDevs) {
      console.error('Error cargando devoluciones:', errDevs);
    }

    const devIds = (devs ?? []).map((d: any) => d.id);

    let devueltos: any[] = [];
    if (devIds.length > 0) {
      const { data, error: errDet } = await this.supa.supabase!
        .from('devoluciones_detalle')
        .select('producto_id, cantidad')
        .in('devolucion_id', devIds);

      if (errDet) {
        console.error('Error cargando devoluciones_detalle:', errDet);
      } else {
        devueltos = data ?? [];
      }
    }

    const mapaDevueltos = new Map<string, number>();
    devueltos.forEach((d: any) => {
      mapaDevueltos.set(
        d.producto_id,
        (mapaDevueltos.get(d.producto_id) || 0) + Number(d.cantidad)
      );
    });

    const detallesConNombre = (detalles ?? []).map((d: any) => {
      const yaDevuelto = mapaDevueltos.get(d.producto_id) || 0;
      return {
        id: d.id,
        producto_id: d.producto_id,
        nombre: d.productos?.nombre || 'Producto',
        cantidad: Number(d.cantidad),
        ya_devuelto: yaDevuelto,
        disponible: Math.max(0, Number(d.cantidad) - yaDevuelto),
        precio_unitario: d.precio_unitario,
        subtotal: d.subtotal
      };
    });
    this.detallesVenta.set(detallesConNombre);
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
    if (cantidad > detalle.disponible) cantidad = detalle.disponible;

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

    const items = detalles
      .filter(d => (cantidades[d.id] || 0) > 0)
      .map(d => ({
        producto_id: d.producto_id,
        cantidad: cantidades[d.id]
      }));

    if (items.length === 0) {
      return this.notify.error('Debes seleccionar al menos un producto para devolver');
    }

    try {
      const { error } = await this.supa.supabase!.rpc('registrar_devolucion', {
        p_venta_id: venta.id,
        p_items: items,
        p_motivo: this.motivo || 'Devolución en caja'
      });

      if (error) throw error;

      this.notify.success('Devolución procesada correctamente.');
      this.motivo = '';
      this.cantidadesDevolver.set({});

      // Recargar venta actualizada (monto_devuelto) y su detalle
      const { data: ventaActualizada } = await this.supa.supabase!
        .from('ventas')
        .select('*')
        .eq('id', venta.id)
        .single();

      if (ventaActualizada) {
        await this.seleccionarVenta(ventaActualizada);
      }
      await this.cargarVentas();
    } catch (e: any) {
      this.notify.error('Error al procesar devolución: ' + (e.message ?? e));
    }
  }
}
