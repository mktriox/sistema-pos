import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DepartamentosService, Departamento } from '../../services/departamentos.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-lista-departamentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2>🗂️ Departamentos / Categorías</h2>
          <p style="color: var(--text-muted); font-size: 0.9rem;">Agrupa tus productos (Ej: Confites, Cigarros, Bebidas).</p>
        </div>
        <button class="btn-primary" (click)="abrirModal()">+ Nuevo Departamento</button>
      </div>

      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Descripción</th>
              <th style="width: 80px;">Acciones</th>
            </tr>
          </thead>
          <tbody>
            @if (departamentosSvc.departamentos().length === 0) {
              <tr><td colspan="3" style="text-align: center; padding: 20px;">No hay departamentos creados.</td></tr>
            }
            @for (d of departamentosSvc.departamentos(); track d.id) {
              <tr>
                <td><strong>{{ d.nombre }}</strong></td>
                <td style="color: var(--text-muted);">{{ d.descripcion || '—' }}</td>
                <td>
                  <button class="btn-sm" style="background: #fee2e2; color: #ef4444;" (click)="eliminar(d.id!)">🗑️</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal -->
    @if (modalAbierto()) {
      <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);">
        <div class="card" style="width: 90%; max-width: 400px; margin: 0;">
          <h2>Nuevo Departamento</h2>

          <div class="form-group">
            <label>Nombre *</label>
            <input [(ngModel)]="form.nombre" placeholder="Ej: Confites">
          </div>
          <div class="form-group">
            <label>Descripción</label>
            <input [(ngModel)]="form.descripcion" placeholder="Ej: Dulces y chocolates">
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
export class ListaDepartamentosComponent {
  public departamentosSvc = inject(DepartamentosService);
  private notify = inject(NotificationService);

  modalAbierto = signal(false);
  form: Departamento = { nombre: '', descripcion: '' };

  abrirModal() {
    this.form = { nombre: '', descripcion: '' };
    this.modalAbierto.set(true);
  }

  cerrarModal() { this.modalAbierto.set(false); }

  async guardar() {
    if (!this.form.nombre.trim()) return this.notify.error('El nombre es obligatorio');
    try {
      await this.departamentosSvc.crear(this.form);
      this.notify.success('Departamento creado');
      this.cerrarModal();
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  async eliminar(id: string) {
    if (!confirm('¿Eliminar departamento? (Los productos asociados podrían fallar)')) return;
    try {
      await this.departamentosSvc.eliminar(id);
      this.notify.success('Departamento eliminado');
    } catch (e: any) {
      this.notify.error('No se puede eliminar si tiene productos asociados');
    }
  }
}
