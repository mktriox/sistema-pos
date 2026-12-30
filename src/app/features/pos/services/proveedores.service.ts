import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

export interface Proveedor {
  id?: string;
  nombre: string;
  contacto?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  activo: boolean;
  creado_en?: string;
}

@Injectable({ providedIn: 'root' })
export class ProveedoresService {
  private supa = inject(SupabaseService);
  private _proveedores = signal<Proveedor[]>([]);
  readonly proveedores = this._proveedores.asReadonly();

  constructor() {
    setTimeout(() => this.cargarProveedores(), 200);
  }

  async cargarProveedores() {
    if (!this.supa.supabase) return;
    const { data, error } = await this.supa.supabase
      .from('proveedores')
      .select('*')
      .order('nombre');
    if (!error && data) this._proveedores.set(data as Proveedor[]);
  }

  async crear(proveedor: Proveedor) {
    const { data, error } = await this.supa.supabase!
      .from('proveedores')
      .insert([{
        nombre: proveedor.nombre.trim(),
        contacto: proveedor.contacto?.trim() || null,
        telefono: proveedor.telefono?.trim() || null,
        email: proveedor.email?.trim() || null,
        direccion: proveedor.direccion?.trim() || null,
        activo: proveedor.activo ?? true
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    this._proveedores.update(list => [...list, data as Proveedor]);
    return data as Proveedor;
  }

  async actualizar(id: string, cambios: Partial<Proveedor>) {
    const payload: any = { ...cambios };
    if (payload.nombre !== undefined) payload.nombre = payload.nombre.trim();
    if (payload.contacto !== undefined) payload.contacto = payload.contacto?.trim() || null;
    if (payload.telefono !== undefined) payload.telefono = payload.telefono?.trim() || null;
    if (payload.email !== undefined) payload.email = payload.email?.trim() || null;
    if (payload.direccion !== undefined) payload.direccion = payload.direccion?.trim() || null;

    const { error } = await this.supa.supabase!
      .from('proveedores')
      .update(payload)
      .eq('id', id);

    if (error) throw new Error(error.message);
    this._proveedores.update(list =>
      list.map(p => p.id === id ? { ...p, ...payload } : p)
    );
  }

  async eliminar(id: string) {
    // Si el proveedor tiene compras asociadas, solo desactivar
    const { count } = await this.supa.supabase!
      .from('compras')
      .select('id', { count: 'exact', head: true })
      .eq('proveedor_id', id);

    if ((count ?? 0) > 0) {
      await this.actualizar(id, { activo: false });
      return { desactivado: true };
    }

    const { error } = await this.supa.supabase!
      .from('proveedores')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    this._proveedores.update(list => list.filter(p => p.id !== id));
    return { desactivado: false };
  }

  buscarPorNombre(nombre: string): Proveedor | undefined {
    const n = nombre.trim().toLowerCase();
    return this._proveedores().find(p => p.nombre.toLowerCase() === n);
  }
}
