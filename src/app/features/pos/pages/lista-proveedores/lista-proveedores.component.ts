import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProveedoresService, Proveedor } from '../../services/proveedores.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-lista-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2>🚚 Proveedores</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin: 0;">
            Catálogo de proveedores del negocio.
          </p>
        </div>
        @if (auth.puedeOperar()) {
          <button class="btn-primary" (click)="abrirModal()">+ Nuevo Proveedor</button>
        }
      </div>

      <div class="form-group" style="max-width: 320px;">
        <input
          type="text"
          placeholder="🔍 Buscar por nombre, contacto o teléfono..."
          [ngModel]="filtro()"
          (ngModelChange)="filtro.set($event)"
          style="margin: 0;">
      </div>

      <div class="table-container">
        <table>
          <thead>
          <tr>
            <th>Nombre</th>
            <th>Contacto</th>
            <th>Teléfono</th>
            <th>Email</th>
            <th>Estado</th>
            @if (auth.isAdmin()) {
              <th style="width: 120px;">Acciones</th>
            }
          </tr>
          </thead>
          <tbody>
            @if (proveedoresFiltrados().length === 0) {
              <tr>
                <td [attr.colspan]="auth.isAdmin() ? 6 : 5" style="text-align: center; padding: 30px; color: var(--text-muted);">
                  No hay proveedores registrados.
                </td>
              </tr>
            }
            @for (p of proveedoresFiltrados(); track p.id) {
              <tr>
                <td><strong>{{ p.nombre }}</strong></td>
                <td>{{ p.contacto || '—' }}</td>
                <td>{{ p.telefono || '—' }}</td>
                <td>{{ p.email || '—' }}</td>
                <td>
                  <span class="badge"
                        [style.background]="p.activo ? 'var(--success-light)' : '#fee2e2'"
                        [style.color]="p.activo ? '#065f46' : '#ef4444'">
                    {{ p.activo ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
                @if (auth.isAdmin()) {
                  <td>
                    <button class="btn-sm"
                            style="background: #e0e7ff; color: #4338ca;"
                            (click)="editar(p)">✏️</button>
                    <button class="btn-sm"
                            style="background: #fee2e2; color: #ef4444; margin-left: 4px;"
                            (click)="eliminar(p)">🗑️</button>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (modalAbierto()) {
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);">
        <div class="card" style="width: 90%; max-width: 600px; margin: 0; max-height: 90vh; overflow-y: auto;">
          <h2>{{ editandoId() ? 'Editar Proveedor' : 'Nuevo Proveedor' }}</h2>

          <div class="form-group">
            <label>Nombre *</label>
            <input [(ngModel)]="form.nombre" placeholder="Ej: CCU, Embotelladora Andina...">
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label>Contacto</label>
              <input [(ngModel)]="form.contacto" placeholder="Nombre de contacto">
            </div>
            <div class="form-group">
              <label>Teléfono</label>
              <input [(ngModel)]="form.telefono" placeholder="+56 9 1234 5678">
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label>Email</label>
              <input type="email" [(ngModel)]="form.email" placeholder="proveedor@email.com">
            </div>
            <div class="form-group">
              <label>Dirección</label>
              <input [(ngModel)]="form.direccion" placeholder="Calle 123, Ciudad">
            </div>
          </div>

          @if (editandoId() && auth.isAdmin()) {
            <div class="form-group">
              <label>Estado</label>
              <select [(ngModel)]="form.activo">
                <option [ngValue]="true">Activo</option>
                <option [ngValue]="false">Inactivo</option>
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
export class ListaProveedoresComponent {
  public proveedoresSvc = inject(ProveedoresService);
  private notify = inject(NotificationService);
  public auth = inject(AuthService);

  modalAbierto = signal(false);
  editandoId = signal<string | null>(null);
  filtro = signal('');

  form: Proveedor = this.limpiarFormulario();

  limpiarFormulario(): Proveedor {
    return {
      nombre: '',
      contacto: '',
      telefono: '',
      email: '',
      direccion: '',
      activo: true
    };
  }

  proveedoresFiltrados = () => {
    const term = this.filtro().toLowerCase().trim();
    if (!term) return this.proveedoresSvc.proveedores();
    return this.proveedoresSvc.proveedores().filter(p =>
      p.nombre.toLowerCase().includes(term) ||
      (p.contacto ?? '').toLowerCase().includes(term) ||
      (p.telefono ?? '').toLowerCase().includes(term) ||
      (p.email ?? '').toLowerCase().includes(term)
    );
  };

  abrirModal() {
    this.editandoId.set(null);
    this.form = this.limpiarFormulario();
    this.modalAbierto.set(true);
  }

  editar(p: Proveedor) {
    if (!this.auth.isAdmin()) return;
    this.editandoId.set(p.id!);
    this.form = { ...p };
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
  }

  async guardar() {
    if (!this.form.nombre?.trim()) {
      return this.notify.error('El nombre del proveedor es obligatorio');
    }

    if (this.form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email)) {
      return this.notify.error('El email no tiene un formato válido');
    }

    try {
      if (this.editandoId()) {
        if (!this.auth.isAdmin()) return this.notify.error('Solo un administrador puede editar proveedores');
        await this.proveedoresSvc.actualizar(this.editandoId()!, this.form);
        this.notify.success('Proveedor actualizado');
      } else {
        await this.proveedoresSvc.crear(this.form);
        this.notify.success('Proveedor creado');
      }
      this.cerrarModal();
    } catch (e: any) {
      const msg = e?.message?.includes('duplicate key') || e?.message?.includes('unique')
        ? 'Ya existe un proveedor con ese nombre'
        : e.message;
      this.notify.error(msg);
    }
  }

  async eliminar(p: Proveedor) {
    if (!this.auth.isAdmin()) return;
    const confirmar = confirm(`¿Eliminar el proveedor "${p.nombre}"?`);
    if (!confirmar) return;

    try {
      const res = await this.proveedoresSvc.eliminar(p.id!);
      if (res?.desactivado) {
        this.notify.warning('El proveedor tiene compras asociadas; se desactivó en lugar de eliminarse.');
      } else {
        this.notify.success('Proveedor eliminado');
      }
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
