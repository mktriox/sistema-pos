import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ProductosService } from '../../services/productos.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';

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
  // Servicios inyectados para uso futuro de las vistas hijas
  public productosSvc = inject(ProductosService);
  public authSvc = inject(AuthService);
  public notify = inject(NotificationService);
}
