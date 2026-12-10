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

  // Usuario actual (público)
  private _usuarioActual = signal<Usuario | null>(
    this.storage.get<Usuario>(this.KEY_SESSION)
  );

  public readonly usuarioActual = this._usuarioActual.asReadonly();

  // Computed properties (asegúrate de que devuelvan boolean)
  public readonly isAdmin = computed<boolean>(() => {
    const rol = this._usuarioActual()?.rol;
    return rol === 'admin' || rol === 'superadmin';
  });

  public readonly isSuperAdmin = computed<boolean>(() => {
    return this._usuarioActual()?.rol === 'superadmin';
  });

  constructor() {
    // 1. Cargar sesión guardada
    const savedSession = this.storage.get<Usuario>(this.KEY_SESSION);
    if (savedSession) {
      this._usuarioActual.set(savedSession);
    }

    // 2. Validar la sesión contra Supabase
    setTimeout(async () => {
      if (this.supa.supabase && this._usuarioActual()) {
        // Buscamos al usuario en la base de datos
        const { data, error } = await this.supa.supabase
          .from('usuarios')
          .select('*')
          .eq('id', this._usuarioActual()?.id)
          .single();

        // Si el usuario ya no existe, o la contraseña cambió (el dato no coincide)
        if (error || !data || data.password !== this._usuarioActual()?.password) {
          // Cerramos la sesión por seguridad
          this.logout();
          return;
        }

        // Si todo está bien, actualizamos los datos (por si cambió el rol)
        this._usuarioActual.set(data);
        this.storage.set(this.KEY_SESSION, data);
      }
    }, 500);

    this.iniciarDetectorInactividad();
  }

  // --- LOGIN ASÍNCRONO ---
  async login(usuario: string, password: string): Promise<boolean> {
    if (!this.supa.supabase) return false;

    try {
      console.log('Intentando login con:', { usuario, password });

      const { data, error } = await this.supa.supabase
        .from('usuarios')
        .select('*')
        .eq('usuario', usuario)
        .eq('password', password)
        .maybeSingle();

      console.log('Respuesta de Supabase:', { data, error });

      if (error || !data) {
        return false;
      }

      this._usuarioActual.set(data);
      this.storage.set(this.KEY_SESSION, data);
      return true;

    } catch (e) {
      console.error('Error en login', e);
      return false;
    }
  }

  logout() {
    this.cancelarTemporizador();
    this._usuarioActual.set(null);
    this.storage.remove(this.KEY_SESSION);
    this.router.navigate(['/login']);
  }

  // --- Lógica de Inactividad (Se mantiene igual) ---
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
