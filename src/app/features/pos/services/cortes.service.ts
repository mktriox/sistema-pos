import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

@Injectable({ providedIn: 'root' })
export class CortesService {
  private supa = inject(SupabaseService);

  // 1. Obtener el resumen del turno actual (antes de cerrar)
  async obtenerResumenTurno(usuarioId: string) {
    const hoy = new Date().toISOString().split('T')[0];
    const inicioDia = `${hoy}T00:00:00`;

    // 1. Obtener las ventas del día (con monto_devuelto)
    const { data: ventas, error } = await this.supa.supabase
      .from('ventas')
      .select('total, metodo_pago, monto_devuelto')
      .gte('fecha', inicioDia)
      .eq('usuario_id', usuarioId);

    if (error) throw new Error(error.message);

    // 2. Calcular totales netos (restando devoluciones)
    let totalVentas = 0;
    let ventasEfectivo = 0;

    (ventas || []).forEach(v => {
      const total = Number(v.total);
      const devuelto = Number(v.monto_devuelto || 0);
      const neto = total - devuelto;

      totalVentas += neto;
      if (v.metodo_pago === 'Efectivo') {
        ventasEfectivo += neto;
      }
    });

    return {
      cantidadTransacciones: ventas?.length || 0,
      totalVentas: totalVentas,
      efectivoEsperado: ventasEfectivo
    };
  }

  // 2. Guardar el corte en la base de datos
  async registrarCorte(corte: any) {
    const { error } = await this.supa.supabase
      .from('cortes_caja')
      .insert([corte]);

    if (error) throw new Error(error.message);
  }
}
