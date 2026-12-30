import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductosService, Producto } from '../../services/productos.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { DepartamentosService } from '../../services/departamentos.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-lista-productos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h2>📦 Catálogo de Productos</h2>
        @if (auth.puedeOperar()) {
          <button class="btn-primary" (click)="abrirModal()">+ Nuevo Producto</button>
        }
      </div>

      <div class="table-container">
        <table>
          <thead>
          <tr>
            <th>Código</th>
            <th>Producto</th>
            <th>Precio Venta</th>
            <th>Stock</th>
            @if (auth.puedeOperar()) {
              <th>Acciones</th>
            }
            <th>Departamento</th>
          </tr>
          </thead>
          <tbody>
            @for (p of productosSvc.productos(); track p.id) {
              <tr [style.background]="p.stock_actual <= p.stock_minimo ? (esModoOscuro() ? '#78350f' : '#fef3c7') : ''"
                  [style.color]="p.stock_actual <= p.stock_minimo ? (esModoOscuro() ? '#fde68a' : '#92400e') : ''">
                <td><span class="badge badge-info">{{ p.codigo_barras }}</span></td>
                <td>
                  <strong>{{ p.nombre }}</strong>
                  @if (p.stock_actual <= p.stock_minimo) {
                    <span class="badge badge-warn" style="margin-left: 8px;">⚠️ Bajo Stock</span>
                  }
                </td>
                <td>$ {{ p.precio_venta | number:'1.0-0' }}</td>
                <td>{{ p.stock_actual }} {{ p.unidad_medida }}</td>
                @if (auth.puedeOperar()) {
                  <td>
                    <button class="btn-sm" style="background: #e0e7ff; color: #4338ca;" (click)="editar(p)">✏️</button>
                    @if (auth.isAdmin()) {
                      <button class="btn-sm" style="background: #fee2e2; color: #ef4444; margin-left: 4px;" (click)="eliminar(p.id!)">🗑️</button>
                    }
                  </td>
                }
                <td>{{ obtenerNombreDepartamento(p.departamento_id) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Crear/Editar -->
    @if (modalAbierto()) {
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);">
        <div class="card" style="width: 90%; max-width: 600px; margin: 0; max-height: 90vh; overflow-y: auto;">
          <h2>{{ editandoId() ? 'Editar Producto' : 'Nuevo Producto' }}</h2>

          <div class="grid-2">
            <div class="form-group">
              <label>Código de Barras *</label>
              <input [(ngModel)]="form.codigo_barras" placeholder="Ej: 7801234567890">
            </div>
            <div class="form-group">
              <label>Nombre *</label>
              <input [(ngModel)]="form.nombre" placeholder="Ej: Coca-Cola 1.5L">
            </div>
            <div class="form-group">
              <label>Departamento</label>
              <select [(ngModel)]="form.departamento_id">
                <option [ngValue]="undefined">— Sin departamento —</option>
                @for (d of departamentosSvc.departamentos(); track d.id) {
                  <option [value]="d.id">{{ d.nombre }}</option>
                }
              </select>
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label>Precio Compra</label>
              <input type="number" [(ngModel)]="form.precio_compra">
            </div>
            <div class="form-group">
              <label>Precio Venta *</label>
              <input type="number" [(ngModel)]="form.precio_venta">
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label>Stock Actual</label>
              <input type="number" [(ngModel)]="form.stock_actual" [disabled]="editandoId() !== null">
              @if (editandoId() !== null) {
                <small style="color: var(--text-muted); font-size: 0.7rem;">
                  El stock se ajusta desde Inventario o Compras.
                </small>
              }
            </div>
            <div class="form-group">
              <label>Stock Mínimo (Alerta)</label>
              <input type="number" [(ngModel)]="form.stock_minimo">
            </div>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label>Unidad de Medida</label>
              <select [(ngModel)]="form.unidad_medida">
                <option value="PZA">Pieza (PZA)</option>
                <option value="KG">Kilogramo (KG)</option>
                <option value="LT">Litro (LT)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Impuesto (%)</label>
              <input type="number" [(ngModel)]="form.impuesto_porcentaje">
            </div>
          </div>

          <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button class="btn-primary" style="flex: 1;" (click)="guardar()">Guardar</button>
            <button class="btn-primary" style="flex: 1; background: transparent; border: 1px solid var(--border); color: var(--text-main);" (click)="cerrarModal()">Cancelar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class ListaProductosComponent {
  public productosSvc = inject(ProductosService);
  private notify = inject(NotificationService);
  public departamentosSvc = inject(DepartamentosService);
  public auth = inject(AuthService);

  modalAbierto = signal(false);
  editandoId = signal<string | null>(null);

  form: Producto = this.limpiarFormulario();

  limpiarFormulario(): Producto {
    return {
      codigo_barras: '',
      nombre: '',
      precio_compra: 0,
      precio_venta: 0,
      stock_actual: 0,
      stock_minimo: 5,
      unidad_medida: 'PZA',
      impuesto_porcentaje: 19,
      es_granel: false,
      activo: true
    };
  }

  abrirModal() {
    this.editandoId.set(null);
    this.form = this.limpiarFormulario();
    this.modalAbierto.set(true);
  }

  editar(p: Producto) {
    if (!this.auth.puedeOperar()) return;
    this.editandoId.set(p.id!);
    this.form = { ...p };
    this.modalAbierto.set(true);
  }

  cerrarModal() { this.modalAbierto.set(false); }

  async guardar() {
    if (!this.form.nombre || !this.form.codigo_barras) {
      return this.notify.error('Nombre y código son obligatorios');
    }

    try {
      if (this.editandoId()) {
        if (!this.auth.puedeOperar()) return this.notify.error('No autorizado para editar productos');
        await this.productosSvc.actualizar(this.editandoId()!, this.form);
        this.notify.success('Producto actualizado');
      } else {
        await this.productosSvc.crear(this.form);
        this.notify.success('Producto creado');
      }
      this.cerrarModal();
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  async eliminar(id: string) {
    if (!this.auth.isAdmin()) return;
    if (!confirm('¿Eliminar este producto?')) return;
    try {
      const res: any = await this.productosSvc.eliminar(id);
      if (res?.desactivado) {
        this.notify.warning('El producto tiene ventas asociadas; se desactivó en lugar de eliminarse.');
      } else {
        this.notify.success('Producto eliminado');
      }
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  obtenerNombreDepartamento(id?: string): string {
    if (!id) return '-';
    return this.departamentosSvc.departamentos().find(d => d.id === id)?.nombre || '-';
  }

  esModoOscuro(): boolean {
    return document.body.classList.contains('dark-mode');
  }
}
