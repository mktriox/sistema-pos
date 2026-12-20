import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Rol, Usuario } from '../../../../core/models/usuario.model';

@Component({
  selector: 'app-gestion-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h2>👥 Gestión de Usuarios</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">Administra quién puede acceder al sistema y qué permisos tiene.</p>
        </div>
        <button class="btn-primary" (click)="abrirModal()">+ Nuevo Usuario</button>
      </div>

      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Email</th>
              <th>Rol</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (u of usuarios(); track u.id) {
              <tr>
                <td><strong>{{ u.nombre }}</strong></td>
                <td>{{ u.email }}</td>
                <td>
                  @if (u.rol === 'superadmin') {
                    <span class="badge" style="background: #fef08a; color: #854d0e;">👑 SUPERADMIN</span>
                  } @else if (u.rol === 'admin') {
                    <span class="badge badge-ok">🛡️ ADMIN</span>
                  } @else {
                    <span class="badge badge-info">🛒 VENDEDOR</span>
                  }
                </td>
                <td>
                  <div style="display: flex; gap: 6px;">
                    <button class="btn-sm" style="background: #e0e7ff; color: #4338ca;" (click)="editarUsuario(u)" title="Editar">
                      ✏️
                    </button>
                    <button class="btn-sm" style="background: #fee2e2; color: #ef4444;" (click)="borrarUsuario(u.id)" title="Eliminar">
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL CREAR/EDITAR -->
    @if (modalAbierto()) {
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);">
        <div class="card" style="width: 90%; max-width: 400px; margin: 0;">
          <h2 style="margin-bottom: 20px;">{{ usuarioEditando() ? 'Editar Usuario' : 'Nuevo Usuario' }}</h2>

          <div class="form-group">
            <label>Nombre completo</label>
            <input [(ngModel)]="form.nombre" placeholder="Ej: Juan Pérez">
          </div>
          <div class="form-group">
            <label>Email (para login)</label>
            <input type="email" [(ngModel)]="form.email" placeholder="Ej: juan@tunegocio.cl">
          </div>
          <div class="form-group">
            <label>Contraseña {{ usuarioEditando() ? '(dejar vacío para no cambiar)' : '' }}</label>
            <input type="password" [(ngModel)]="form.password" placeholder="••••••••">
          </div>
          <div class="form-group">
            <label>Rol</label>
            <select [(ngModel)]="form.rol">
              <option value="vendedor">Vendedor (Solo Caja)</option>
              <option value="admin">Administrador (Dueño de Negocio)</option>
              @if (auth.isSuperAdmin()) {
                <option value="superadmin">Superadmin (Dueño del Software)</option>
              }
            </select>
          </div>

          @if (errorMsg) {
            <p style="color: var(--danger); font-size: 0.85rem; margin-bottom: 16px;">{{ errorMsg }}</p>
          }

          <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button class="btn-primary" style="flex: 1;" (click)="guardar()">Guardar</button>
            <button class="btn-danger" style="flex: 1; background: #f1f5f9; color: #475569;" (click)="cerrarModal()">Cancelar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class GestionUsuariosComponent implements OnInit {
  public auth = inject(AuthService);
  private notify = inject(NotificationService);

  modalAbierto = signal(false);
  usuarioEditando = signal<Usuario | null>(null);
  errorMsg = '';
  usuarios = signal<Usuario[]>([]);

  form = {
    nombre: '',
    email: '',
    password: '',
    rol: 'vendedor' as Rol
  };

  async ngOnInit() {
    await this.recargarUsuarios();
  }

  async recargarUsuarios() {
    const lista = await this.auth.obtenerUsuarios();
    const filtrados = this.auth.isSuperAdmin()
      ? lista
      : lista.filter(u => u.rol !== 'superadmin');
    this.usuarios.set(filtrados);
  }

  abrirModal() {
    this.usuarioEditando.set(null);
    this.form = { nombre: '', email: '', password: '', rol: 'vendedor' };
    this.errorMsg = '';
    this.modalAbierto.set(true);
  }

  editarUsuario(u: Usuario) {
    if (u.rol === 'superadmin' && !this.auth.isSuperAdmin()) {
      return this.notify.error('No tienes permisos para editar a un Superadmin');
    }
    this.usuarioEditando.set(u);
    this.form = {
      nombre: u.nombre,
      email: u.email,
      password: '',
      rol: u.rol
    };
    this.errorMsg = '';
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
  }

  async guardar() {
    if (!this.form.nombre || !this.form.email) {
      this.errorMsg = 'Nombre y email son obligatorios';
      return;
    }
    if (!this.usuarioEditando() && !this.form.password) {
      this.errorMsg = 'La contraseña es obligatoria para nuevos usuarios';
      return;
    }

    try {
      if (this.usuarioEditando()) {
        const cambios: any = {
          nombre: this.form.nombre,
          rol: this.form.rol,
          email: this.form.email
        };
        if (this.form.password) cambios.password = this.form.password;
        await this.auth.actualizarUsuario(this.usuarioEditando()!.id, cambios);
        this.notify.success('Usuario actualizado');
      } else {
        await this.auth.crearUsuario(this.form);
        this.notify.success('Usuario creado');
      }
      this.cerrarModal();
      await this.recargarUsuarios();
    } catch (e: any) {
      this.errorMsg = e.message;
    }
  }

  async borrarUsuario(id: string) {
    const lista = await this.auth.obtenerUsuarios();
    const usuario = lista.find(u => u.id === id);

    if (usuario?.rol === 'superadmin' && !this.auth.isSuperAdmin()) {
      return this.notify.error('No tienes permisos para eliminar a un SuperAdmin');
    }

    if (!confirm('¿Estás seguro de eliminar este usuario?')) return;

    try {
      await this.auth.eliminarUsuario(id);
      this.notify.success('Usuario eliminado');
      await this.recargarUsuarios();
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
