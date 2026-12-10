import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../../../core/services/supabase.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-apertura-caja',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card" style="max-width: 500px; margin: 40px auto; text-align: center;">
      <h2 style="color: var(--primary); margin-bottom: 8px;">🔓 Apertura de Caja</h2>
      <p style="color: var(--text-muted); margin-bottom: 24px;">No hay un turno activo. Ingresa el efectivo inicial en el cajón para comenzar a vender.</p>

      <div class="form-group" style="text-align: left;">
        <label>Monto Inicial en Efectivo</label>
        <input type="number" [(ngModel)]="montoInicial" placeholder="0" style="font-size: 1.5rem; padding: 16px; text-align: center; font-weight: bold; color: var(--success);">
      </div>

      <button class="btn-success" style="width: 100%; padding: 16px; font-size: 1.2rem; margin-top: 16px;" (click)="abrirCaja()">
        ✅ Iniciar Turno
      </button>
    </div>
  `
})
export class AperturaCajaComponent {
  private supa = inject(SupabaseService);
  private authSvc = inject(AuthService);
  private router = inject(Router);
  private notify = inject(NotificationService);

  montoInicial: number | null = null;

  async abrirCaja() {
    if (this.montoInicial === null || this.montoInicial < 0) {
      return this.notify.error('Ingresa un monto válido');
    }

    try {
      const { error } = await this.supa.supabase.from('cortes_caja').insert([{
        usuario_id: this.authSvc.usuarioActual()?.id,
        monto_inicial: this.montoInicial,
        fecha_apertura: new Date().toISOString(),
        estado: 'abierto'
      }]);

      if (error) throw error;

      this.notify.success('Caja abierta correctamente.');
      this.router.navigate(['/pos/venta']);

    } catch (e: any) {
      this.notify.error('Error al abrir caja: ' + e.message);
    }
  }
}
