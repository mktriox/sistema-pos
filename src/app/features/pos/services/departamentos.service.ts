import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

export interface Departamento {
  id?: string;
  nombre: string;
  descripcion?: string;
}

@Injectable({ providedIn: 'root' })
export class DepartamentosService {
  private supa = inject(SupabaseService);
  private _departamentos = signal<Departamento[]>([]);
  readonly departamentos = this._departamentos.asReadonly();

  constructor() {
    setTimeout(() => this.cargarDepartamentos(), 200);
  }

  async cargarDepartamentos() {
    if (!this.supa.supabase) return;
    const { data, error } = await this.supa.supabase
      .from('departamentos')
      .select('*')
      .order('nombre');

    if (!error && data) this._departamentos.set(data);
  }

  async crear(departamento: Departamento) {
    const { data, error } = await this.supa.supabase
      .from('departamentos')
      .insert([departamento])
      .select()
      .single();

    if (error) throw new Error(error.message);
    this._departamentos.update(list => [...list, data].sort((a, b) => a.nombre.localeCompare(b.nombre)));
    return data;
  }

  async eliminar(id: string) {
    const { error } = await this.supa.supabase
      .from('departamentos')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    this._departamentos.update(list => list.filter(d => d.id !== id));
  }
}
