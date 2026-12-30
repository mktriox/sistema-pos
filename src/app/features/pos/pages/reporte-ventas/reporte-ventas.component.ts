import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VentasService } from '../../services/ventas.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-reporte-ventas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <h2>📊 Ventas por Periodo</h2>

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

      <!-- Botones de Acción -->
      <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 24px;">
        <button class="btn-primary" (click)="buscar()">🔍 Buscar Ventas</button>
        <button class="btn-success" (click)="exportarCSV()" [disabled]="ventas().length === 0">
          📥 Exportar a Excel
        </button>
      </div>

      <!-- Resumen -->
      @if (ventas().length > 0) {
        <div style="display: flex; gap: 20px; margin-top: 24px; margin-bottom: 24px;">
          <div class="card" style="flex: 1; padding: 16px; margin-bottom: 0; background: var(--success); border-color: var(--success);">
            <p style="font-size: 0.8rem; font-weight: bold; color: #ffffff; margin: 0 0 4px 0;">TOTAL RECAUDADO</p>
            <h3 style="font-size: 2rem; color: #ffffff; margin: 0;">$ {{ totalPeriodo() | number:'1.0-0' }}</h3>
          </div>
          <div class="card" style="flex: 1; padding: 16px; margin-bottom: 0; background: var(--primary); border-color: var(--primary);">
            <p style="font-size: 0.8rem; font-weight: bold; color: #ffffff; margin: 0 0 4px 0;">TRANSACCIONES</p>
            <h3 style="font-size: 2rem; color: #ffffff; margin: 0;">{{ ventas().length }}</h3>
          </div>
        </div>
      }

      <!-- Tabla de Ventas -->
      <div class="table-container" style="margin-top: 20px;">
        <table>
          <thead>
            <tr>
              <th>Folio</th>
              <th>Fecha y Hora</th>
              <th>Método de Pago</th>
              <th>Subtotal</th>
              <th>IVA</th>
              <th>Devuelto</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            @if (ventas().length === 0) {
              <tr><td colspan="7" style="text-align: center; padding: 40px;">No hay ventas en este periodo.</td></tr>
            }
            @for (v of ventas(); track v.id) {
              <tr>
                <td><strong>{{ v.folio }}</strong></td>
                <td>{{ v.fecha | date:'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ v.metodo_pago || 'Efectivo' }}</td>
                <td>$ {{ v.subtotal | number:'1.0-0' }}</td>
                <td>$ {{ v.iva | number:'1.0-0' }}</td>
                <td style="text-align: right; color: var(--danger);">$ {{ v.monto_devuelto | number:'1.0-0' }}</td>
                <td><strong style="color: var(--success);">$ {{ v.total | number:'1.0-0' }}</strong></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class ReporteVentasComponent {
  private ventasSvc = inject(VentasService);
  private notify = inject(NotificationService);

  fechaInicio = new Date().toISOString().split('T')[0];
  fechaFin = new Date().toISOString().split('T')[0];

  ventas = signal<any[]>([]);

  totalPeriodo() {
    return this.ventas().reduce((acc, v) =>
      acc + (Number(v.total) - Number(v.monto_devuelto || 0)), 0);
  }

  async buscar() {
    if (!this.fechaInicio || !this.fechaFin) {
      return this.notify.error('Selecciona ambas fechas');
    }
    try {
      const data = await this.ventasSvc.obtenerVentasPorPeriodo(this.fechaInicio, this.fechaFin);
      this.ventas.set(data);
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  exportarCSV() {
    const ventasData = this.ventas();
    if (ventasData.length === 0) return;

    let csvContent = "Folio;Fecha;Metodo de Pago;Subtotal;IVA;Devuelto;Total\n";
    ventasData.forEach(v => {
      const fecha = new Date(v.fecha).toLocaleString();
      csvContent += `${v.folio};${fecha};${v.metodo_pago};${v.subtotal};${v.iva};${v.monto_devuelto || 0};${v.total}\n`;
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Reporte_Ventas_${this.fechaInicio}_al_${this.fechaFin}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
