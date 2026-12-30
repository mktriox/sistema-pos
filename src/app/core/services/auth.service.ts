import { Injectable, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';

export type Rol = 'superadmin' | 'admin' | 'vendedor';

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
  negocio_id?: string;
  sucursal_id?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private supa = inject(SupabaseService);
  private router = inject(Router);

  private _usuarioActual = signal<Usuario | null>(null);
  readonly usuarioActual = this._usuarioActual.asReadonly();

  readonly isAdmin  = computed(() => {
    const r = this._usuarioActual()?.rol;
    return r === 'admin' || r === 'superadmin';
  });
  readonly isVendedor = computed(() => this._usuarioActual()?.rol === 'vendedor');

  readonly puedeOperar = computed(() => {
    const r = this._usuarioActual()?.rol;
    return r === 'admin' || r === 'superadmin'|| r === 'vendedor';
  });

  readonly isSuperAdmin = computed(() => this._usuarioActual()?.rol === 'superadmin');

  constructor() {
    this.inicializar();
  }

  private async inicializar() {
    const supa = this.supa.supabase;
    if (!supa) return;

    const { data: { session } } = await supa.auth.getSession();
    if (session?.user) await this.cargarPerfil(session.user.id);

    supa.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await this.cargarPerfil(session.user.id);
      } else {
        this._usuarioActual.set(null);
      }
    });
  }

  private async cargarPerfil(userId: string) {
    const { data } = await this.supa.supabase!
      .from('usuarios')
      .select('id, email, nombre, rol, negocio_id, sucursal_id')
      .eq('id', userId)
      .maybeSingle();

    if (data) this._usuarioActual.set(data as Usuario);
    else this._usuarioActual.set(null);
  }

  async login(email: string, password: string): Promise<boolean> {
    const { data, error } = await this.supa.supabase!.auth.signInWithPassword({
      email: email.trim(),
      password
    });

    if (error || !data.user) return false;

    await this.cargarPerfil(data.user.id);
    return this._usuarioActual() !== null;
  }

  async logout() {
    await this.supa.supabase!.auth.signOut();
    this._usuarioActual.set(null);
    this.router.navigate(['/login']);
  }

  async obtenerUsuarios(): Promise<Usuario[]> {
    const { data } = await this.supa.supabase!
      .from('usuarios')
      .select('id, email, nombre, rol, negocio_id, sucursal_id')
      .order('nombre');
    return (data || []) as Usuario[];
  }

  async crearUsuario(datos: { email: string; password: string; nombre: string; rol: string }) {
    const { data, error } = await this.supa.supabase!.functions.invoke('gestion-usuarios', {
      body: { action: 'crear', data: datos }
    });
    if (error) throw new Error(error.message);
    return data;
  }

  async actualizarUsuario(id: string, cambios: { nombre?: string; rol?: string; email?: string; password?: string }) {
    const { data, error } = await this.supa.supabase!.functions.invoke('gestion-usuarios', {
      body: { action: 'actualizar', data: { id, ...cambios } }
    });
    if (error) throw new Error(error.message);
    return data;
  }

  async eliminarUsuario(id: string) {
    const { data, error } = await this.supa.supabase!.functions.invoke('gestion-usuarios', {
      body: { action: 'eliminar', data: { id } }
    });
    if (error) throw new Error(error.message);
    return data;
  }

}
