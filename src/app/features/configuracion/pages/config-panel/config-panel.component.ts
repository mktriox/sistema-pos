import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FidelizacionService } from '../../../fidelizacion/services/fidelizacion.service';
import { ClienteService } from '../../../clientes/services/cliente.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-config-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="card">
      <!-- Cabecera limpia, solo el título -->
      <div style="margin-bottom: 24px;">
        <h2 style="margin-bottom: 4px;">⚙️ Configuración de fidelización</h2>
        <p style="color: var(--text-muted); font-size: 0.9rem;">Ajusta los parámetros del programa de puntos y recompensas.</p>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label>Compras necesarias para descuento</label>
          <input type="number" min="1" [(ngModel)]="meta">
        </div>
        <div class="form-group">
          <label>Porcentaje de descuento (%)</label>
          <input type="number" min="1" max="100" [(ngModel)]="porcentaje">
        </div>
      </div>

      <div style="display: flex; gap: 12px; margin-top: 12px;">
        <!-- Botón Principal -->
        <button class="btn-primary" (click)="guardar()">Guardar configuración</button>

        <!-- Botón Secundario (Estilo Outline) -->
        <a routerLink="/config/usuarios" class="btn-primary"
           style="background: transparent;
                  color: var(--primary);
                  border: 1px solid var(--primary);
                  text-decoration: none;
                  display: inline-flex;
                  align-items: center;
                  gap: 6px;
                  transition: all 0.2s;">
          👥 Gestionar Usuarios
        </a>
      </div>

      <hr style="margin: 32px 0; border: none; border-top: 1px solid var(--border);">

      <h2 style="color: var(--danger); font-size: 1.1rem;">🗑️ Zona de peligro</h2>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 12px;">
        Esto eliminará todos los clientes, compras y descuentos guardados. Esta acción no se puede deshacer.
      </p>
      <button class="btn-danger" style="background: #fee2e2; color: #dc2626; border: 1px solid transparent;" (click)="resetear()">
        Borrar todos los datos
      </button>
    </div>
  `
})
export class ConfigPanelComponent {
  private fidelizacionSvc = inject(FidelizacionService);
  private clienteSvc = inject(ClienteService);
  private notify = inject(NotificationService);

  meta = this.fidelizacionSvc.config().metaCompras;
  porcentaje = this.fidelizacionSvc.config().porcentajeDescuento;

  guardar(): void {
    try {
      this.fidelizacionSvc.actualizarConfig({
        metaCompras: Number(this.meta),
        porcentajeDescuento: Number(this.porcentaje)
      });
      this.notify.success('Configuración guardada ✅');
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  async resetear(): Promise<void> {
    if (!confirm('⚠️ Se borrarán TODOS los datos. ¿Continuar?')) return;
    await this.fidelizacionSvc.resetearTodo();
    this.meta = 10;
    this.porcentaje = 15;
    this.notify.info('Datos borrados');
  }
}
