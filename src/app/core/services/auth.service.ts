import { Injectable, inject, signal, computed } from '@angular/core';
import { StorageService } from './storage.service';
import { Usuario } from '../models/usuario.model';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private storage = inject(StorageService);
  private router = inject(Router);

  private readonly KEY_USERS = 'fid_usuarios';
  private readonly KEY_SESSION = 'fid_sesion';

  // Usuarios por defecto si la base está vacía
  private usuariosBase: Usuario[] = [
    { id: '1', nombre: 'Administrador', usuario: 'admin', password: 'admin123', rol: 'admin' },
    { id: '2', nombre: 'Vendedor Mostrador', usuario: 'vendedor', password: 'vendedor123', rol: 'vendedor' }
  ];

  private _usuarios = signal<Usuario[]>(
    this.storage.get<Usuario[]>(this.KEY_USERS) ?? this.usuariosBase
  );

  private _usuarioActual = signal<Usuario | null>(
    this.storage.get<Usuario>(this.KEY_SESSION)
  );

  readonly usuarioActual = this._usuarioActual.asReadonly();
  readonly isAdmin = computed(() => this._usuarioActual()?.rol === 'admin');

  constructor() {
    // Guardar usuarios base si es la primera vez
    if (!this.storage.get(this.KEY_USERS)) {
      this.storage.set(this.KEY_USERS, this.usuariosBase);
    }
  }

  login(usuario: string, password: string): boolean {
    const user = this._usuarios().find(u => u.usuario === usuario && u.password === password);
    if (user) {
      this._usuarioActual.set(user);
      this.storage.set(this.KEY_SESSION, user);
      return true;
    }
    return false;
  }

  logout() {
    this._usuarioActual.set(null);
    this.storage.remove(this.KEY_SESSION);
    this.router.navigate(['/login']);
  }

  obtenerUsuarios(): Usuario[] {
    return this._usuarios();
  }

  crearUsuario(usuario: Omit<Usuario, 'id'>): void {
    // Validar que no se repita el nombre de usuario
    if (this._usuarios().some(u => u.usuario === usuario.usuario)) {
      throw new Error('El nombre de usuario ya está en uso');
    }

    const nuevoUsuario: Usuario = {
      ...usuario,
      id: Date.now().toString()
    };

    this._usuarios.update(list => [...list, nuevoUsuario]);
    this.storage.set(this.KEY_USERS, this._usuarios());
  }

  actualizarUsuario(id: string, cambios: Partial<Usuario>): void {
    this._usuarios.update(list =>
      list.map(u => u.id === id ? { ...u, ...cambios } : u)
    );
    this.storage.set(this.KEY_USERS, this._usuarios());

    // Si el usuario editado es el que está logueado, actualizamos la sesión
    if (this._usuarioActual()?.id === id) {
      const actualizado = this._usuarios().find(u => u.id === id);
      if (actualizado) {
        this._usuarioActual.set(actualizado);
        this.storage.set(this.KEY_SESSION, actualizado);
      }
    }
  }

  eliminarUsuario(id: string): void {
    // Evitar que el usuario actual se elimine a sí mismo
    if (this._usuarioActual()?.id === id) {
      throw new Error('No puedes eliminar tu propio usuario mientras estás en sesión');
    }

    this._usuarios.update(list => list.filter(u => u.id !== id));
    this.storage.set(this.KEY_USERS, this._usuarios());
  }
}
