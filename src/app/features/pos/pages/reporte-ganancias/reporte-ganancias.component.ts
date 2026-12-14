import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../../../core/services/supabase.service';
import { AuthService } from '../../../../core/services/auth.service';
import { SucursalesService } from '../../services/sucursales.service';

@Component({
  selector: 'app-reporte-ganancias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h2>💰 Reporte de Ganancias</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">Ingresos vs Costos de mercadería para calcular la utilidad real.</p>
        </div>
      </div>

      <!-- Info del Negocio -->
      @if (nombreNegocio()) {
        <div style="background: var(--bg-body); padding: 16px; border-radius: 8px; margin-bottom: 20px; border: 1px solid var(--border); display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.5rem;">🏢</span>
          <div>
            <p style="margin: 0; font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase;">Negocio</p>
            <strong style="font-size: 1.1rem; color: var(--primary);">{{ nombreNegocio() }}</strong>
          </div>
        </div>
      }

      <!-- Filtros de Fecha -->
      <div class="grid-2" style="margin-bottom: 20px;">
        <div class="form-group">
          <label>Desde:</label>
          <input type="date" [(ngModel)]="fechaInicio">
        </div>
        <div class="form-group">
          <label>Hasta:</label>
          <input type="date" [(ngModel)]="fechaFin">
        </div>
      </div>

      <!-- Filtro de Sucursal -->
      <div class="form-group" style="margin-bottom: 20px;">
        <label>Filtrar por Sucursal (Opcional)</label>
        <select [(ngModel)]="sucursalSeleccionada">
          <option value="">Todas las sucursales</option>
          @for (s of sucursalesSvc.sucursales(); track s.id) {
            <option [value]="s.id">{{ s.nombre }}</option>
          }
        </select>
      </div>

      <button class="btn-primary" (click)="calcular()">📊 Calcular Ganancias</button>

      <!-- Tarjetas de Resumen -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 24px;">

        <div class="card" style="margin: 0; padding: 20px; border-left: 4px solid var(--primary);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Ingresos por Ventas</p>
          <h3 style="font-size: 1.8rem; color: var(--primary); margin: 4px 0;">$ {{ totalVentas() | number:'1.0-0' }}</h3>
        </div>

        <div class="card" style="margin: 0; padding: 20px; border-left: 4px solid var(--danger);">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase;">Costo de Compras</p>
          <h3 style="font-size: 1.8rem; color: var(--danger); margin: 4px 0;">$ {{ totalCompras() | number:'1.0-0' }}</h3>
        </div>

        <div class="card" style="margin: 0; padding: 20px; border-left: 4px solid var(--success); background: var(--success-light);">
          <p style="font-size: 0.8rem; font-weight: bold; color: #065f46; text-transform: uppercase;">Ganancia Neta Real</p>
          <h3 style="font-size: 1.8rem; color: #065f46; margin: 4px 0;">$ {{ gananciaNeta() | number:'1.0-0' }}</h3>
        </div>

      </div>
    </div>
  `
})
export class ReporteGananciasComponent {
  private supa = inject(SupabaseService);
  private authSvc = inject(AuthService);
  public sucursalesSvc = inject(SucursalesService);

  fechaInicio = new Date().toISOString().split('T')[0];
  fechaFin = new Date().toISOString().split('T')[0];

  totalVentas = signal(0);
  totalCompras = signal(0);
  gananciaNeta = signal(0);
  nombreNegocio = signal<string>('');
  sucursalSeleccionada = '';

  constructor() {
    this.cargarNombreNegocio();
  }

  async cargarNombreNegocio() {
    if (!this.supa.supabase) return;

    const user = this.authSvc.usuarioActual();

    if (user && user.negocio_id) {
      const { data } = await this.supa.supabase
        .from('negocios')
        .select('nombre')
        .eq('id', user.negocio_id)
        .maybeSingle();

      if (data) {
        this.nombreNegocio.set(data.nombre);
      }
    } else {
      this.nombreNegocio.set('Todos los Negocios');
    }
  }

  async calcular() {
    if (!this.fechaInicio || !this.fechaFin || !this.supa.supabase) return;

    try {
      // 1. Ventas con filtro por sucursal
      let queryVentas = this.supa.supabase
        .from('ventas')
        .select('total')
        .gte('fecha', `${this.fechaInicio}T00:00:00`)
        .lte('fecha', `${this.fechaFin}T23:59:59`);

      if (this.sucursalSeleccionada) {
        queryVentas = queryVentas.eq('sucursal_id', this.sucursalSeleccionada);
      }

      const { data: ventas } = await queryVentas;
      const sumaVentas = (ventas || []).reduce((acc, v) => acc + Number(v.total), 0);

      // 2. Compras del periodo
      const { data: compras } = await this.supa.supabase
        .from('compras')
        .select('total_compra')
        .gte('fecha', `${this.fechaInicio}T00:00:00`)
        .lte('fecha', `${this.fechaFin}T23:59:59`);

      const sumaCompras = (compras || []).reduce((acc, c) => acc + Number(c.total_compra), 0);

      // 3. Calcular
      this.totalVentas.set(sumaVentas);
      this.totalCompras.set(sumaCompras);
      this.gananciaNeta.set(sumaVentas - sumaCompras);

    } catch (e) {
      console.error('Error calculando ganancias', e);
    }
  }
}
