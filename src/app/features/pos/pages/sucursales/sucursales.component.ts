import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SucursalesService, Sucursal } from '../../services/sucursales.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-sucursales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2>🏪 Sucursales</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">Administra las distintas tiendas de tu negocio.</p>
        </div>
        <button class="btn-primary" (click)="abrirModal()">+ Nueva Sucursal</button>
      </div>

      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Dirección</th>
              <th>Teléfono</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            @for (s of sucursalesSvc.sucursales(); track s.id) {
              <tr>
                <td><strong>{{ s.nombre }}</strong></td>
                <td>{{ s.direccion || '—' }}</td>
                <td>{{ s.telefono || '—' }}</td>
                <td>
                  @if (s.activa) {
                    <span class="badge badge-ok">Activa</span>
                  } @else {
                    <span class="badge badge-warn">Inactiva</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (modalAbierto()) {
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);">
        <div class="card" style="width: 90%; max-width: 400px; margin: 0;">
          <h2>Nueva Sucursal</h2>
          <div class="form-group">
            <label>Nombre de la Sucursal *</label>
            <input [(ngModel)]="form.nombre" placeholder="Ej: Sucursal Centro">
          </div>
          <div class="form-group">
            <label>Dirección</label>
            <input [(ngModel)]="form.direccion" placeholder="Ej: Av. Principal 123">
          </div>
          <div class="form-group">
            <label>Teléfono</label>
            <input [(ngModel)]="form.telefono" placeholder="Ej: +56912345678">
          </div>
          <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button class="btn-primary" style="flex: 1;" (click)="guardar()">Guardar</button>
            <button class="btn-primary" style="flex: 1; background: transparent; border: 1px solid var(--border); color: var(--text-main);" (click)="cerrarModal()">Cancelar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class SucursalesComponent {
  public sucursalesSvc = inject(SucursalesService);
  private notify = inject(NotificationService);

  modalAbierto = signal(false);
  form: Sucursal = { nombre: '', direccion: '', telefono: '', activa: true };

  abrirModal() {
    this.form = { nombre: '', direccion: '', telefono: '', activa: true };
    this.modalAbierto.set(true);
  }

  cerrarModal() { this.modalAbierto.set(false); }

  async guardar() {
    if (!this.form.nombre.trim()) return this.notify.error('El nombre es obligatorio');
    try {
      await this.sucursalesSvc.crear(this.form);
      this.notify.success('Sucursal creada');
      this.cerrarModal();
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
