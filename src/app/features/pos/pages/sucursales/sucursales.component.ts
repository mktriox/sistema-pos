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
          <p style="color: var(--text-muted); font-size: 0.9rem; margin: 0;">
            Administra las distintas tiendas de tu negocio.
          </p>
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
            <th style="width: 120px;">Acciones</th>
          </tr>
          </thead>
          <tbody>
            @if (sucursalesSvc.sucursales().length === 0) {
              <tr>
                <td colspan="5" style="text-align: center; padding: 30px; color: var(--text-muted);">
                  No hay sucursales registradas.
                </td>
              </tr>
            }
            @for (s of sucursalesSvc.sucursales(); track s.id) {
              <tr>
                <td><strong>{{ s.nombre }}</strong></td>
                <td>{{ s.direccion || '—' }}</td>
                <td>{{ s.telefono || '—' }}</td>
                <td>
                  <span class="badge"
                        [style.background]="s.activo ? 'var(--success-light)' : '#fee2e2'"
                        [style.color]="s.activo ? '#065f46' : '#ef4444'">
                    {{ s.activo ? 'Activa' : 'Inactiva' }}
                  </span>
                </td>
                <td>
                  <button class="btn-sm"
                          style="background: #e0e7ff; color: #4338ca;"
                          (click)="editar(s)">✏️</button>
                  <button class="btn-sm"
                          style="background: #fee2e2; color: #ef4444; margin-left: 4px;"
                          (click)="eliminar(s)">🗑️</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (modalAbierto()) {
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);">
        <div class="card" style="width: 90%; max-width: 500px; margin: 0; max-height: 90vh; overflow-y: auto;">
          <h2>{{ editandoId() ? 'Editar Sucursal' : 'Nueva Sucursal' }}</h2>

          <div class="form-group">
            <label>Nombre *</label>
            <input [(ngModel)]="form.nombre" placeholder="Ej: Sucursal Centro">
          </div>

          <div class="form-group">
            <label>Dirección</label>
            <input [(ngModel)]="form.direccion" placeholder="Calle 123, Ciudad">
          </div>

          <div class="form-group">
            <label>Teléfono</label>
            <input [(ngModel)]="form.telefono" placeholder="+56 9 1234 5678">
          </div>

          @if (editandoId()) {
            <div class="form-group">
              <label>Estado</label>
              <select [(ngModel)]="form.activo">
                <option [ngValue]="true">Activa</option>
                <option [ngValue]="false">Inactiva</option>
              </select>
            </div>
          }

          <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button class="btn-primary" style="flex: 1;" (click)="guardar()">Guardar</button>
            <button class="btn-primary"
                    style="flex: 1; background: transparent; border: 1px solid var(--border); color: var(--text-main);"
                    (click)="cerrarModal()">Cancelar</button>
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
  editandoId = signal<string | null>(null);

  form: Sucursal = this.limpiarFormulario();

  limpiarFormulario(): Sucursal {
    return {
      nombre: '',
      direccion: '',
      telefono: '',
      activo: true
    };
  }

  abrirModal() {
    this.editandoId.set(null);
    this.form = this.limpiarFormulario();
    this.modalAbierto.set(true);
  }

  editar(s: Sucursal) {
    this.editandoId.set(s.id!);
    this.form = { ...s };
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
  }

  async guardar() {
    if (!this.form.nombre?.trim()) {
      return this.notify.error('El nombre de la sucursal es obligatorio');
    }

    try {
      if (this.editandoId()) {
        await this.sucursalesSvc.actualizar(this.editandoId()!, this.form);
        this.notify.success('Sucursal actualizada');
      } else {
        await this.sucursalesSvc.crear(this.form);
        this.notify.success('Sucursal creada');
      }
      this.cerrarModal();
    } catch (e: any) {
      const msg = e?.message?.includes('duplicate key') || e?.message?.includes('unique')
        ? 'Ya existe una sucursal con ese nombre'
        : e.message;
      this.notify.error(msg);
    }
  }

  async eliminar(s: Sucursal) {
    const confirmar = confirm(`¿Eliminar la sucursal "${s.nombre}"?`);
    if (!confirmar) return;

    try {
      await this.sucursalesSvc.eliminar(s.id!);
      this.notify.success('Sucursal eliminada');
    } catch (e: any) {
      // Si hay usuarios/ventas asociadas, la FK bloqueará el delete
      const msg = e?.message?.includes('foreign key') || e?.message?.includes('violates')
        ? 'No se puede eliminar: la sucursal tiene usuarios o ventas asociadas. Puedes desactivarla.'
        : e.message;
      this.notify.error(msg);
    }
  }
}
