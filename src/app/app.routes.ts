import { Router, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { superadminGuard } from './core/guards/superadmin.guard';
import { vendedorGuard } from './core/guards/vendedor.guard';
import { AuthService } from './core/services/auth.service';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [() => {
      const auth = inject(AuthService);
      const router = inject(Router);
      return auth.usuarioActual() ? router.createUrlTree(['/pos']) : true;
    }],
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'pos',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/pos/pages/dashboard-pos/dashboard-pos.component')
          .then(m => m.DashboardPosComponent)
      },
      {
        path: 'venta',
        loadComponent: () => import('./features/pos/pages/punto-venta/punto-venta.component')
          .then(m => m.PuntoVentaComponent)
      },
      // --- Rutas para admin, superadmin y vendedor ---
      {
        path: 'productos',
        canActivate: [vendedorGuard],
        loadComponent: () => import('./features/pos/pages/lista-productos/lista-productos.component')
          .then(m => m.ListaProductosComponent)
      },
      {
        path: 'proveedores',
        canActivate: [vendedorGuard],
        loadComponent: () => import('./features/pos/pages/lista-proveedores/lista-proveedores.component')
          .then(m => m.ListaProveedoresComponent)
      },
      {
        path: 'devoluciones',
        canActivate: [vendedorGuard],
        loadComponent: () => import('./features/pos/pages/devoluciones/devoluciones.component')
          .then(m => m.DevolucionesComponent)
      },
      {
        path: 'compras',
        canActivate: [vendedorGuard], // cámbialo a adminGuard si el vendedor NO debe registrar compras
        loadComponent: () => import('./features/pos/pages/compras-proveedores/compras-proveedores.component')
          .then(m => m.ComprasProveedoresComponent)
      },
      // --- Rutas exclusivas para Administradores ---
      {
        path: 'departamentos',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/lista-departamentos/lista-departamentos.component')
          .then(m => m.ListaDepartamentosComponent)
      },
      {
        path: 'reporte-ganancias',
        canActivate: [authGuard, adminGuard],
        loadComponent: () => import('./features/pos/pages/reporte-ganancias/reporte-ganancias.component')
          .then(m => m.ReporteGananciasComponent)
      },
      {
        path: 'inventario',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/inventario/inventario.component')
          .then(m => m.InventarioComponent),
        children: [
          { path: '', redirectTo: 'agregar', pathMatch: 'full' },
          { path: 'agregar', loadComponent: () => import('./features/pos/pages/inventario/agregar-stock/agregar-stock.component')
              .then(m => m.AgregarStockComponent) },
          { path: 'ajustes', loadComponent: () => import('./features/pos/pages/inventario/ajustes/ajustes.component')
              .then(m => m.AjustesComponent) },
          { path: 'bajos', loadComponent: () => import('./features/pos/pages/inventario/bajos-stock/bajos-stock.component')
              .then(m => m.BajosStockComponent) },
          { path: 'movimientos', loadComponent: () => import('./features/pos/pages/inventario/movimientos/movimientos.component')
              .then(m => m.MovimientosComponent) },
        ]
      },
      {
        path: 'ventas-reporte',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/reporte-ventas/reporte-ventas.component')
          .then(m => m.ReporteVentasComponent)
      },
      {
        path: 'ventas-diarias',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/ventas-diarias/ventas-diarias.component')
          .then(m => m.VentasDiariasComponent)
      },
      {
        path: 'apertura',
        loadComponent: () => import('./features/pos/pages/apertura-caja/apertura-caja.component')
          .then(m => m.AperturaCajaComponent)
      },
      {
        path: 'cierre-caja',
        canActivate: [authGuard],
        loadComponent: () => import('./features/pos/pages/cierre-caja/cierre-caja.component')
          .then(m => m.CierreCajaComponent)
      },
      {
        path: 'sucursales',
        canActivate: [superadminGuard],
        loadComponent: () => import('./features/pos/pages/sucursales/sucursales.component')
          .then(m => m.SucursalesComponent)
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/gestion-usuarios/gestion-usuarios.component')
          .then(m => m.GestionUsuariosComponent)
      },
      {
        path: 'configuracion',
        canActivate: [superadminGuard],
        loadComponent: () => import('./features/pos/pages/configuracion-pos/configuracion-pos.component')
          .then(m => m.ConfiguracionPosComponent)
      },
      {
        path: 'reporte-compras',
        canActivate: [authGuard, adminGuard],
        loadComponent: () => import('./features/pos/pages/reporte-compras/reporte-compras.component')
          .then(m => m.ReporteComprasComponent)
      },
    ]
  },
  { path: '', redirectTo: 'pos', pathMatch: 'full' },
  { path: '**', redirectTo: 'pos' }
];
