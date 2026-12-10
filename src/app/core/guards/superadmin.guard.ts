import {CanActivateFn, Router} from '@angular/router';
import {inject} from "@angular/core";
import {AuthService} from "../services/auth.service";

export const superadminGuard: CanActivateFn = (route, state) => {
 const auth = inject(AuthService);
 const router = inject(Router);

 if(auth.isSuperAdmin()) return true;

 //Si no es superadmin, lo mandamos al dashboard sin romper la app
  router.navigate(['/pos']);
  return false;
};
