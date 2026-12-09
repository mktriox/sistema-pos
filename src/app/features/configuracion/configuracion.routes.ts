import { Routes } from '@angular/router';

export const CONFIG_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/config-panel/config-panel.component')
        .then(m => m.ConfigPanelComponent)
  },
  {
    path: 'usuarios',
    loadComponent: ()=>
      import('./pages/usuarios/usuarios.component')
        .then(m => m.UsuariosComponent)
  }
];
