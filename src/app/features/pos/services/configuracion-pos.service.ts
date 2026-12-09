import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

export interface ConfiguracionPos {
  id: number;
  nombre_negocio: string;
  moneda_simbolo: string;
  redondear_precios: boolean;
  usa_inventario: boolean;
  impresora_nombre: string;
  ticket_titulo: string;
  ticket_mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class ConfiguracionPosService {
  private supa = inject(SupabaseService);
  private _config = signal<ConfiguracionPos | null>(null);
  readonly config = this._config.asReadonly();

  constructor() {
    setTimeout(() => this.cargarConfiguracion(), 200);
  }

  async cargarConfiguracion() {
    if (!this.supa.supabase) return;

    const { data, error } = await this.supa.supabase
      .from('configuracion_pos')
      .select('*')
      .eq('id', 1)
      .single();

    if (!error && data) {
      this._config.set(data);
    }
  }

  async actualizarConfiguracion(cambios: Partial<ConfiguracionPos>) {
    if (!this.supa.supabase) return;

    const { error } = await this.supa.supabase
      .from('configuracion_pos')
      .update(cambios)
      .eq('id', 1);

    if (!error) {
      this._config.update(c => c ? { ...c, ...cambios } : null);
    }
  }
}
