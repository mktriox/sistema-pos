import { Injectable, inject, signal, computed, NgZone } from '@angular/core';
import { StorageService } from './storage.service';
import { Usuario } from '../models/usuario.model';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private storage = inject(StorageService);
  private router = inject(Router);
  private supa = inject(SupabaseService);
  private ngZone = inject(NgZone);

  private readonly KEY_SESSION = 'fid_sesion';
  private readonly TIEMPO_INACTIVIDAD_MS = 15 * 60 * 1000;

  private timeoutId: any;

  private _usuarios = signal<Usuario[]>([]);
  private _usuarioActual = signal<Usuario | null>(
    this.storage.get<Usuario>(this.KEY_SESSION)
  );

  public readonly usuarioActual = this._usuarioActual.asReadonly();

  public readonly isAdmin = computed<boolean>(() => {
    const rol = this._usuarioActual()?.rol;
    return rol === 'admin' || rol === 'superadmin';
  });

  public readonly isSuperAdmin = computed<boolean>(() => {
    return this._usuarioActual()?.rol === 'superadmin';
  });

  constructor() {
    const savedSession = this.storage.get<Usuario>(this.KEY_SESSION);
    if (savedSession) {
      this._usuarioActual.set(savedSession);
    }

    setTimeout(async () => {
      if (this.supa.supabase) {
        // ✅ SOLO campos públicos, NUNCA password
        const { data } = await this.supa.supabase
          .from('usuarios')
          .select('id, nombre, usuario, rol, sucursal_id, negocio_id');

        if (data) {
          this._usuarios.set(data);
          const actual = this._usuarioActual();
          if (actual) {
            const usuarioFresco = data.find(u => u.id === actual.id);
            if (usuarioFresco) {
              this._usuarioActual.set(usuarioFresco);
              this.storage.set(this.KEY_SESSION, usuarioFresco);
            }
          }
        }
      }
    }, 200);

    this.iniciarDetectorInactividad();
  }

  async login(usuario: string, password: string): Promise<boolean> {
    if (!this.supa.supabase) return false;

    try {
      // 1. Llamamos a la función RPC en Supabase
      const { data, error } = await this.supa.supabase.rpc('login_usuario', {
        p_usuario: usuario.trim(),
        p_password: password.trim()
      });

      if (error) {
        console.error('Error RPC:', error);
        return false;
      }

      if (!data || data.length === 0) {
        console.log('Credenciales incorrectas');
        return false;
      }

      // 2. Tomamos el primer resultado
      const usuarioEncontrado = data[0];

      // 3. Creamos el objeto Usuario (SIN password)
      const usuarioSesion: Usuario = {
        id: usuarioEncontrado.id,
        nombre: usuarioEncontrado.nombre,
        usuario: usuarioEncontrado.usuario,
        rol: usuarioEncontrado.rol,
        sucursal_id: usuarioEncontrado.sucursal_id,
        negocio_id: usuarioEncontrado.negocio_id
      };

      // 4. Guardamos la sesión
      this._usuarioActual.set(usuarioSesion);
      this.storage.set(this.KEY_SESSION, usuarioSesion);

      return true;

    } catch (e) {
      console.error('Error en login:', e);
      return false;
    }
  }

  logout() {
    this.cancelarTemporizador();
    this._usuarioActual.set(null);
    this.storage.remove(this.KEY_SESSION);
    this.router.navigate(['/login']);
  }

  obtenerUsuarios(): Usuario[] {
    return this._usuarios();
  }

  async crearUsuario(usuario: Omit<Usuario, 'id'>): Promise<void> {
    if (!this.supa.supabase) throw new Error('Sin conexión a BD');
    if (this._usuarios().some(u => u.usuario === usuario.usuario)) {
      throw new Error('El nombre de usuario ya está en uso');
    }
    const nuevoUsuario: Usuario = {
      ...usuario,
      id: crypto.randomUUID()
    };
    const { error } = await this.supa.supabase.from('usuarios').insert([nuevoUsuario]);
    if (error) throw new Error(error.message);
    this._usuarios.update(list => [...list, nuevoUsuario]);
  }

  async actualizarUsuario(id: string, cambios: Partial<Usuario>): Promise<void> {
    if (!this.supa.supabase) throw new Error('Sin conexión a BD');
    const { error } = await this.supa.supabase
      .from('usuarios')
      .update(cambios)
      .eq('id', id);
    if (error) throw new Error(error.message);
    this._usuarios.update(list =>
      list.map(u => u.id === id ? { ...u, ...cambios } : u)
    );
    if (this._usuarioActual()?.id === id) {
      const actualizado = this._usuarios().find(u => u.id === id);
      if (actualizado) {
        this._usuarioActual.set(actualizado);
        this.storage.set(this.KEY_SESSION, actualizado);
      }
    }
  }

  async eliminarUsuario(id: string): Promise<void> {
    if (!this.supa.supabase) throw new Error('Sin conexión a BD');
    if (this._usuarioActual()?.id === id) {
      throw new Error('No puedes eliminar tu propio usuario mientras estás en sesión');
    }
    const { error } = await this.supa.supabase
      .from('usuarios')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    this._usuarios.update(list => list.filter(u => u.id !== id));
  }

  // --- Lógica de Inactividad ---
  private iniciarDetectorInactividad() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.iniciarTemporizadorCierre();
      } else {
        this.cancelarTemporizador();
      }
    });
    ['mousemove', 'keydown', 'click', 'scroll'].forEach(evento => {
      document.addEventListener(evento, () => {
        if (!document.hidden && this._usuarioActual()) {
          this.reiniciarTemporizador();
        }
      }, { passive: true });
    });
  }

  private iniciarTemporizadorCierre() {
    this.cancelarTemporizador();
    this.timeoutId = setTimeout(() => {
      if (this.usuarioActual()) {
        this.logout();
        alert('Tu sesión ha expirado por seguridad.');
      }
    }, this.TIEMPO_INACTIVIDAD_MS);
  }

  private cancelarTemporizador() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  private reiniciarTemporizador() {
    this.cancelarTemporizador();
    if (this.usuarioActual()) {
      this.iniciarTemporizadorCierre();
    }
  }
}
