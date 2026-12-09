import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Usuario, Rol } from '../../../../core/models/usuario.model';
import { SupabaseService } from '../../../../core/services/supabase.service';
@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2>👥 Gestión de Usuarios</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 4px;">Administra quién puede acceder al sistema y qué permisos tiene.</p>
        </div>
        <button class="btn-primary" (click)="abrirModal()">+ Nuevo Usuario</button>
      </div>

      <div class="table-container">
        <table>
          <thead>
          <tr>
            <th>Nombre</th>
            <th>Usuario</th>
            <th>Rol</th>
            <th>Acciones</th>
          </tr>
          </thead>
          <tbody>
            @for (u of auth.obtenerUsuarios(); track u.id) {
              <tr>
                <td><strong>{{ u.nombre }}</strong></td>
                <td style="color: var(--text-muted);">{{ u.usuario }}</td>
                <td>
                  <!-- Etiquetas de rol con bordes y colores adaptados -->
                  @if (u.rol === 'admin') {
                    <span class="badge" style="background: transparent; border: 1px solid var(--success); color: var(--success);">
                      🛡️ ADMIN
                    </span>
                  } @else {
                    <span class="badge" style="background: transparent; border: 1px solid var(--primary); color: var(--primary);">
                      🛒 VENDEDOR
                    </span>
                  }
                </td>
                <td>
                  <div style="display: flex; gap: 6px;">
                    <button class="btn-sm" style="padding: 6px 10px; background: #e0e7ff; color: #4338ca;" (click)="editarUsuario(u)" title="Editar">
                      ✏️
                    </button>

                    <!-- NUEVO BOTÓN PARA CERRAR SESIONES -->
                    <button class="btn-sm" style="padding: 6px 10px; background: #fef3c7; color: #d97706;" (click)="forzarCierreSesion(u.id)" title="Forzar cierre de sesión">
                      🚪
                    </button>

                    <button class="btn-sm" style="padding: 6px 10px; background: #fee2e2; color: #ef4444;" (click)="borrarUsuario(u.id)" title="Eliminar">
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
            <label>Nombre de usuario (para login)</label>
            <input [(ngModel)]="form.usuario" placeholder="Ej: juanp" [disabled]="!!usuarioEditando()">
          </div>
          <div class="form-group">
            <label>Contraseña</label>
            <input type="password" [(ngModel)]="form.password" placeholder="••••••••">
          </div>
          <div class="form-group">
            <label>Rol</label>
            <select [(ngModel)]="form.rol">
              <option value="vendedor">Vendedor (Solo Clientes)</option>
              <option value="admin">Administrador (Acceso Total)</option>
            </select>
          </div>

          @if (errorMsg) {
            <p style="color: var(--danger); font-size: 0.85rem; margin-bottom: 16px;">{{ errorMsg }}</p>
          }

          <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button class="btn-primary" style="flex: 1;" (click)="guardar()">Guardar</button>
            <button class="btn-primary" style="flex: 1; background: transparent; border: 1px solid var(--border); color: var(--text-main);" (click)="cerrarModal()">Cancelar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class UsuariosComponent {
  public auth = inject(AuthService);
  private notify = inject(NotificationService);
  private supa= inject(SupabaseService);
  modalAbierto = signal(false);
  usuarioEditando = signal<Usuario | null>(null);
  errorMsg = '';

  form = {
    nombre: '',
    usuario: '',
    password: '',
    rol: 'vendedor' as Rol
  };

  abrirModal() {
    this.usuarioEditando.set(null);
    this.form = { nombre: '', usuario: '', password: '', rol: 'vendedor' };
    this.errorMsg = '';
    this.modalAbierto.set(true);
  }

  editarUsuario(u: Usuario) {
    this.usuarioEditando.set(u);
    this.form = { nombre: u.nombre, usuario: u.usuario, password: u.password || '', rol: u.rol };
    this.errorMsg = '';
    this.modalAbierto.set(true);
  }

  cerrarModal() {
    this.modalAbierto.set(false);
  }

  guardar() {
    if (!this.form.nombre || !this.form.usuario || !this.form.password) {
      this.errorMsg = 'Todos los campos son obligatorios';
      return;
    }

    try {
      if (this.usuarioEditando()) {
        this.auth.actualizarUsuario(this.usuarioEditando()!.id, this.form);
        this.notify.success('Usuario actualizado');
      } else {
        this.auth.crearUsuario(this.form);
        this.notify.success('Usuario creado');
      }
      this.cerrarModal();
    } catch (e: any) {
      this.errorMsg = e.message;
    }
  }

  borrarUsuario(id: string) {
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return;
    try {
      this.auth.eliminarUsuario(id);
      this.notify.success('Usuario eliminado');
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  async forzarCierreSesion(userId: string) {
    if (!confirm('¿Cerrar todas las sesiones de este usuario en todos los dispositivos?')) return;

    try {
      const { data, error } = await this.supa.supabase.functions.invoke('force-logout', {
        body: { userId: userId }
      });

      if (error) throw error;

      this.notify.success('Sesiones del usuario cerradas correctamente');
    } catch (e: any) {
      console.error(e);
      this.notify.error('Error al cerrar sesión: ' + (e.message || 'Error desconocido'));
    }
  }
}
