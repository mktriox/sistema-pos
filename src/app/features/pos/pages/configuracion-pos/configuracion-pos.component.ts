import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConfiguracionPosService, ConfiguracionPos } from '../../services/configuracion-pos.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-configuracion-pos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h2 style="margin-bottom: 4px;">⚙️ Configuración del POS</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">Ajusta los datos que aparecerán en tus tickets impresos y en el sistema.</p>
        </div>
        <a routerLink="/pos" class="btn-primary" style="text-decoration: none; background: transparent; border: 1px solid var(--border); color: var(--text-main);">
          ← Volver al Inicio
        </a>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label>Nombre del Negocio</label>
          <input type="text" [(ngModel)]="form.nombre_negocio" placeholder="Ej: Botillería Tercer Tiempo">
        </div>
        <div class="form-group">
          <label>Título del Ticket</label>
          <input type="text" [(ngModel)]="form.ticket_titulo" placeholder="Ej: TICKET DE VENTA">
        </div>
      </div>

      <div class="form-group">
        <label>Mensaje de Despedida del Ticket</label>
        <input type="text" [(ngModel)]="form.ticket_mensaje" placeholder="Ej: ¡Gracias por su compra!">
      </div>

      <div class="form-group" style="margin-top: 20px;">
        <label>Nombre de la Impresora (Opcional)</label>
        <input type="text" [(ngModel)]="form.impresora_nombre" placeholder="Ej: POS-80C">
        <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">Esta información es referencial para saber qué impresora está configurada en este equipo.</p>
      </div>

      <div style="display: flex; gap: 12px; margin-top: 24px;">
        <button class="btn-primary" (click)="guardar()" style="padding: 12px 24px;">
          Guardar Cambios
        </button>
      </div>
    </div>
  `
})
export class ConfiguracionPosComponent {
  public configSvc = inject(ConfiguracionPosService);
  private notify = inject(NotificationService);

  form: ConfiguracionPos = {
    id: 1,
    nombre_negocio: '',
    moneda_simbolo: '$',
    redondear_precios: true,
    usa_inventario: true,
    impresora_nombre: '',
    ticket_titulo: '',
    ticket_mensaje: ''
  };

  constructor() {
    // Cargar los datos actuales cuando se abre la pantalla
    const configActual = this.configSvc.config();
    if (configActual) {
      this.form = { ...configActual };
    }
  }

  async guardar() {
    if (!this.form.nombre_negocio.trim()) {
      return this.notify.error('El nombre del negocio es obligatorio');
    }

    try {
      await this.configSvc.actualizarConfiguracion(this.form);
      this.notify.success('Configuración guardada correctamente');
    } catch (e: any) {
      this.notify.error('Error al guardar: ' + e.message);
    }
  }
}
