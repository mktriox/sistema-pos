import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ConfiguracionPosService } from '../../services/configuracion-pos.service';
import {GananciasService} from "../../services/ganancias.service";

@Component({
  selector: 'app-dashboard-pos',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="card">
      <!-- Cabecera mejorada -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h1 style="margin-bottom: 4px;">🛒 Punto de Venta</h1>
          <p style="color: var(--text-muted); font-size: 0.9rem;">
            Bienvenido a {{ configSvc.config()?.nombre_negocio || 'tu negocio' }}
          </p>
        </div>
        <a routerLink="/pos/venta" class="btn-primary" style="text-decoration: none; padding: 12px 24px; font-size: 1.1rem;">
          🛍️ Abrir Caja
        </a>
      </div>
      <!-- Tarjetas de Ganancias -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px;">
        <div class="card" style="margin: 0; padding: 20px; border-left: 4px solid var(--primary);">
          <p style="font-size: 0.8rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase;">Ingresos Históricos</p>
          <h3 style="font-size: 1.8rem; color: var(--text-main); margin: 4px 0;">$ {{ gananciasSvc.resumen().ingresos | number:'1.0-0' }}</h3>
        </div>

        <div class="card" style="margin: 0; padding: 20px; border-left: 4px solid var(--danger);">
          <p style="font-size: 0.8rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase;">Costo de Ventas</p>
          <h3 style="font-size: 1.8rem; color: var(--danger); margin: 4px 0;">$ {{ gananciasSvc.resumen().costos | number:'1.0-0' }}</h3>
        </div>

        <div class="card" style="margin: 0; padding: 20px; border-left: 4px solid var(--success); background: var(--success-light);">
          <p style="font-size: 0.8rem; font-weight: 600; color: #065f46; text-transform: uppercase;">Ganancia Real</p>
          <h3 style="font-size: 1.8rem; color: #065f46; margin: 4px 0;">$ {{ gananciasSvc.resumen().ganancia | number:'1.0-0' }}</h3>
        </div>
      </div>
      <div class="grid-2">

        <!-- Inventario Resumen -->
        <div class="card" style="margin-bottom: 0; padding: 24px; display: flex; flex-direction: column;">
          <h3 style="color: var(--primary); margin-bottom: 8px;">📦 Inventario</h3>
          <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">Gestiona tus productos y existencias.</p>

          <div style="display: flex; gap: 12px; margin-top: auto;">
            <a routerLink="/pos/productos" class="btn-primary" style="text-decoration: none; flex: 1; text-align: center; display: flex; align-items: center; justify-content: center; padding: 12px;">
              Ver Productos
            </a>
            <a routerLink="/pos/inventario" class="btn-success" style="text-decoration: none; flex: 1; text-align: center; display: flex; align-items: center; justify-content: center; padding: 12px;">
              + Ingresar Stock
            </a>
          </div>
        </div>

        <!-- Administración -->
        <div class="card" style="margin-bottom: 0; padding: 24px; display: flex; flex-direction: column;">
          <h3 style="color: var(--primary); margin-bottom: 8px;">⚙️ Administración</h3>
          <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">Configura departamentos y revisa tus reportes.</p>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: auto;">

            <a routerLink="/pos/configuracion" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px;">
              ⚙️ Configuración
            </a>

            <a routerLink="/pos/departamentos" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; background: transparent; border: 1px solid var(--primary);">
              🗂️ Departamentos
            </a>

            <a routerLink="/pos/ventas-reporte" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; grid-column: span 2; background: var(--success);">
              📊 Reporte de Ventas
            </a>

            <a routerLink="/pos/sucursales" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; background: transparent; border: 1px solid var(--primary); grid-column: span 2;">
              🏪 Gestión de Sucursales
            </a>

            <!-- Botón de Cerrar Caja Corregido -->
            <a routerLink="/pos/cierre-caja" class="btn-danger" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; grid-column: span 2; background: #fee2e2; color: #ef4444; border: 1px solid #fecaca;">
              🔒 Cerrar Caja
            </a>

          </div>
        </div>

      </div>
    </div>
  `
})
export class DashboardPosComponent {
  public configSvc = inject(ConfiguracionPosService);
  public gananciasSvc = inject(GananciasService);

  constructor() {
    this.gananciasSvc.calcularGanancias(); //Calcula todo el historico por defecto
  }
}
