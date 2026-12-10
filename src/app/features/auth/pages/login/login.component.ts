import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg-body);">
      <div class="card" style="width: 100%; max-width: 400px; padding: 40px;">
        <div style="text-align: center; margin-bottom: 32px;">
          <h1 style="color: var(--primary);">Punto Venta</h1>
          <p style="color: var(--text-muted);">Inicia sesión para continuar</p>
        </div>

        <div class="form-group">
          <label>Usuario</label>
          <input [(ngModel)]="usuario" placeholder="Ej: admin">
        </div>
        <div class="form-group">
          <label>Contraseña</label>
          <input type="password" [(ngModel)]="password" placeholder="••••••••" (keyup.enter)="ingresar()">
        </div>

        @if (error) {
          <p style="color: var(--danger); font-size: 0.85rem; margin-bottom: 16px;">{{ error }}</p>
        }

        <button class="btn-primary" style="width: 100%; padding: 12px;" (click)="ingresar()">
          Ingresar al Sistema
        </button>

        <div style="margin-top: 24px; font-size: 0.8rem; color: var(--text-muted); text-align: center;">
          <p><strong>Admin:</strong> admin / admin</p>
          <p><strong>Vendedor:</strong> vendedor / vendedor123</p>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  usuario = '';
  password = '';
  error = '';

  async ingresar() {
    // Forzamos la validación contra Supabase
    const exito = await this.auth.login(this.usuario, this.password);

    if (exito) {
      this.router.navigate(['/pos']);
    } else {
      this.error = 'Credenciales incorrectas';
    }
  }
}
