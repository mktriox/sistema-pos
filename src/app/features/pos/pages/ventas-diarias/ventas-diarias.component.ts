import { Component, inject, signal, OnInit, OnDestroy, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupabaseService } from '../../../../core/services/supabase.service';

@Component({
  selector: 'app-ventas-diarias',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2>🧾 Ventas del Día</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">
            Actualización en tiempo real · {{ hoy | date:'dd/MM/yyyy' }}
          </p>
        </div>
        <div style="display: flex; gap: 12px; align-items: center;">
          <span class="badge" [style.background]="conectado() ? 'var(--success-light)' : '#fee2e2'"
                [style.color]="conectado() ? '#065f46' : '#ef4444'">
            {{ conectado() ? '● En vivo' : '○ Sin conexión' }}
          </span>
          <button class="btn-primary btn-sm" (click)="cargarVentas()">🔄 Actualizar</button>
        </div>
      </div>

      <div style="display: flex; gap: 20px; margin-bottom: 20px; flex-wrap: wrap;">
        <div class="card" style="flex: 1; min-width: 200px; padding: 16px; margin-bottom: 0; background: var(--bg-body); border-left: 4px solid var(--success);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Total Vendido Hoy</p>
          <h3 style="font-size: 2rem; color: var(--success); margin: 0;">$ {{ totalDia() | number:'1.0-0' }}</h3>
        </div>
        <div class="card" style="flex: 1; min-width: 200px; padding: 16px; margin-bottom: 0; background: var(--bg-body); border-left: 4px solid var(--primary);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Cantidad de Ventas</p>
          <h3 style="font-size: 2rem; color: var(--primary); margin: 0;">{{ ventas().length }}</h3>
        </div>
        <div class="card" style="flex: 1; min-width: 200px; padding: 16px; margin-bottom: 0; background: var(--bg-body); border-left: 4px solid var(--warning);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Vendedores Activos</p>
          <h3 style="font-size: 2rem; color: var(--warning); margin: 0;">{{ resumenVendedores().length }}</h3>
        </div>
      </div>

      @if (resumenVendedores().length > 0) {
        <div class="card" style="background: var(--bg-body); margin-bottom: 20px;">
          <h3 style="margin-bottom: 12px;">👤 Resumen por Vendedor</h3>
          <div class="table-container">
            <table>
              <thead>
              <tr>
                <th>Vendedor</th>
                <th style="text-align: center;">Ventas</th>
                <th style="text-align: right;">Total</th>
              </tr>
              </thead>
              <tbody>
                @for (r of resumenVendedores(); track r.usuario_id) {
                  <tr>
                    <td><strong>{{ r.nombre }}</strong></td>
                    <td style="text-align: center;">{{ r.cantidad }}</td>
                    <td style="text-align: right; font-weight: bold; color: var(--success);">$ {{ r.total | number:'1.0-0' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <div class="table-container">
        <table>
          <thead>
          <tr>
            <th style="width: 40px;"></th>
            <th>Hora</th>
            <th>Folio</th>
            <th>Método</th>
            <th>Vendedor</th>
            <th style="text-align: right;">Total</th>
          </tr>
          </thead>
          <tbody>
            @if (ventas().length === 0) {
              <tr><td colspan="6" style="text-align: center; padding: 30px; color: var(--text-muted);">Aún no hay ventas hoy.</td></tr>
            }
            @for (v of ventas(); track v.id) {
              <tr>
                <td>
                  <button class="btn-sm"
                          style="background: var(--bg-body); color: var(--primary); border: 1px solid var(--border);"
                          (click)="toggleDetalle(v.id)">
                    {{ detalleAbierto() === v.id ? '▾' : '▸' }}
                  </button>
                </td>
                <td>{{ v.fecha | date:'HH:mm:ss' }}</td>
                <td><strong>{{ v.folio }}</strong></td>
                <td>{{ v.metodo_pago }}</td>
                <td>{{ obtenerNombreUsuario(v.usuario_id) }}</td>
                <td style="text-align: right; font-weight: bold; color: var(--success);">$ {{ v.total | number:'1.0-0' }}</td>
              </tr>
              @if (detalleAbierto() === v.id) {
                <tr>
                  <td colspan="6" style="background: var(--bg-body); padding: 12px 20px;">
                    @if (cargandoDetalle()) {
                      <p style="margin: 0; color: var(--text-muted);">Cargando detalle...</p>
                    } @else if (detalles().length === 0) {
                      <p style="margin: 0; color: var(--text-muted);">Esta venta no tiene detalle registrado.</p>
                    } @else {
                      <table style="width: 100%; background: transparent; border: none;">
                        <thead>
                        <tr>
                          <th style="background: transparent; border-bottom: 1px solid var(--border);">Producto</th>
                          <th style="background: transparent; border-bottom: 1px solid var(--border); text-align: center;">Cantidad</th>
                          <th style="background: transparent; border-bottom: 1px solid var(--border); text-align: right;">Precio Unit.</th>
                          <th style="background: transparent; border-bottom: 1px solid var(--border); text-align: right;">Subtotal</th>
                        </tr>
                        </thead>
                        <tbody>
                          @for (d of detalles(); track d.id) {
                            <tr>
                              <td>
                                <strong>{{ d.productos?.nombre }}</strong><br>
                                <small style="color: var(--text-muted);">{{ d.productos?.codigo_barras }}</small>
                              </td>
                              <td style="text-align: center;">{{ d.cantidad }}</td>
                              <td style="text-align: right;">$ {{ d.precio_unitario | number:'1.0-0' }}</td>
                              <td style="text-align: right; font-weight: bold;">$ {{ d.subtotal | number:'1.0-0' }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class VentasDiariasComponent implements OnInit, OnDestroy {
  private supa = inject(SupabaseService);

  ventas = signal<any[]>([]);
  usuarios = signal<any[]>([]);
  conectado = signal(false);
  hoy = new Date();

  detalleAbierto = signal<string | null>(null);
  detalles = signal<any[]>([]);
  cargandoDetalle = signal(false);

  private channel: any = null;

  ngOnInit() {
    this.cargarUsuarios();
    this.cargarVentas();
    this.suscribirRealtime();
  }

  ngOnDestroy() {
    if (this.channel && this.supa.supabase) {
      this.supa.supabase.removeChannel(this.channel);
    }
  }

  private rangoHoy() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return { start: start.toISOString(), end: end.toISOString() };
  }

  async cargarVentas() {
    if (!this.supa.supabase) return;
    const { start, end } = this.rangoHoy();
    const { data, error } = await this.supa.supabase
      .from('ventas')
      .select('*')
      .gte('fecha', start)
      .lte('fecha', end)
      .order('fecha', { ascending: false });
    if (!error && data) this.ventas.set(data);
  }

  async cargarUsuarios() {
    if (!this.supa.supabase) return;
    const { data } = await this.supa.supabase.from('usuarios').select('id, nombre');
    if (data) this.usuarios.set(data);
  }

  private suscribirRealtime() {
    if (!this.supa.supabase) return;
    this.channel = this.supa.supabase
      .channel('ventas-diarias')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ventas' }, () => {
        this.cargarVentas();
        // Si el detalle abierto pertenece a una venta que cambió, recargar
        if (this.detalleAbierto()) this.cargarDetalle(this.detalleAbierto()!);
      })
      .subscribe((status: string) => {
        this.conectado.set(status === 'SUBSCRIBED');
      });
  }

  async toggleDetalle(ventaId: string) {
    if (this.detalleAbierto() === ventaId) {
      this.detalleAbierto.set(null);
      this.detalles.set([]);
      return;
    }
    await this.cargarDetalle(ventaId);
  }

  private async cargarDetalle(ventaId: string) {
    this.detalleAbierto.set(ventaId);
    this.cargandoDetalle.set(true);
    this.detalles.set([]);

    const { data, error } = await this.supa.supabase!
      .from('ventas_detalle')
      .select('id, cantidad, precio_unitario, subtotal, productos(nombre, codigo_barras)')
      .eq('venta_id', ventaId);

    if (!error && data) this.detalles.set(data);
    this.cargandoDetalle.set(false);
  }

  totalDia() {
    return this.ventas().reduce((acc, v) => acc + Number(v.total), 0);
  }

  resumenVendedores = computed(() => {
    const mapa = new Map<string, { usuario_id: string; nombre: string; cantidad: number; total: number }>();
    for (const v of this.ventas()) {
      const uid = v.usuario_id ?? 'sistema';
      const nombre = this.obtenerNombreUsuario(v.usuario_id);
      const actual = mapa.get(uid) ?? { usuario_id: uid, nombre, cantidad: 0, total: 0 };
      actual.cantidad += 1;
      actual.total += Number(v.total || 0);
      mapa.set(uid, actual);
    }
    return Array.from(mapa.values()).sort((a, b) => b.total - a.total);
  });

  obtenerNombreUsuario(id?: string) {
    if (!id) return 'Sistema';
    const user = this.usuarios().find(u => u.id === id);
    return user ? user.nombre : 'Usuario ' + id;
  }
}
