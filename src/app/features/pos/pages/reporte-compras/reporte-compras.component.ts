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
        <button class="btn-success" (click)="exportarExcel()" [disabled]="compras().length === 0">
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
          <label>Filtrar por Fecha</label>
          <input type="date" [(ngModel)]="filtroFecha" (ngModelChange)="filtrar()">
        </div>
      </div>

      <!-- Resumen -->
      <div style="display: flex; gap: 20px; margin-bottom: 20px;">
        <div class="card" style="flex: 1; padding: 16px; margin-bottom: 0; background: var(--bg-body); border-left: 4px solid var(--danger);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Total Gastado en Compras</p>
          <h3 style="font-size: 2rem; color: var(--danger); margin: 0;">$ {{ totalFiltrado() | number:'1.0-0' }}</h3>
        </div>
      </div>

      <!-- Tabla de Compras -->
      <div class="table-container">
        <table>
          <thead>
          <tr>
            <th>Fecha</th>
            <th>Proveedor</th>
            <th>Monto Total</th>
            <th>Usuario</th>
          </tr>
          </thead>
          <tbody>
            @if (comprasFiltradas().length === 0) {
              <tr><td colspan="4" style="text-align: center; padding: 20px;">No hay compras en este periodo.</td></tr>
            }
            @for (c of comprasFiltradas(); track c.id) {
              <tr>
                <td>{{ c.fecha | date:'dd/MM/yyyy HH:mm' }}</td>
                <td><strong>{{ c.proveedor_nombre }}</strong></td>
                <td style="color: var(--danger); font-weight: bold;">$ {{ c.total_compra | number:'1.0-0' }}</td>
                <td style="color: var(--text-muted);">{{ obtenerNombreUsuario(c.usuario_id) }}</td>
              </tr>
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

  filtroProveedor = '';
  filtroFecha = '';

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

    if (error) {
      console.error('Error cargando compras:', error);
      return;
    }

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

  filtrar() {
    let resultado = this.compras();
    if (this.filtroProveedor) {
      resultado = resultado.filter(c =>
        c.proveedor_nombre.toLowerCase().includes(this.filtroProveedor.toLowerCase()));
    }
    if (this.filtroFecha) {
      resultado = resultado.filter(c =>
        c.fecha.startsWith(this.filtroFecha));
    }
    this.comprasFiltradas.set(resultado);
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

    let csv = "\uFEFFFecha;Proveedor;Monto Total\n";
    data.forEach(c => {
      const fecha = new Date(c.fecha).toLocaleDateString();
      csv += `${fecha};${c.proveedor_nombre};${c.total_compra}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Compras_Proveedores_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }
}
