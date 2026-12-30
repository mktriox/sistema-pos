import { Component, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductosService, Producto } from '../../../services/productos.service';
import { AuthService } from '../../../../../core/services/auth.service';
import { NotificationService } from '../../../../../core/services/notification.service';

@Component({
  selector: 'app-agregar-stock',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="background: var(--bg-body); padding: 24px; border-radius: 8px; border: 1px solid var(--border); max-width: 600px;">
      <h2 style="color: var(--primary); margin-bottom: 20px;">➕ Agregar Inventario</h2>

      <div class="form-group">
        <label>Código del Producto</label>
        <input
          #inputCodigo
          type="text"
          [(ngModel)]="codigoBusqueda"
          (keyup.enter)="buscarProducto()"
          placeholder="Escanea o escribe el código y presiona Enter..."
          style="font-size: 1.1rem; padding: 10px;">
      </div>

      @if (productoSeleccionado()) {
        <div style="background: white; padding: 16px; border-radius: 8px; border: 1px solid var(--border); margin: 16px 0;">
          <p style="margin: 0; font-size: 0.85rem; color: var(--text-muted);">Descripción:</p>
          <h3 style="margin: 4px 0 8px 0; color: var(--primary);">{{ productoSeleccionado()?.nombre }}</h3>
          <p style="margin: 0; font-size: 1rem;">
            Cantidad Actual:
            <strong>{{ productoSeleccionado()?.stock_actual }} {{ productoSeleccionado()?.unidad_medida }}</strong>
          </p>
        </div>

        <div class="form-group">
          <label>Cantidad a Agregar</label>
          <input
            type="number"
            [(ngModel)]="cantidadAgregar"
            min="0.01"
            step="1"
            style="font-size: 1.2rem; padding: 10px; font-weight: bold; color: var(--success);">
        </div>

        <div class="form-group">
          <label>Motivo</label>
          <input type="text" [(ngModel)]="motivo" placeholder="Ej: Compra a proveedor, Factura #123">
        </div>

        <button class="btn-success" style="width: 100%; padding: 14px; font-size: 1.1rem; margin-top: 8px;" (click)="agregar()">
          ✅ Agregar cantidad a Inventario
        </button>
      } @else {
        <div style="text-align: center; padding: 40px; color: var(--text-muted);">
          <p>Busca un producto para agregar stock.</p>
        </div>
      }
    </div>
  `
})
export class AgregarStockComponent {
  private productosSvc = inject(ProductosService);
  private authSvc = inject(AuthService);
  private notify = inject(NotificationService);

  @ViewChild('inputCodigo') inputCodigo!: ElementRef<HTMLInputElement>;

  codigoBusqueda = '';
  productoSeleccionado = signal<Producto | null>(null);
  cantidadAgregar = 1;
  motivo = '';

  buscarProducto() {
    const codigo = this.codigoBusqueda.trim();
    if (!codigo) return;

    const prod = this.productosSvc.productos().find(p => p.codigo_barras === codigo);
    if (prod) {
      this.productoSeleccionado.set(prod);
      this.cantidadAgregar = 1;
      this.motivo = 'Entrada de inventario';
    } else {
      this.notify.error('Producto no encontrado');
      this.productoSeleccionado.set(null);
    }
  }

  async agregar() {
    const prod = this.productoSeleccionado();
    if (!prod) return;
    if (this.cantidadAgregar <= 0) return this.notify.error('La cantidad debe ser mayor a 0');

    try {
      await this.productosSvc.agregarStock(
        prod.id!,
        this.cantidadAgregar,
        this.motivo,
        this.authSvc.usuarioActual()?.id
      );
      this.notify.success(`Se agregaron ${this.cantidadAgregar} ${prod.unidad_medida} a ${prod.nombre}`);

      this.productoSeleccionado.set(null);
      this.codigoBusqueda = '';
      this.inputCodigo.nativeElement.focus();
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
