import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

export interface Venta {
  id?: string;
  folio: string;
  fecha?: Date;
  subtotal: number;
  iva: number;
  total: number;
  usuario_id?: string;
  metodo_pago?: string;
}

@Injectable({ providedIn: 'root' })
export class VentasService {
  private supa = inject(SupabaseService);
  private _ventas = signal<any[]>([]);
  readonly ventas = this._ventas.asReadonly();

  // 1. Registrar una nueva venta
  async registrarVenta(venta: any, detalles: any[]): Promise<any> {
    if (!this.supa.supabase) throw new Error('Sin conexión a BD');

    const items = detalles.map(d => ({
      producto_id: d.producto_id,          // puede ser null
      cantidad: d.cantidad,
      subtotal: d.es_granel ? d.subtotal : undefined,
      es_granel: d.es_granel || false
    }));

    const { data, error } = await this.supa.supabase.rpc('registrar_venta', {
      p_sucursal_id: venta.sucursal_id || null,
      p_metodo_pago: venta.metodo_pago || 'Efectivo',
      p_detalles: items
    });

    if (error) throw new Error(error.message);
    return data;
  }

  // 2. Obtener ventas por rango de fechas
  async obtenerVentasPorPeriodo(fechaInicio: string, fechaFin: string) {
    const inicio = `${fechaInicio}T00:00:00`;
    const fin = `${fechaFin}T23:59:59`;

    const { data, error } = await this.supa.supabase
      .from('ventas')
      .select(`
        *,
        ventas_detalle (
          cantidad,
          precio_unitario,
          subtotal,
          productos (nombre, codigo_barras)
        )
      `)
      .gte('fecha', inicio)
      .lte('fecha', fin)
      .order('fecha', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }
}
