import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { NotificationService } from './core/services/notification.service';
import { AuthService } from './core/services/auth.service';
import { CommonModule } from '@angular/common';
import { SupabaseService } from './core/services/supabase.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div style="width: 100%; min-height: 100vh; padding: 12px 24px 0 24px; max-width: 1400px; margin: 0 auto;">

      @if (auth.usuarioActual()) {
        <div class="header-pos" style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px;">
          <div>
            <h1>Sistema POS</h1>
            <p style="color: var(--text-muted); margin-bottom: 20px;">
              Bienvenido, <strong>{{ auth.usuarioActual()?.nombre }}</strong>
            </p>
          </div>

          <div style="display: flex; gap: 12px; align-items: center;">
            <button class="btn-primary btn-sm" style="background: #f1f5f9; color: #334155; border: 1px solid var(--border);" (click)="toggleTheme()">
              @if (isDarkMode) { ☀️ Modo Claro } @else { 🌙 Modo Oscuro }
            </button>
            <button class="btn-danger btn-sm" (click)="auth.logout()">Cerrar Sesión</button>
          </div>
        </div>

        <!-- Menú de navegación principal -->
        <nav class="tabs">
          <a routerLink="/pos" routerLinkActive="active" class="tab" [routerLinkActiveOptions]="{exact: true}">🏠 Inicio</a>
          <a routerLink="/pos/venta" routerLinkActive="active" class="tab">🛒 Ir a la Caja</a>

          @if (auth.isAdmin()) {
            <a routerLink="/pos/ventas-reporte" routerLinkActive="active" class="tab">📊 Reportes Globales</a>
          }
        </nav>
      }

      <router-outlet />

      <div class="toasts">
        @for (n of notifications.notificaciones(); track n.id) {
          <div class="toast toast-{{ n.tipo }}" (click)="notifications.remove(n.id)">
            {{ n.mensaje }}
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 12px;
      overflow-x: auto;
      white-space: nowrap;
    }

    .tab {
      padding: 8px 16px;
      text-decoration: none;
      font-weight: 500;
      font-size: 0.95rem;
      color: var(--text-muted);
      border-radius: var(--radius-md);
      transition: all 0.2s;
    }

    .tab:hover { background: var(--primary-light); color: var(--primary); }
    .tab.active { background: var(--primary); color: white; }

    @media (max-width: 768px) {
      .header-pos {
        flex-direction: column !important;
        gap: 12px;
      }
    }
  `]
})
export class AppComponent {
  readonly notifications = inject(NotificationService);
  readonly auth = inject(AuthService);
  private supa = inject(SupabaseService);

  isDarkMode = false;

  constructor() {
    const savedTheme = localStorage.getItem('fid_theme');
    if (savedTheme === 'dark') {
      this.isDarkMode = true;
      document.body.classList.add('dark-mode');
    }

    setInterval(async () => {
      const currentUser = this.auth.usuarioActual();
      if (currentUser && this.supa.supabase) {
        try {
          const { data, error } = await this.supa.supabase
            .from('usuarios')
            .select('id')
            .eq('id', currentUser.id)
            .single();

          if (!error && !data) {
            this.auth.logout();
            alert('Tu sesión ha sido cerrada por un administrador.');
          }
        } catch (e) {
          console.error('Error verificando sesión', e);
        }
      }
    }, 60000);
  }

  toggleTheme() {
    this.isDarkMode = !this.isDarkMode;
    if (this.isDarkMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('fid_theme', 'dark');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('fid_theme', 'light');
    }
  }
}
