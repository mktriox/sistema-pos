import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductosService } from '../../../services/productos.service';
import { DepartamentosService } from '../../../services/departamentos.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-bajos-stock',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div>
      <!-- Cabecera con Título y Botón de Exportar -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; flex-wrap: wrap; gap: 16px;">
        <div>
          <h2 style="color: var(--danger); margin-bottom: 4px;">⚠️ Productos Bajos en Inventario</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">
            Listado de productos que necesitan reposición urgente.
          </p>
        </div>

        <div style="display: flex; gap: 12px;">
          <input
            type="text"
            placeholder="🔍 Buscar..."
            [ngModel]="terminoBusqueda()"
            (ngModelChange)="terminoBusqueda.set($event)"
            style="width: 200px; margin: 0; padding: 10px;">
          <button class="btn-success" (click)="exportarExcel()" [disabled]="productosBajos().length === 0">
            📥 Exportar a Excel
          </button>
        </div>
      </div>

      <!-- Tarjeta de Resumen Dinámico -->
      <div class="card"
           style="display: flex; gap: 24px; padding: 20px; margin-bottom: 20px; background: var(--bg-body); border-left: 4px solid var(--warning);">
        <div>
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px;">
            Total Críticos
          </p>
          <h3 style="font-size: 1.8rem; margin: 0; color: var(--warning);">
            {{ productosBajos().length }} Productos
          </h3>
        </div>
        <div style="border-left: 1px solid var(--border); padding-left: 24px;">
          <p style="font-size: 0.8rem; font-weight: bold; color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px;">
            Valor Estimado a Reponer
          </p>
          <h3 style="font-size: 1.8rem; margin: 0; color: var(--text-main);">
            $ {{ valorReposicion() | number:'1.0-0' }}
          </h3>
        </div>
      </div>

      <!-- Tabla -->
      <div class="table-container">
        <table>
          <thead>
          <tr>
            <th>Código</th>
            <th>Descripción</th>
            <th>Departamento</th>
            <th style="text-align: center;">Stock Actual</th>
            <th style="text-align: center;">Stock Mínimo</th>
            <th style="text-align: center;">Acción</th>
          </tr>
          </thead>
          <tbody>
            @if (productosFiltrados().length === 0) {
              <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
                  <span style="font-size: 2rem; display: block; margin-bottom: 10px;">🎉</span>
                  No hay productos con bajo stock.
                </td>
              </tr>
            }
            @for (p of productosFiltrados(); track p.id) {
              <tr>
                <td>
                  <span class="badge"
                        style="background: var(--bg-body); color: var(--primary); border: 1px solid var(--primary); font-weight: bold;">
                    {{ p.codigo_barras }}
                  </span>
                </td>
                <td><strong>{{ p.nombre }}</strong></td>
                <td style="color: var(--text-muted);">{{ obtenerNombreDepartamento(p.departamento_id) }}</td>
                <td style="text-align: center;">
                  <span class="badge"
                        [style.background]="p.stock_actual === 0 ? '#fee2e2' : '#fef3c7'"
                        [style.color]="p.stock_actual === 0 ? '#ef4444' : '#92400e'">
                    {{ p.stock_actual }} {{ p.unidad_medida }}
                  </span>
                </td>
                <td style="text-align: center; color: var(--text-muted);">{{ p.stock_minimo }}</td>
                <td style="text-align: center;">
                  <a [routerLink]="['/pos/inventario/agregar']" class="btn-primary btn-sm" style="text-decoration: none;">
                    + Reponer
                  </a>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class BajosStockComponent {
  public productosSvc = inject(ProductosService);
  public deptosSvc = inject(DepartamentosService);

  terminoBusqueda = signal('');

  // Productos que están bajo el stock mínimo
  productosBajos = computed(() => {
    return this.productosSvc.productos().filter(p => p.stock_actual <= p.stock_minimo);
  });

  // Aplicamos el buscador sobre la lista filtrada
  productosFiltrados = computed(() => {
    const term = this.terminoBusqueda().toLowerCase().trim();
    if (!term) return this.productosBajos();
    return this.productosBajos().filter(p =>
      p.nombre.toLowerCase().includes(term) ||
      p.codigo_barras.includes(term)
    );
  });

  // Estimado del costo para reponer (Precio Compra * (Stock Mínimo - Stock Actual))
  valorReposicion = computed(() => {
    return this.productosBajos().reduce((acc, p) => {
      const faltante = p.stock_minimo - p.stock_actual;
      const costo = p.precio_compra || 0;
      return acc + (faltante * costo);
    }, 0);
  });

  obtenerNombreDepartamento(id?: string) {
    if (!id) return '—';
    return this.deptosSvc.departamentos().find(d => d.id === id)?.nombre || '—';
  }

  // Exportar a Excel / CSV
  exportarExcel() {
    const lista = this.productosBajos();
    if (lista.length === 0) return;

    let csvContent = "\uFEFF";
    csvContent += "Codigo;Descripcion;Departamento;Stock Actual;Stock Minimo;Precio Compra\n";

    lista.forEach(p => {
      const depto = this.obtenerNombreDepartamento(p.departamento_id);
      csvContent += `${p.codigo_barras};${p.nombre};${depto};${p.stock_actual};${p.stock_minimo};${p.precio_compra}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Bajo_Stock_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
