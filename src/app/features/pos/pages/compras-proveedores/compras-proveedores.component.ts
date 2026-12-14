import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { RouterLink } from '@angular/router';
import { ProductosService } from "../../services/productos.service";
import { AuthService } from "../../../../core/services/auth.service";
import { SupabaseService } from "../../../../core/services/supabase.service";
import { NotificationService } from "../../../../core/services/notification.service";

@Component({
  selector: 'app-compras-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="card" style="max-width: 900px; margin: 0 auto;">

      <!-- Cabecera con botón de volver -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2 style="margin-bottom: 4px;">📦 Registrar Compra a Proveedor</h2>
          <p style="color: var(--text-muted); margin: 0;">Ingresa la mercadería que llegó para sumar al stock y registrar el gasto.</p>
        </div>
        <a routerLink="/pos" class="btn-primary" style="text-decoration: none; background: transparent; border: 1px solid var(--border); color: var(--text-main);">
          ← Volver al Inicio
        </a>
      </div>

      <div class="grid-2" style="margin-bottom: 20px;">
        <div class="form-group">
          <label>Proveedor</label>
          <input type="text" [(ngModel)]="proveedor" placeholder="Ej: CCU, Embotelladora Andina...">
        </div>
        <div class="form-group">
          <label>Fecha</label>
          <input type="date" [value]="fecha" disabled>
        </div>
      </div>

      <!-- Buscador de productos -->
      <div style="background: var(--bg-body); padding: 16px; border-radius: 8px; border: 1px solid var(--border); margin-bottom: 20px;">
        <label style="display: block; margin-bottom: 8px; font-weight: bold;">Agregar Producto</label>
        <div style="display: flex; gap: 12px;">
          <input
            type="text"
            [(ngModel)]="codigoBusqueda"
            (keyup.enter)="buscarProducto()"
            placeholder="Escanea o escribe el código..."
            style="flex: 1;">
          <button class="btn-primary" (click)="buscarProducto()">🔍 Buscar</button>
        </div>
      </div>

      <!-- Tabla de productos agregados -->
      <div class="table-container" style="margin-bottom: 20px;">
        <table>
          <thead>
          <tr>
            <th>Código</th>
            <th>Producto</th>
            <th style="width: 120px; text-align: center;">Cantidad</th>
            <th style="width: 150px; text-align: right;">Costo Total</th>
            <th style="width: 50px;"></th>
          </tr>
          </thead>
          <tbody>
            @if (itemsCompra().length === 0) {
              <tr><td colspan="5" style="text-align: center; padding: 20px; color: var(--text-muted);">No hay productos en esta compra.</td></tr>
            }
            @for (item of itemsCompra(); track item.producto.id) {
              <tr>
                <td><span class="badge badge-info">{{ item.producto.codigo_barras }}</span></td>
                <td><strong>{{ item.producto.nombre }}</strong></td>
                <td>
                  <input type="number" [(ngModel)]="item.cantidad" min="1" style="width: 100%; text-align: center;">
                </td>
                <td>
                  <input type="number" [(ngModel)]="item.costoTotal" min="0" style="width: 100%; text-align: right;">
                </td>
                <td>
                  <button class="btn-sm" style="background: #fee2e2; color: #ef4444;" (click)="quitarItem(item.producto.id!)">🗑️</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Totales y botón guardar -->
      <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-body); padding: 20px; border-radius: 8px; margin-bottom: 24px;">
        <div>
          <span style="font-size: 1.2rem; font-weight: bold;">Total a Pagar: </span>
          <span style="font-size: 1.5rem; font-weight: bold; color: var(--success);">$ {{ totalCompra() | number:'1.0-0' }}</span>
        </div>
        <button class="btn-success" style="padding: 14px 28px; font-size: 1.1rem;" (click)="guardarCompra()" [disabled]="itemsCompra().length === 0 || !proveedor">
          ✅ Registrar Compra
        </button>
      </div>

      <!-- Últimas compras registradas -->
      <div class="card" style="margin-bottom: 0;">
        <h3>🕒 Últimas compras registradas</h3>
        @if (ultimasCompras().length === 0) {
          <p style="color: var(--text-muted); font-size: 0.9rem;">No hay compras recientes.</p>
        } @else {
          <div class="table-container">
            <table>
              <thead>
              <tr>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th style="text-align: right;">Monto</th>
              </tr>
              </thead>
              <tbody>
                @for (c of ultimasCompras(); track c.id) {
                  <tr>
                    <td>{{ c.fecha | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td><strong>{{ c.proveedor_nombre }}</strong></td>
                    <td style="text-align: right; font-weight: bold; color: var(--danger);">$ {{ c.total_compra | number:'1.0-0' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

    </div>
  `
})
export class ComprasProveedoresComponent implements OnInit {
  private productoSvc = inject(ProductosService);
  private authSvc = inject(AuthService);
  private supa = inject(SupabaseService);
  private notify = inject(NotificationService);
  public productosSvc = inject(ProductosService);

  proveedor = '';
  fecha = new Date().toISOString().split('T')[0];
  codigoBusqueda = '';

  itemsCompra = signal<any[]>([]);
  ultimasCompras = signal<any[]>([]);

  ngOnInit() {
    this.cargarUltimasCompras();
  }

  async cargarUltimasCompras() {
    if (!this.supa.supabase) return;
    const { data } = await this.supa.supabase
      .from('compras')
      .select('*')
      .order('fecha', { ascending: false })
      .limit(5);
    if (data) this.ultimasCompras.set(data);
  }

  totalCompra() {
    return this.itemsCompra().reduce((acc, item) => acc + (item.costoTotal || 0), 0);
  }

  buscarProducto() {
    const codigo = this.codigoBusqueda.trim();
    if (!codigo) return;
    const producto = this.productoSvc.productos().find(p => p.codigo_barras === codigo);
    if (!producto) {
      return this.notify.error('Producto no encontrado');
    }
    if (this.itemsCompra().some(i => i.producto.id === producto.id)) {
      return this.notify.warning('El Producto ya está en la lista');
    }
    this.itemsCompra.update(list => [...list, {
      producto: producto,
      cantidad: 1,
      costoTotal: producto.precio_compra || 0
    }]);
    this.codigoBusqueda = '';
  }

  quitarItem(productoId: string) {
    this.itemsCompra.update(list => list.filter(i => i.producto.id !== productoId));
  }

  async guardarCompra() {
    if (!this.proveedor.trim()) return this.notify.error('Ingresa el nombre del proveedor');
    if (this.itemsCompra().length === 0) return this.notify.error('Agrega al menos un producto');

    try {
      const { data: compraData, error: errorCompra } = await this.supa.supabase
        .from('compras')
        .insert([{
          proveedor_nombre: this.proveedor,
          total_compra: this.totalCompra(),
          usuario_id: this.authSvc.usuarioActual()?.id
        }])
        .select()
        .single();

      if (errorCompra) throw errorCompra;

      for (const item of this.itemsCompra()) {
        const { data: prodData, error: errProd } = await this.supa.supabase
          .from('productos')
          .select('stock_actual')
          .eq('id', item.producto.id)
          .single();

        if (errProd) throw new Error(`Error buscando producto: ${errProd.message}`);

        const stockActual = prodData.stock_actual || 0;
        const nuevoStock = stockActual + item.cantidad;
        const costoUnitario = item.costoTotal / item.cantidad;

        const { error: errUpdate } = await this.supa.supabase
          .from('productos')
          .update({
            stock_actual: nuevoStock,
            precio_compra: costoUnitario
          })
          .eq('id', item.producto.id);

        if (errUpdate) throw new Error(`Error actualizando stock: ${errUpdate.message}`);

        await this.supa.supabase.from('movimientos_inventario').insert([{
          producto_id: item.producto.id,
          cantidad: item.cantidad,
          tipo: 'entrada',
          motivo: `Compra a proveedor: ${this.proveedor}`,
          usuario_id: this.authSvc.usuarioActual()?.id,
          compra_id: compraData.id
        }]);
      }

      this.notify.success('Compra registrada y stock actualizado.');
      this.proveedor = '';
      this.itemsCompra.set([]);
      this.codigoBusqueda = '';
      await this.productosSvc.cargarProductos();
      await this.cargarUltimasCompras();

    } catch (e: any) {
      this.notify.error('Error al registrar compra: ' + e.message);
    }
  }
}
