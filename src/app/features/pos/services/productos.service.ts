import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';
import {contieneHtml, limpiarHtml} from "../../../core/utils/sanitize";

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
    const { data, error } = await this.supa.supabase!.rpc('registrar_producto', {
      p_codigo_barras: producto.codigo_barras,
      p_nombre: producto.nombre,
      p_precio_compra: producto.precio_compra,
      p_precio_venta: producto.precio_venta,
      p_stock_minimo: producto.stock_minimo,
      p_unidad_medida: producto.unidad_medida,
      p_impuesto_porcentaje: producto.impuesto_porcentaje,
      p_departamento_id: producto.departamento_id ?? null
    });
    if (error) throw new Error(error.message);
    await this.cargarProductos();
    return data;
  }

  async actualizar(id: string, cambios: Partial<Producto>) {
    if (cambios.nombre !== undefined) {
      if (!limpiarHtml(cambios.nombre)) throw new Error('El nombre del producto es obligatorio');
      if (contieneHtml(cambios.nombre)) {
        throw new Error('El nombre del producto no puede contener < o >');
      }
      cambios.nombre = limpiarHtml(cambios.nombre);
    }
    if (cambios.descripcion && contieneHtml(cambios.descripcion)) {
      throw new Error('La descripción no puede contener < o >');
    }

    const { error } = await this.supa.supabase!.rpc('actualizar_producto_v2', {
      p_id: id,
      p_codigo_barras: cambios.codigo_barras ?? '',
      p_nombre: cambios.nombre ?? '',
      p_precio_compra: cambios.precio_compra ?? null,
      p_precio_venta: cambios.precio_venta ?? null,
      p_stock_minimo: cambios.stock_minimo ?? null,
      p_unidad_medida: cambios.unidad_medida ?? null,
      p_impuesto_porcentaje: cambios.impuesto_porcentaje ?? null,
      p_departamento_id: cambios.departamento_id ?? null,
      p_descripcion: cambios.descripcion ?? null,
      p_activo: cambios.activo ?? true,
      p_stock_actual: cambios.stock_actual ?? null
    });

    if (error) throw new Error(error.message);
    await this.cargarProductos();
  }

  async eliminar(id: string) {
    // Verificar si el producto tiene ventas asociadas
    const { count, error: errCount } = await this.supa.supabase!
      .from('ventas_detalle')
      .select('id', { count: 'exact', head: true })
      .eq('producto_id', id);

    if (errCount) throw new Error(errCount.message);

    if ((count ?? 0) > 0) {
      const { error } = await this.supa.supabase!
        .from('productos')
        .update({ activo: false })
        .eq('id', id);
      if (error) throw new Error(error.message);
      this._productos.update(list => list.map(p => p.id === id ? { ...p, activo: false } : p));
      return { desactivado: true };
    }

    const { error } = await this.supa.supabase!
      .from('productos')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    this._productos.update(list => list.filter(p => p.id !== id));
    return { desactivado: false };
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
