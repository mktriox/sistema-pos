import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Esperar hasta 1 segundo a que el perfil esté cargado
  for (let i = 0; i < 10; i++) {
    if (auth.usuarioActual() !== null) return true;
    await new Promise(r => setTimeout(r, 100));
  }

  router.navigate(['/login']);
  return false;
};
