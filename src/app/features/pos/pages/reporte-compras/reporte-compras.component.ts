import { Component, inject, signal } from '@angular/core';
import { SupabaseService } from "../../../../core/services/supabase.service";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";

@Component({
  selector: 'app-reporte-compras',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h2>🚚 Reporte de Compras a Proveedores</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">Historial detallado de gastos y mercadería ingresada.</p>
        </div>
        <button class="btn-success" (click)="exportarExcel()" [disabled]="comprasFiltradas().length === 0">
          📥 Exportar a Excel
        </button>
      </div>

      <!-- Filtros -->
      <div class="grid-2" style="margin-bottom: 20px;">
        <div class="form-group">
          <label>Buscar por Proveedor</label>
          <input type="text" [(ngModel)]="filtroProveedor" (ngModelChange)="filtrar()" placeholder="Ej: CCU, Coca Cola...">
        </div>
        <div class="form-group">
          <label>Desde</label>
          <input type="date" [(ngModel)]="fechaDesde" (ngModelChange)="onFechaChange()">
        </div>
        <div class="form-group">
          <label>Hasta</label>
          <input type="date" [(ngModel)]="fechaHasta" (ngModelChange)="onFechaChange()">
        </div>
      </div>

      @if (errorRango()) {
        <div style="background: var(--danger-light); color: var(--danger); padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; font-weight: 500;">
          ⚠️ {{ errorRango() }}
        </div>
      }

      <!-- Resumen -->
      <div style="display: flex; gap: 20px; margin-bottom: 20px;">
        <div class="card" style="flex: 1; padding: 16px; margin-bottom: 0; background: var(--bg-body); border-left: 4px solid var(--danger);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Total Gastado en Compras</p>
          <h3 style="font-size: 2rem; color: var(--danger); margin: 0;">$ {{ totalFiltrado() | number:'1.0-0' }}</h3>
        </div>
        <div class="card" style="flex: 1; padding: 16px; margin-bottom: 0; background: var(--bg-body); border-left: 4px solid var(--primary);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Cantidad de Compras</p>
          <h3 style="font-size: 2rem; color: var(--primary); margin: 0;">{{ comprasFiltradas().length }}</h3>
        </div>
      </div>

      <!-- Tabla de Compras -->
      <div class="table-container">
        <table>
          <thead>
          <tr>
            <th></th>
            <th>Fecha</th>
            <th>Proveedor</th>
            <th>Monto Total</th>
            <th>Recibió</th>
          </tr>
          </thead>
          <tbody>
            @if (comprasFiltradas().length === 0) {
              <tr><td colspan="5" style="text-align: center; padding: 20px;">No hay compras en este periodo.</td></tr>
            }
            @for (c of comprasFiltradas(); track c.id) {
              <tr>
                <td style="width: 40px;">
                  <button class="btn-sm" style="background: var(--bg-body); color: var(--primary); border: 1px solid var(--border);"
                          (click)="toggleDetalle(c.id)">
                    {{ detalleAbierto() === c.id ? '▾' : '▸' }}
                  </button>
                </td>
                <td>{{ c.fecha | date:'dd/MM/yyyy HH:mm' }}</td>
                <td><strong>{{ c.proveedor_nombre }}</strong></td>
                <td style="color: var(--danger); font-weight: bold;">$ {{ c.total_compra | number:'1.0-0' }}</td>
                <td style="color: var(--text-muted);">{{ obtenerNombreUsuario(c.usuario_id) }}</td>
              </tr>
              @if (detalleAbierto() === c.id) {
                <tr>
                  <td colspan="5" style="background: var(--bg-body); padding: 12px 20px;">
                    @if (cargandoDetalle()) {
                      <p style="margin: 0; color: var(--text-muted);">Cargando detalle...</p>
                    } @else if (detalles().length === 0) {
                      <p style="margin: 0; color: var(--text-muted);">Esta compra no tiene detalle registrado.</p>
                    } @else {
                      <table style="width: 100%; background: transparent; border: none;">
                        <thead>
                        <tr>
                          <th style="background: transparent; border-bottom: 1px solid var(--border);">Producto</th>
                          <th style="background: transparent; border-bottom: 1px solid var(--border); text-align: center;">Cantidad</th>
                          <th style="background: transparent; border-bottom: 1px solid var(--border); text-align: right;">Costo Unit.</th>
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
                              <td style="text-align: right;">$ {{ d.costo_unitario | number:'1.0-0' }}</td>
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
export class ReporteComprasComponent {
  private supa = inject(SupabaseService);

  compras = signal<any[]>([]);
  comprasFiltradas = signal<any[]>([]);
  usuarios = signal<any[]>([]);
  detalles = signal<any[]>([]);
  detalleAbierto = signal<string | null>(null);
  cargandoDetalle = signal(false);

  filtroProveedor = '';
  fechaDesde = '';
  fechaHasta = '';
  errorRango = signal('');

  constructor() {
    this.cargarCompras();
    this.cargarUsuarios();
  }

  async cargarCompras() {
    if (!this.supa.supabase) return;
    const { data, error } = await this.supa.supabase
      .from('compras')
      .select('*')
      .order('fecha', { ascending: false });
    if (error) { console.error('Error cargando compras:', error); return; }
    if (data) {
      this.compras.set(data);
      this.comprasFiltradas.set(data);
    }
  }

  async cargarUsuarios() {
    if (!this.supa.supabase) return;
    const { data } = await this.supa.supabase.from('usuarios').select('id, nombre');
    if (data) this.usuarios.set(data);
  }

  onFechaChange() {
    if (this.fechaDesde && this.fechaHasta && this.fechaDesde > this.fechaHasta) {
      this.errorRango.set('La fecha "Desde" no puede ser mayor que la fecha "Hasta".');
      return;
    }
    this.errorRango.set('');
    this.filtrar();
  }

  filtrar() {
    if (this.errorRango()) return;
    let resultado = this.compras();
    if (this.filtroProveedor) {
      resultado = resultado.filter(c =>
        c.proveedor_nombre.toLowerCase().includes(this.filtroProveedor.toLowerCase()));
    }
    if (this.fechaDesde) {
      resultado = resultado.filter(c => c.fecha.slice(0, 10) >= this.fechaDesde);
    }
    if (this.fechaHasta) {
      resultado = resultado.filter(c => c.fecha.slice(0, 10) <= this.fechaHasta);
    }
    this.comprasFiltradas.set(resultado);
  }

  async toggleDetalle(compraId: string) {
    if (this.detalleAbierto() === compraId) {
      this.detalleAbierto.set(null);
      this.detalles.set([]);
      return;
    }
    this.detalleAbierto.set(compraId);
    this.cargandoDetalle.set(true);
    this.detalles.set([]);

    const { data, error } = await this.supa.supabase
      .from('compras_detalle')
      .select('id, cantidad, costo_unitario, subtotal, productos(nombre, codigo_barras)')
      .eq('compra_id', compraId);

    if (!error && data) this.detalles.set(data);
    this.cargandoDetalle.set(false);
  }

  totalFiltrado() {
    return this.comprasFiltradas().reduce((acc, c) => acc + Number(c.total_compra), 0);
  }

  obtenerNombreUsuario(id?: string) {
    if (!id) return 'Sistema';
    const user = this.usuarios().find(u => u.id === id);
    return user ? user.nombre : 'Usuario ' + id;
  }

  exportarExcel() {
    const data = this.comprasFiltradas();
    if (data.length === 0) return;
    let csv = "\uFEFFFecha;Proveedor;Monto Total;Recibió\n";
    data.forEach(c => {
      const fecha = new Date(c.fecha).toLocaleDateString();
      csv += `${fecha};${c.proveedor_nombre};${c.total_compra};${this.obtenerNombreUsuario(c.usuario_id)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Compras_Proveedores_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }
}
