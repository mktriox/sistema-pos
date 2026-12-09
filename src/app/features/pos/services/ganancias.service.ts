import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

@Injectable({ providedIn: 'root' })
export class GananciasService {
  private supa = inject(SupabaseService);

  private _resumen = signal({ ingresos: 0, costos: 0, ganancia: 0 });
  readonly resumen = this._resumen.asReadonly();

  async calcularGanancias(fechaInicio?: string, fechaFin?: string) {
    if (!this.supa.supabase) return;

    let query = this.supa.supabase.from('ventas').select(`
      total,
      ventas_detalle (
        cantidad,
        productos (precio_compra)
      )
    `);

    if (fechaInicio && fechaFin) {
      query = query.gte('fecha', `${fechaInicio}T00:00:00`).lte('fecha', `${fechaFin}T23:59:59`);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let ingresos = 0;
    let costos = 0;

    data.forEach((venta: any) => {
      ingresos += Number(venta.total);

      // Sumar el costo de los productos vendidos
      venta.ventas_detalle.forEach((detalle: any) => {
        const precioCosto = detalle.productos?.precio_compra || 0;
        costos += (precioCosto * Number(detalle.cantidad));
      });
    });

    this._resumen.set({
      ingresos,
      costos,
      ganancia: ingresos - costos
    });
  }
}
