import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CortesService } from '../../services/cortes.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {SupabaseService} from "../../../../core/services/supabase.service";

@Component({
  selector: 'app-cierre-caja',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="card" style="max-width: 800px; margin: 0 auto;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: var(--primary); margin-bottom: 8px;">🔒 Cierre de Caja</h1>
        <p style="color: var(--text-muted);">Revisa los montos del turno y confirma el cierre.</p>
      </div>

      <!-- Resumen del Sistema -->
      <div class="grid-2" style="margin-bottom: 24px;">
        <div class="card" style="margin-bottom: 0; padding: 20px; background: var(--bg-body);">
          <p style="font-size: 0.85rem; color: var(--text-muted); font-weight: bold; text-transform: uppercase;">Transacciones</p>
          <h2 style="font-size: 2rem; margin: 4px 0;">{{ resumen().cantidadTransacciones }}</h2>
        </div>
        <div class="card" style="margin-bottom: 0; padding: 20px; background: var(--bg-body);">
          <p style="font-size: 0.85rem; color: var(--text-muted); font-weight: bold; text-transform: uppercase;">Ventas Totales</p>
          <h2 style="font-size: 2rem; margin: 4px 0;">$ {{ resumen().totalVentas | number:'1.0-0' }}</h2>
        </div>
      </div>

      <!-- Formulario de Cierre -->
      <div style="background: var(--bg-body); padding: 24px; border-radius: 8px; border: 1px solid var(--border);">
        <div class="form-group">
          <label>Efectivo Esperado (Calculado por el sistema)</label>
          <input type="text" [value]="'$ ' + (resumen().efectivoEsperado | number:'1.0-0')" disabled style="font-weight: bold; font-size: 1.1rem;">
        </div>

        <div class="form-group">
          <label>Efectivo Real (Contado físicamente en caja) *</label>
          <input type="number" [(ngModel)]="efectivoReal" placeholder="Ingresa el monto contado" style="font-size: 1.2rem; font-weight: bold; color: var(--primary);">
        </div>

        @if (efectivoReal !== null) {
          <div style="padding: 16px; border-radius: 8px; margin-top: 16px;"
               [style.background]="diferencia() === 0 ? 'var(--success-light)' : 'var(--warning-light)'">
            <p style="margin: 0; font-weight: bold; color: {{ diferencia() === 0 ? '#065f46' : '#92400e' }};">
              Diferencia: $ {{ diferencia() | number:'1.0-0' }}
              @if (diferencia() < 0) { (Faltante) }
              @if (diferencia() > 0) { (Sobrante) }
            </p>
          </div>
        }

        <div class="form-group" style="margin-top: 16px;">
          <label>Notas / Observaciones</label>
          <textarea [(ngModel)]="notas" rows="2" placeholder="Ej: Faltante por vuelto..."></textarea>
        </div>

        <button class="btn-danger" style="width: 100%; padding: 16px; font-size: 1.1rem; margin-top: 16px;" (click)="cerrarCaja()">
          🔒 Confirmar Cierre de Caja
        </button>
      </div>

      <div style="text-align: center; margin-top: 20px;">
        <a routerLink="/pos" style="color: var(--text-muted); text-decoration: none;">Cancelar y volver al menú</a>
      </div>
    </div>
  `
})
export class CierreCajaComponent implements OnInit {
  private cortesSvc = inject(CortesService);
  private authSvc = inject(AuthService);
  private notify = inject(NotificationService);
  private supa = inject(SupabaseService);

  resumen = signal({ cantidadTransacciones: 0, totalVentas: 0, efectivoEsperado: 0 });
  efectivoReal: number | null = null;
  notas = '';

  async ngOnInit() {
    await this.cargarResumen();
  }

  async cargarResumen() {
    const userId = this.authSvc.usuarioActual()?.id || '';
    try {
      // 1. Buscar el turno abierto actual
      const { data: apertura } = await this.supa.supabase
        .from('cortes_caja')
        .select('*')
        .eq('estado', 'abierto')
        .eq('usuario_id', userId)
        .order('fecha_apertura', { ascending: false })
        .limit(1)
        .maybeSingle();

      const montoInicial = apertura ? Number(apertura.monto_inicial) : 0;
      const idApertura = apertura ? apertura.id : null;

      // 2. Sumar las ventas del turno (ya restadas las devoluciones)
      const ventas = await this.cortesSvc.obtenerResumenTurno(userId);

      // 3. Actualizar el signal con el monto inicial sumado
      this.resumen.set({
        cantidadTransacciones: ventas.cantidadTransacciones,
        totalVentas: ventas.totalVentas,
        efectivoEsperado: montoInicial + ventas.efectivoEsperado
      });

      // Guardamos el ID del corte para cerrarlo luego
      (this as any).idCorteActual = idApertura;

    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  diferencia() {
    if (this.efectivoReal === null) return 0;
    return this.efectivoReal - this.resumen().efectivoEsperado;
  }

  async cerrarCaja() {
    if (this.efectivoReal === null) {
      return this.notify.error('Debes ingresar el efectivo real contado.');
    }

    if (!confirm('¿Estás seguro de cerrar la caja? El turno actual finalizará y se cerrará tu sesión.')) return;

    try {
      const idCorte = (this as any).idCorteActual;

      if (idCorte) {
        // Actualizamos el corte que estaba abierto
        await this.supa.supabase.from('cortes_caja').update({
          fecha_cierre: new Date().toISOString(),
          total_ventas: this.resumen().totalVentas,
          efectivo_esperado: this.resumen().efectivoEsperado,
          efectivo_real: this.efectivoReal,
          diferencia: this.diferencia(),
          notas: this.notas,
          estado: 'cerrado'
        }).eq('id', idCorte);
      }

      this.notify.success('Caja cerrada exitosamente.');
      this.authSvc.logout();

    } catch (e: any) {
      this.notify.error('Error al guardar el corte: ' + e.message);
    }
  }
}
