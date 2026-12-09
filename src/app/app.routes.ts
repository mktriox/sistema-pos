import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'pos',
    canActivate: [authGuard, adminGuard],
    children: [
      { path: '', loadComponent: () => import('./features/pos/pages/dashboard-pos/dashboard-pos.component').then(m => m.DashboardPosComponent) },
      { path: 'venta', loadComponent: () => import('./features/pos/pages/punto-venta/punto-venta.component').then(m => m.PuntoVentaComponent) },
      { path: 'productos', loadComponent: () => import('./features/pos/pages/lista-productos/lista-productos.component').then(m => m.ListaProductosComponent) },
      { path: 'departamentos', loadComponent: () => import('./features/pos/pages/lista-departamentos/lista-departamentos.component').then(m => m.ListaDepartamentosComponent) },
      {
        path: 'inventario',
        loadComponent: () => import('./features/pos/pages/inventario/inventario.component').then(m => m.InventarioComponent),
        children: [
          { path: '', redirectTo: 'agregar', pathMatch: 'full' },
          { path: 'agregar', loadComponent: () => import('./features/pos/pages/inventario/agregar-stock/agregar-stock.component').then(m => m.AgregarStockComponent) },
          { path: 'ajustes', loadComponent: () => import('./features/pos/pages/inventario/ajustes/ajustes.component').then(m => m.AjustesComponent) },
          { path: 'bajos', loadComponent: () => import('./features/pos/pages/inventario/bajos-stock/bajos-stock.component').then(m => m.BajosStockComponent) },
          { path: 'movimientos', loadComponent: () => import('./features/pos/pages/inventario/movimientos/movimientos.component').then(m => m.MovimientosComponent) },
        ]
      },
      { path: 'ventas-reporte', loadComponent: () => import('./features/pos/pages/reporte-ventas/reporte-ventas.component').then(m => m.ReporteVentasComponent) },
      { path: 'cierre-caja', loadComponent: () => import('./features/pos/pages/cierre-caja/cierre-caja.component').then(m => m.CierreCajaComponent) },
      { path: 'sucursales', loadComponent: () => import('./features/pos/pages/sucursales/sucursales.component').then(m => m.SucursalesComponent) },
      { path: 'configuracion', loadComponent: () => import('./features/pos/pages/configuracion-pos/configuracion-pos.component').then(m => m.ConfiguracionPosComponent) }
    ]
  },
  { path: '', redirectTo: 'pos', pathMatch: 'full' },
  { path: '**', redirectTo: 'pos' }
];
