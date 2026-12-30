import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductosService, Producto } from '../../../services/productos.service';
import { AuthService } from '../../../../../core/services/auth.service';
import { NotificationService } from '../../../../../core/services/notification.service';

@Component({
  selector: 'app-ajustes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="background: var(--bg-body); padding: 24px; border-radius: 8px; border: 1px solid var(--border); max-width: 600px;">
      <h2 style="color: var(--primary); margin-bottom: 20px;">🔧 Ajuste Manual de Inventario</h2>
      <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">
        Usa esto para corregir diferencias (Ej: si el sistema dice 10 pero físicamente hay 8).
      </p>

      <div class="form-group">
        <label>Código del Producto</label>
        <input type="text" [(ngModel)]="codigoBusqueda" (keyup.enter)="buscarProducto()" placeholder="Escanea el código...">
      </div>

      @if (productoSeleccionado()) {
        <div style="background: white; padding: 16px; border-radius: 8px; border: 1px solid var(--border); margin: 16px 0;">
          <h3 style="margin: 0 0 8px 0; color: var(--primary);">{{ productoSeleccionado()?.nombre }}</h3>
          <p style="margin: 0;">
            Stock en Sistema:
            <strong>{{ productoSeleccionado()?.stock_actual }} {{ productoSeleccionado()?.unidad_medida }}</strong>
          </p>
        </div>

        <div class="form-group">
          <label>Nuevo Stock Real (Físico)</label>
          <input type="number" [(ngModel)]="nuevoStock" style="font-size: 1.2rem; padding: 10px; font-weight: bold;">
        </div>

        <div class="form-group">
          <label>Motivo del Ajuste</label>
          <input type="text" [(ngModel)]="motivo" placeholder="Ej: Merma, rotura, error de conteo">
        </div>

        <button class="btn-primary" style="width: 100%; padding: 14px; font-size: 1.1rem;" (click)="ajustar()">
          Guardar Ajuste
        </button>
      }
    </div>
  `
})
export class AjustesComponent {
  private productosSvc = inject(ProductosService);
  private authSvc = inject(AuthService);
  private notify = inject(NotificationService);

  codigoBusqueda = '';
  productoSeleccionado = signal<Producto | null>(null);
  nuevoStock = 0;
  motivo = '';

  buscarProducto() {
    const prod = this.productosSvc.productos().find(p => p.codigo_barras === this.codigoBusqueda.trim());
    if (prod) {
      this.productoSeleccionado.set(prod);
      this.nuevoStock = prod.stock_actual;
    } else {
      this.notify.error('No encontrado');
    }
  }

  async ajustar() {
    const prod = this.productoSeleccionado();
    if (!prod) return;
    try {
      await this.productosSvc.ajustarStock(prod.id!, this.nuevoStock, this.motivo, this.authSvc.usuarioActual()?.id);
      this.notify.success('Stock ajustado correctamente');
      this.productoSeleccionado.set(null);
      this.codigoBusqueda = '';
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
