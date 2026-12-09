import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductosService } from '../../../services/productos.service';

@Component({
  selector: 'app-movimientos',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <h3 style="color: var(--primary); margin: 0;">Historial de Movimientos</h3>
        <button class="btn-primary btn-sm" (click)="cargar()">🔄 Actualizar</button>
      </div>

      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Producto</th>
              <th>Tipo</th>
              <th>Cantidad</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            @if (productosSvc.movimientos().length === 0) {
              <tr><td colspan="5" style="text-align: center; padding: 20px;">No hay movimientos registrados.</td></tr>
            }
            @for (mov of productosSvc.movimientos(); track mov.id) {
              <tr>
                <td>{{ mov.fecha | date:'dd/MM/yyyy HH:mm' }}</td>
                <td>
                  <strong>{{ mov.productos?.nombre }}</strong><br>
                  <small style="color: var(--text-muted);">{{ mov.productos?.codigo_barras }}</small>
                </td>
                <td>
                  <span class="badge"
                        [style.background]="mov.tipo === 'entrada' ? 'var(--success-light)' : '#fef3c7'"
                        [style.color]="mov.tipo === 'entrada' ? '#065f46' : '#92400e'">
                    {{ mov.tipo | uppercase }}
                  </span>
                </td>
                <td>
                  <strong [style.color]="mov.cantidad > 0 ? 'var(--success)' : 'var(--danger)'">
                    {{ mov.cantidad > 0 ? '+' : '' }}{{ mov.cantidad }}
                  </strong>
                </td>
                <td style="color: var(--text-muted);">{{ mov.motivo || '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class MovimientosComponent implements OnInit {
  public productosSvc = inject(ProductosService);

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.productosSvc.cargarMovimientos();
  }
}
