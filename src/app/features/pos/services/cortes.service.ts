import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

@Injectable({ providedIn: 'root' })
export class CortesService {
  private supa = inject(SupabaseService);

  // 1. Obtener el resumen del turno actual (antes de cerrar)
  async obtenerResumenTurno(usuarioId: string) {
    // Buscamos las ventas de hoy
    const hoy = new Date().toISOString().split('T')[0];
    const inicioDia = `${hoy}T00:00:00`;

    const { data: ventas, error } = await this.supa.supabase
      .from('ventas')
      .select('total, metodo_pago')
      .gte('fecha', inicioDia)
      .eq('usuario_id', usuarioId);

    if (error) throw new Error(error.message);

    // Calculamos los totales
    const totalVentas = ventas.reduce((acc, v) => acc + Number(v.total), 0);
    const ventasEfectivo = ventas.filter(v => v.metodo_pago === 'Efectivo').reduce((acc, v) => acc + Number(v.total), 0);

    return {
      cantidadTransacciones: ventas.length,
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
