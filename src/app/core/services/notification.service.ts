import { Injectable, signal } from '@angular/core';

export type TipoNotificacion = 'success' | 'error' | 'info' | 'warning';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  static readonly DURACION_MS = 3000;

  private _notificaciones = signal<Notificacion[]>([]);
  readonly notificaciones = this._notificaciones.asReadonly();

  private contador = 0;

  success(mensaje: string): void { this.push('success', mensaje); }
  error(mensaje: string): void   { this.push('error', mensaje); }
  info(mensaje: string): void    { this.push('info', mensaje); }
  warning(mensaje: string): void { this.push('warning', mensaje); }

  remove(id: number): void {
    this._notificaciones.update(list => list.filter(n => n.id !== id));
  }

  private push(tipo: TipoNotificacion, mensaje: string): void {
    const id = ++this.contador;
    this._notificaciones.update(list => [...list, { id, tipo, mensaje }]);
    setTimeout(() => this.remove(id), NotificationService.DURACION_MS);
  }
}
