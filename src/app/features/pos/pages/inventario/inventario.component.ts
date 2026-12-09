import { Component, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductosService, Producto } from '../../services/productos.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {RouterLink, RouterLinkActive, RouterOutlet} from "@angular/router";

@Component({
  selector: 'app-inventario',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="card" style="padding-bottom: 0;">
      <h2 style="color: var(--primary); margin-bottom: 16px;">📦 Módulo de Inventario</h2>

      <!-- Barra de navegación del inventario -->
      <div style="display: flex; gap: 8px; border-bottom: 1px solid var(--border); padding-bottom: 12px; margin-bottom: 20px;">
        <a routerLink="agregar" routerLinkActive="active-tab" class="tab-btn">➕ Agregar a Inv.</a>
        <a routerLink="ajustes" routerLinkActive="active-tab" class="tab-btn">🔧 Ajustes</a>
        <a routerLink="bajos" routerLinkActive="active-tab" class="tab-btn">⚠️ Bajos en Inventario</a>
        <a routerLink="movimientos" routerLinkActive="active-tab" class="tab-btn">📋 Reporte Movimientos</a>
      </div>

      <!-- Aquí se cargarán las vistas -->
      <div style="padding-bottom: 20px;">
        <router-outlet />
      </div>
    </div>
  `,
  styles: [`
    .tab-btn {
      padding: 10px 16px;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9rem;
      color: var(--text-muted);
      border-radius: 6px;
      border: 1px solid transparent;
      transition: all 0.2s;
    }
    .tab-btn:hover { background: var(--bg-body); color: var(--primary); }
    .active-tab {
      background: var(--bg-body);
      color: var(--primary);
      border: 1px solid var(--border);
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    }
  `]
})
export class InventarioComponent {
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

  async agregarInventario() {
    const prod = this.productoSeleccionado();
    if (!prod) return;

    if (this.cantidadAgregar <= 0) {
      return this.notify.error('La cantidad debe ser mayor a 0');
    }

    try {
      await this.productosSvc.agregarStock(
        prod.id!,
        this.cantidadAgregar,
        this.motivo,
        this.authSvc.usuarioActual()?.id
      );

      this.notify.success(`Se agregaron ${this.cantidadAgregar} ${prod.unidad_medida} a ${prod.nombre}`);

      // Limpiar y enfocar para el siguiente producto
      this.productoSeleccionado.set(null);
      this.codigoBusqueda = '';
      this.cantidadAgregar = 1;
      this.motivo = '';
      this.inputCodigo.nativeElement.focus();

    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
