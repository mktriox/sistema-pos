import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface FidelizacionResult {
  ok: boolean;
  reason?: 'disabled' | 'network' | 'http-error';
  data?: any;
}

@Injectable({ providedIn: 'root' })
export class FidelizacionBridgeService {
  readonly enabled = environment.fidelizacionEnabled === true;

  async enviarVenta(codigoCliente: string, montoTotal: number, folioVenta: string): Promise<FidelizacionResult> {
    if (!this.enabled) return { ok: false, reason: 'disabled' };
    try {
      const res = await fetch(`${environment.fidelizacionUrl}/functions/v1/recibir-venta-pos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': environment.fidelizacionKey },
        body: JSON.stringify({ codigoCliente, montoTotal, folioVenta })
      });
      if (!res.ok) return { ok: false, reason: 'http-error', data: await res.json().catch(() => null) };
      return { ok: true };
    } catch (e) {
      console.error('FidelizacionBridge.enviarVenta error', e);
      return { ok: false, reason: 'network' };
    }
  }

  async obtenerDescuentos(codigoCliente: string): Promise<FidelizacionResult> {
    if (!this.enabled) return { ok: false, reason: 'disabled' };
    try {
      const res = await fetch(`${environment.fidelizacionUrl}/functions/v1/obtener-descuentos-cliente`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': environment.fidelizacionKey },
        body: JSON.stringify({ codigoCliente })
      });
      if (!res.ok) return { ok: false, reason: 'http-error' };
      return { ok: true, data: await res.json() };
    } catch (e) {
      console.error('FidelizacionBridge.obtenerDescuentos error', e);
      return { ok: false, reason: 'network' };
    }
  }
}
