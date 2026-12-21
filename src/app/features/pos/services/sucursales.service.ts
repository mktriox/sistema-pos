import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';
import { AuthService } from '../../../core/services/auth.service';

export interface Sucursal {
  id?: string;
  nombre: string;
  direccion?: string;
  telefono?: string;
  activa?: boolean;
  negocio_id?: string;
}

@Injectable({ providedIn: 'root' })
export class SucursalesService {
  private supa = inject(SupabaseService);
  private auth = inject(AuthService);
  private _sucursales = signal<Sucursal[]>([]);
  readonly sucursales = this._sucursales.asReadonly();

  constructor() {
    setTimeout(() => this.cargar(), 200);
  }

  async cargar() {
    if (!this.supa.supabase) return;
    const { data } = await this.supa.supabase.from('sucursales').select('*').order('nombre');
    if (data) this._sucursales.set(data);
  }

  async crear(sucursal: Sucursal) {
    const negocioId = sucursal.negocio_id ?? this.auth.usuarioActual()?.negocio_id;

    const { data, error } = await this.supa.supabase
      .from('sucursales')
      .insert([{
        nombre: sucursal.nombre,
        direccion: sucursal.direccion || null,
        telefono: sucursal.telefono || null,
        activa: sucursal.activa ?? true,
        negocio_id: negocioId || null
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    this._sucursales.update(l => [...l, data]);
    return data;
  }
}
