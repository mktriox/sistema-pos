// src/app/core/guards/vendedor.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const vendedorGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const rol = auth.usuarioActual()?.rol;
  return (rol === 'admin' || rol === 'superadmin' || rol === 'vendedor')
    ? true
    : router.createUrlTree(['/pos']);
};
