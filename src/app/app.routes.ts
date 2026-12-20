import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import {superadminGuard} from "./core/guards/superadmin.guard";

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'pos',
    canActivate: [authGuard], // <-- SOLO authGuard (Cualquier usuario logueado puede entrar)
    children: [
      {
        path: '',
        loadComponent: () => import('./features/pos/pages/dashboard-pos/dashboard-pos.component').then(m => m.DashboardPosComponent)
      },
      {
        path: 'venta',
        loadComponent: () => import('./features/pos/pages/punto-venta/punto-venta.component').then(m => m.PuntoVentaComponent)
      },

      // --- Rutas exclusivas para Administradores ---
      {
        path: 'productos',
        canActivate: [adminGuard], // <-- Admin
        loadComponent: () => import('./features/pos/pages/lista-productos/lista-productos.component').then(m => m.ListaProductosComponent)
      },
      {
        path: 'departamentos',
        canActivate: [adminGuard], // <-- Admin
        loadComponent: () => import('./features/pos/pages/lista-departamentos/lista-departamentos.component').then(m => m.ListaDepartamentosComponent)
      },
      {
        path: 'reporte-ganancias',
        canActivate: [authGuard, adminGuard],
        loadComponent: () => import('./features/pos/pages/reporte-ganancias/reporte-ganancias.component').then(m => m.ReporteGananciasComponent)
      },
      {
        path: 'inventario',
        canActivate: [adminGuard], // <-- Admin
        loadComponent: () => import('./features/pos/pages/inventario/inventario.component').then(m => m.InventarioComponent),
        children: [
          { path: '', redirectTo: 'agregar', pathMatch: 'full' },
          { path: 'agregar', loadComponent: () => import('./features/pos/pages/inventario/agregar-stock/agregar-stock.component').then(m => m.AgregarStockComponent) },
          { path: 'ajustes', loadComponent: () => import('./features/pos/pages/inventario/ajustes/ajustes.component').then(m => m.AjustesComponent) },
          { path: 'bajos', loadComponent: () => import('./features/pos/pages/inventario/bajos-stock/bajos-stock.component').then(m => m.BajosStockComponent) },
          { path: 'movimientos', loadComponent: () => import('./features/pos/pages/inventario/movimientos/movimientos.component').then(m => m.MovimientosComponent) },
        ]
      },
      {
        path: 'ventas-reporte',
        canActivate: [adminGuard], // <-- Admin
        loadComponent: () => import('./features/pos/pages/reporte-ventas/reporte-ventas.component').then(m => m.ReporteVentasComponent)
      },
      {
        path: 'apertura',
        loadComponent: () => import('./features/pos/pages/apertura-caja/apertura-caja.component').then(m => m.AperturaCajaComponent)
      },
      {
        path: 'cierre-caja',
        canActivate: [authGuard],
        loadComponent: () => import('./features/pos/pages/cierre-caja/cierre-caja.component').then(m => m.CierreCajaComponent)
      },
      {
        path: 'sucursales',
        canActivate: [superadminGuard], // <-- Admin
        loadComponent: () => import('./features/pos/pages/sucursales/sucursales.component').then(m => m.SucursalesComponent)
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard], // Admin y Superadmin pueden entrar
        loadComponent: () => import('./features/pos/pages/gestion-usuarios/gestion-usuarios.component').then(m => m.GestionUsuariosComponent)
      },
      {
        path: 'configuracion',
        canActivate: [adminGuard], // <-- Admin
        loadComponent: () => import('./features/pos/pages/configuracion-pos/configuracion-pos.component').then(m => m.ConfiguracionPosComponent)
      },
      {
        path: 'compras',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/compras-proveedores/compras-proveedores.component')
          .then(m => m.ComprasProveedoresComponent)
      },
      {
        path: 'reporte-compras',
        canActivate: [authGuard, adminGuard], // <-- Solo adminGuard (NO superAdminGuard)
        loadComponent: () => import('./features/pos/pages/reporte-compras/reporte-compras.component').then(m => m.ReporteComprasComponent)
      },
      {
        path: 'reporte-ganancias',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/reporte-ganancias/reporte-ganancias.component').then(m => m.ReporteGananciasComponent)
      },
      {
        path: 'devoluciones',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/pos/pages/devoluciones/devoluciones.component').then(m => m.DevolucionesComponent)
      },
    ]
  },
  { path: '', redirectTo: 'pos', pathMatch: 'full' },
  { path: '**', redirectTo: 'pos' }
];
