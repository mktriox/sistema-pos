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
  async registrarVenta(venta: Venta, detalles: any[]) {
    // Generar un folio único (Ej: V-20261208-1234)
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g, '');
    const random = Math.floor(Math.random() * 9000) + 1000;
    venta.folio = `V-${dateStr}-${random}`;

    // Insertar cabecera de venta
    const { data: ventaData, error: ventaError } = await this.supa.supabase
      .from('ventas')
      .insert([venta])
      .select()
      .single();

    if (ventaError) throw new Error(ventaError.message);

    // Insertar detalles
    const detallesConId = detalles.map(d => ({
      venta_id: ventaData.id,
      producto_id: d.producto_id,
      cantidad: d.cantidad,
      precio_unitario: d.precio_unitario,
      subtotal: d.subtotal
    }));

    const { error: detalleError } = await this.supa.supabase
      .from('ventas_detalle')
      .insert(detallesConId);

    if (detalleError) throw new Error(detalleError.message);

    return ventaData;
  }

  // 2. Obtener ventas por rango de fechas
  async obtenerVentasPorPeriodo(fechaInicio: string, fechaFin: string) {
    // Ajustamos las fechas para que abarquen todo el día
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
    this._ventas.set(data || []);
    return data || [];
  }
}
