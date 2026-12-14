import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ConfiguracionPosService } from '../../services/configuracion-pos.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-dashboard-pos',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div style="padding-bottom: 40px;">
      <!-- Cabecera con Botón de Abrir Caja -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h1 style="margin-bottom: 4px;">Panel de Control POS</h1>
          <p style="color: var(--text-muted); font-size: 0.9rem;">
            Bienvenido a {{ configSvc.config()?.nombre_negocio || 'tu negocio' }}
          </p>
        </div>
        <a routerLink="/pos/venta" class="btn-success" style="text-decoration: none; padding: 14px 28px; font-size: 1.1rem; font-weight: bold; display: flex; align-items: center; gap: 8px;">
          🛍️ Abrir Caja Registradora
        </a>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 20px;">

        <!-- TARJETA 1: Gestión de Productos e Inventario -->
        <div class="card" style="margin-bottom: 0; padding: 24px; display: flex; flex-direction: column; border-top: 4px solid var(--primary);">
          <h3 style="color: var(--primary); margin-bottom: 8px;">📦 Inventario y Productos</h3>
          <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">Administra el catálogo y las existencias de tu tienda.</p>

          @if (auth.isAdmin() || auth.isSuperAdmin()) {
            <div style="display: flex; flex-direction: column; gap: 10px; margin-top: auto;">
              <a routerLink="/pos/productos" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center;">
                Ver Catálogo de Productos
              </a>
              <a routerLink="/pos/departamentos" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--primary); color: var(--primary);">
                Gestionar Departamentos
              </a>
              <a routerLink="/pos/inventario" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--primary); color: var(--primary);">
                Módulo de Inventario (Stock)
              </a>
              <a routerLink="/pos/compras" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--primary); color: var(--primary);">
                🚚 Compras a Proveedores
              </a>
            </div>
          } @else {
            <p style="font-size: 0.9rem; color: var(--text-muted); width: 100%; text-align: center; margin: 20px 0;">Usa el botón "Abrir Caja" para comenzar a vender.</p>
          }
        </div>

        <!-- TARJETA 2: Reportes y Operaciones -->
        @if (auth.isAdmin() || auth.isSuperAdmin()) {
          <div class="card" style="margin-bottom: 0; padding: 24px; display: flex; flex-direction: column; border-top: 4px solid var(--success);">
            <h3 style="color: var(--success); margin-bottom: 8px;">📊 Operaciones y Reportes</h3>
            <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">Revisa las ventas y administra el flujo de caja.</p>

            <div style="display: flex; flex-direction: column; gap: 10px; margin-top: auto;">
              <a routerLink="/pos/ventas-reporte" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: var(--success);">
                Reporte de Ventas
              </a>
              <a routerLink="/pos/reporte-ganancias" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: var(--success);">
                💰 Reporte de Ganancias
              </a>
              <a routerLink="/pos/cierre-caja" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--warning); color: var(--warning);">
                Realizar Cierre de Caja
              </a>
              <a routerLink="/pos/reporte-compras" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--danger); color: var(--danger);">
                🚚 Historial de Compras
              </a>
              @if (auth.isSuperAdmin()) {
                <a routerLink="/pos/sucursales" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--primary); color: var(--primary);">
                  🏪 Gestión de Sucursales
                </a>
              }

              <a routerLink="/pos/configuracion" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--border); color: var(--text-main);">
                ⚙️ Configuración del Sistema
              </a>
              <a routerLink="/pos/usuarios" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--primary); color: var(--primary);">
                👥 Gestión de Usuarios
              </a>
              <a routerLink="/pos/devoluciones" class="btn-primary" style="text-decoration: none; padding: 12px; text-align: center; background: transparent; border: 1px solid var(--warning); color: var(--warning);">
                🔄 Devoluciones
              </a>
            </div>
          </div>
        }

      </div>
    </div>
  `
})
export class DashboardPosComponent {
  public configSvc = inject(ConfiguracionPosService);
  public auth = inject(AuthService);
}
