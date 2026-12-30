import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { RouterLink } from '@angular/router';
import { ProductosService, Producto } from "../../services/productos.service";
import { ProveedoresService, Proveedor } from "../../services/proveedores.service";
import { AuthService } from "../../../../core/services/auth.service";
import { SupabaseService } from "../../../../core/services/supabase.service";
import { NotificationService } from "../../../../core/services/notification.service";
import {contieneHtml} from "../../../../core/utils/sanitize";

@Component({
  selector: 'app-compras-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="card" style="max-width: 900px; margin: 0 auto;">

      <!-- Cabecera -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2 style="margin-bottom: 4px;">📦 Registrar Compra a Proveedor</h2>
          <p style="color: var(--text-muted); margin: 0;">Ingresa la mercadería que llegó para sumar al stock y registrar el gasto.</p>
        </div>
        <a routerLink="/pos" class="btn-primary" style="text-decoration: none; background: transparent; border: 1px solid var(--border); color: var(--text-main);">
          ← Volver al Inicio
        </a>
      </div>

      <!-- Proveedor + fecha -->
      <div class="grid-2" style="margin-bottom: 20px;">
        <div class="form-group">
          <label>Proveedor</label>
          <input
            type="text"
            list="lista-proveedores"
            [(ngModel)]="proveedorTexto"
            (ngModelChange)="onProveedorInput($event)"
            placeholder="Ej: CCU, Embotelladora Andina...">
          <datalist id="lista-proveedores">
            @for (p of proveedoresSvc.proveedores(); track p.id) {
              <option [value]="p.nombre"></option>
            }
          </datalist>
          @if (proveedorTexto.trim() && !proveedorSeleccionado()) {
            <small style="color: var(--warning);">Proveedor nuevo: se registrará al guardar la compra.</small>
          }
        </div>
        <div class="form-group">
          <label>Fecha</label>
          <input type="date" [value]="fecha" disabled>
        </div>
      </div>

      <!-- Buscador / nuevo producto -->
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
          <button class="btn-primary" style="background: var(--success);" (click)="toggleNuevoProducto()">
            + Nuevo producto
          </button>
        </div>

        @if (mostrarNuevoProducto()) {
          <div style="margin-top: 16px; padding: 16px; background: var(--bg-card); border: 1px solid var(--border); border-radius: 8px;">
            <h4 style="margin: 0 0 12px;">Crear producto nuevo</h4>
            <div class="grid-2" style="gap: 12px;">
              <div class="form-group">
                <label>Código de barras *</label>
                <input type="text" [(ngModel)]="nuevoProducto.codigo_barras" placeholder="Ej: 7801234567890">
              </div>
              <div class="form-group">
                <label>Nombre *</label>
                <input type="text" [(ngModel)]="nuevoProducto.nombre" placeholder="Ej: Lucky Amber 330ml">
              </div>
              <div class="form-group">
                <label>Precio compra (costo unitario) *</label>
                <input type="number" [(ngModel)]="nuevoProducto.precio_compra" min="0">
              </div>
              <div class="form-group">
                <label>Precio venta *</label>
                <input type="number" [(ngModel)]="nuevoProducto.precio_venta" min="0">
              </div>
              <div class="form-group">
                <label>Stock mínimo</label>
                <input type="number" [(ngModel)]="nuevoProducto.stock_minimo" min="0">
              </div>
              <div class="form-group">
                <label>Unidad de medida</label>
                <select [(ngModel)]="nuevoProducto.unidad_medida">
                  <option value="unidad">Unidad</option>
                  <option value="kg">Kilogramo</option>
                  <option value="litro">Litro</option>
                </select>
              </div>
            </div>
            <div style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 12px;">
              <button class="btn-primary" style="background: transparent; border: 1px solid var(--border); color: var(--text-main);" (click)="toggleNuevoProducto()">
                Cancelar
              </button>
              <button class="btn-success" (click)="crearYAgregarProducto()" [disabled]="creandoProducto()">
                {{ creandoProducto() ? 'Guardando...' : 'Guardar y agregar' }}
              </button>
            </div>
          </div>
        }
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
                <td>
                  <strong>{{ item.producto.nombre }}</strong>
                  @if (item.esNuevo) {
                    <span class="badge" style="background: var(--success-light); color: var(--success); margin-left: 6px;">Nuevo</span>
                  }
                </td>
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

      <!-- Totales -->
      <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-body); padding: 20px; border-radius: 8px; margin-bottom: 24px;">
        <div>
          <span style="font-size: 1.2rem; font-weight: bold;">Total a Pagar: </span>
          <span style="font-size: 1.5rem; font-weight: bold; color: var(--success);">$ {{ totalCompra() | number:'1.0-0' }}</span>
        </div>
        <button class="btn-success" style="padding: 14px 28px; font-size: 1.1rem;" (click)="guardarCompra()" [disabled]="itemsCompra().length === 0 || !proveedorTexto.trim()">
          ✅ Registrar Compra
        </button>
      </div>

      <!-- Últimas compras -->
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
  public proveedoresSvc = inject(ProveedoresService);

  // Proveedor
  proveedorTexto = '';
  proveedorSeleccionado = signal<Proveedor | null>(null);

  fecha = new Date().toISOString().split('T')[0];
  codigoBusqueda = '';

  itemsCompra = signal<any[]>([]);
  ultimasCompras = signal<any[]>([]);

  // Producto nuevo
  mostrarNuevoProducto = signal(false);
  creandoProducto = signal(false);
  nuevoProducto: Partial<Producto> = this.productoVacio();

  ngOnInit() {
    this.cargarUltimasCompras();
    this.proveedoresSvc.cargarProveedores();
  }

  onProveedorInput(valor: string) {
    this.proveedorTexto = valor;
    const encontrado = this.proveedoresSvc.buscarPorNombre(valor);
    this.proveedorSeleccionado.set(encontrado ?? null);
  }

  private productoVacio(): Partial<Producto> {
    return {
      codigo_barras: '',
      nombre: '',
      precio_compra: 0,
      precio_venta: 0,
      stock_actual: 0,
      stock_minimo: 0,
      unidad_medida: 'unidad',
      impuesto_porcentaje: 0,
      es_granel: false,
      activo: true
    };
  }

  toggleNuevoProducto() {
    this.mostrarNuevoProducto.update(v => !v);
    if (!this.mostrarNuevoProducto()) {
      this.nuevoProducto = this.productoVacio();
    }
  }

  async crearYAgregarProducto() {
    const np = this.nuevoProducto;
    if (contieneHtml(np.nombre)) {
      return this.notify.error('El nombre no puede contener < o >');
    }
    if (contieneHtml(np.codigo_barras)) {
      return this.notify.error('El código de barras no puede contener < o >');
    }
    if (!np.codigo_barras?.trim()) return this.notify.error('El código de barras es obligatorio');
    if (!np.nombre?.trim()) return this.notify.error('El nombre es obligatorio');
    if ((np.precio_compra ?? 0) <= 0) return this.notify.error('El precio de compra debe ser mayor a 0');
    if ((np.precio_venta ?? 0) <= 0) return this.notify.error('El precio de venta debe ser mayor a 0');

    const existente = this.productoSvc.productos().find(p => p.codigo_barras === np.codigo_barras!.trim());
    if (existente) {
      return this.notify.warning('Ya existe un producto con ese código. Búscalo y agrégalo.');
    }

    this.creandoProducto.set(true);
    try {
      const creado = await this.productoSvc.crear({
        ...(np as Producto),
        codigo_barras: np.codigo_barras!.trim(),
        nombre: np.nombre!.trim(),
        stock_actual: 0,
        activo: true
      });

      this.itemsCompra.update(list => [...list, {
        producto: creado,
        cantidad: 1,
        costoTotal: creado.precio_compra || 0,
        esNuevo: true
      }]);

      this.notify.success(`Producto "${creado.nombre}" creado y agregado a la compra.`);
      this.nuevoProducto = this.productoVacio();
      this.mostrarNuevoProducto.set(false);
    } catch (e: any) {
      this.notify.error('Error al crear producto: ' + e.message);
    } finally {
      this.creandoProducto.set(false);
    }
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
      return this.notify.error('Producto no encontrado. Usa "+ Nuevo producto" para crearlo.');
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

  private async obtenerOCrearProveedor(nombre: string): Promise<Proveedor> {
    const existente = this.proveedoresSvc.buscarPorNombre(nombre);
    if (existente) return existente;

    const nuevo = await this.proveedoresSvc.crear({
      nombre: nombre.trim(),
      activo: true
    });
    this.proveedorSeleccionado.set(nuevo);
    return nuevo;
  }

  async guardarCompra() {
    const nombreProveedor = this.proveedorTexto.trim();
    if (!nombreProveedor) return this.notify.error('Ingresa el nombre del proveedor');
    if (this.itemsCompra().length === 0) return this.notify.error('Agrega al menos un producto');

    const items = this.itemsCompra().map(i => ({
      producto_id: i.producto.id,
      cantidad: Number(i.cantidad),
      costo_total: Number(i.costoTotal)
    }));

    try {
      const { data, error } = await this.supa.supabase.rpc('registrar_compra', {
        p_proveedor_nombre: nombreProveedor,
        p_items: items
      });

      if (error) throw error;

      this.notify.success(`Compra registrada. Proveedor: ${data.proveedor_nombre}`);
      this.proveedorTexto = '';
      this.proveedorSeleccionado.set(null);
      this.itemsCompra.set([]);
      this.codigoBusqueda = '';
      await this.productosSvc.cargarProductos();
      await this.proveedoresSvc.cargarProveedores();
      await this.cargarUltimasCompras();
    } catch (e: any) {
      this.notify.error('Error al registrar compra: ' + (e.message ?? e));
    }
  }
}
