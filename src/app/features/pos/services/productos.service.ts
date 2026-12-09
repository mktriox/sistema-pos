import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';

export interface Producto {
  id?: string;
  codigo_barras: string;
  nombre: string;
  descripcion?: string;
  departamento_id?: string;
  precio_compra: number;
  precio_venta: number;
  stock_actual: number;
  stock_minimo: number;
  unidad_medida: string;
  impuesto_porcentaje: number;
  es_granel: boolean;
  activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private supa = inject(SupabaseService);
  private _productos = signal<Producto[]>([]);
  readonly productos = this._productos.asReadonly();
  private _movimientos = signal<any[]>([]);
  readonly movimientos = this._movimientos.asReadonly();

  constructor() {
    setTimeout(() => this.cargarProductos(), 200);
  }

  async cargarProductos() {
    if (!this.supa.supabase) return;
    const { data, error } = await this.supa.supabase
      .from('productos')
      .select('*')
      .order('nombre');

    if (!error && data) this._productos.set(data);
  }

  async crear(producto: Producto) {
    const { data, error } = await this.supa.supabase
      .from('productos')
      .insert([producto])
      .select()
      .single();

    if (error) throw new Error(error.message);
    this._productos.update(list => [...list, data]);
    return data;
  }

  async actualizar(id: string, cambios: Partial<Producto>) {
    const { error } = await this.supa.supabase
      .from('productos')
      .update(cambios)
      .eq('id', id);

    if (error) throw new Error(error.message);
    this._productos.update(list => list.map(p => p.id === id ? { ...p, ...cambios } : p));
  }

  async eliminar(id: string) {
    const { error } = await this.supa.supabase
      .from('productos')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
    this._productos.update(list => list.filter(p => p.id !== id));
  }
  async agregarStock(productoId: string, cantidad: number, motivo: string, usuarioId?: string) {
    const producto = this._productos().find(p => p.id === productoId);
    if (!producto) throw new Error('Producto no encontrado');

    const nuevoStock = producto.stock_actual + cantidad;

    // Actualizar stock
    const { error: errProd } = await this.supa.supabase
      .from('productos')
      .update({ stock_actual: nuevoStock })
      .eq('id', productoId);
    if (errProd) throw new Error(errProd.message);

    // Registrar movimiento
    await this.supa.supabase.from('movimientos_inventario').insert([{
      producto_id: productoId,
      cantidad: cantidad,
      tipo: 'entrada',
      motivo: motivo,
      usuario_id: usuarioId
    }]);

    this._productos.update(list => list.map(p => p.id === productoId ? { ...p, stock_actual: nuevoStock } : p));
  }

  async ajustarStock(productoId: string, nuevoStock: number, motivo: string, usuarioId?: string) {
    const producto = this._productos().find(p => p.id === productoId);
    if (!producto) throw new Error('Producto no encontrado');

    const diferencia = nuevoStock - producto.stock_actual;

    const { error: errProd } = await this.supa.supabase
      .from('productos')
      .update({ stock_actual: nuevoStock })
      .eq('id', productoId);
    if (errProd) throw new Error(errProd.message);

    await this.supa.supabase.from('movimientos_inventario').insert([{
      producto_id: productoId,
      cantidad: diferencia,
      tipo: 'ajuste',
      motivo: motivo,
      usuario_id: usuarioId
    }]);

    this._productos.update(list => list.map(p => p.id === productoId ? { ...p, stock_actual: nuevoStock } : p));
  }

  async cargarMovimientos() {
    if (!this.supa.supabase) return;
    const { data, error } = await this.supa.supabase
      .from('movimientos_inventario')
      .select(`
        id, cantidad, tipo, motivo, fecha,
        productos (nombre, codigo_barras),
        usuario_id
      `)
      .order('fecha', { ascending: false });

    if (!error && data) {
      this._movimientos.set(data);
    }
  }

  async descontarStock(productoId: string, cantidad: number, motivo: string, usuarioId?: string) {
    const producto = this._productos().find(p => p.id === productoId);
    if (!producto) return;

    const nuevoStock = Math.max(0, producto.stock_actual - cantidad);

    // 1. Actualizar stock
    await this.supa.supabase
      .from('productos')
      .update({ stock_actual: nuevoStock })
      .eq('id', productoId);

    // 2. Registrar la salida
    await this.supa.supabase.from('movimientos_inventario').insert([{
      producto_id: productoId,
      cantidad: -cantidad, // Negativo para indicar salida
      tipo: 'salida',
      motivo: motivo,
      usuario_id: usuarioId
    }]);

    // 3. Actualizar en memoria
    this._productos.update(list => list.map(p => p.id === productoId ? { ...p, stock_actual: nuevoStock } : p));
  }


}
