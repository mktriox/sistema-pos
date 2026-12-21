# Sistema POS venta

Punto de venta web con inventario, caja, reportes y fidelización de clientes.
Construido con **Angular 18** y **Supabase** (Auth + Postgres + Edge Functions).

---

## 🧩 Módulos

- **Punto de Venta (Caja)**
  - Escáner de código de barras y búsqueda por nombre
  - Venta libre / granel (monto manual sin producto)
  - Métodos de pago: Efectivo / Tarjeta
  - Impresión de ticket térmico 80 mm
  - Reimpresión del último ticket
  - Integración con sistema de fidelización (código de cliente)
  - Atajos de teclado: `+`, `-`, `Suprimir`

- **Inventario**
  - Catálogo de productos (CRUD)
  - Departamentos / categorías
  - Movimientos de inventario (entradas, salidas, ajustes)
  - Alertas de bajo stock
  - Sucursales (multi-tienda)
  - Compras a proveedores

- **Caja**
  - Apertura de turno con monto inicial
  - Cierre de turno con efectivo esperado vs real
  - Corte de caja por usuario

- **Reportes**
  - Ventas por período (con exportación a CSV)
  - Ganancias (ingresos − costo de compras)
  - Historial de compras a proveedores

- **Usuarios y roles**
  - `superadmin`: dueño del software (gestiona negocios y sucursales)
  - `admin`: dueño del negocio (gestiona su inventario y reportes)
  - `vendedor`: solo caja

---

## 🏗️ Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 18 (standalone, signals, control flow `@if`/`@for`) |
| Auth | Supabase Auth (email + contraseña) |
| Base de datos | PostgreSQL (Supabase) con RLS |
| Lógica crítica | Funciones RPC transaccionales (`registrar_venta`, `registrar_devolucion`) |
| Edge Functions | `gestion-usuarios`, `recibir-venta-pos`, `obtener-descuentos-cliente` |
| Deploy | Vercel (SPA con `vercel.json`) |
| Estilos | CSS propio con variables, modo claro/oscuro |

---

## 📁 Estructura del proyecto
sistema-pos/
├── src/
│ ├── app/
│ │ ├── core/
│ │ │ ├── guards/ # authGuard, adminGuard, superadminGuard
│ │ │ ├── models/ # Cliente, Producto, Usuario, ...
│ │ │ └── services/ # AuthService, SupabaseService, StorageService, NotificationService
│ │ ├── features/
│ │ │ ├── auth/ # Login
│ │ │ └── pos/
│ │ │ ├── pages/ # dashboard-pos, punto-venta, inventario, reportes, etc.
│ │ │ └── services/ # ProductosService, VentasService, SucursalesService, ...
│ │ ├── shared/ # Componentes y pipes reutilizables
│ │ ├── app.component.ts
│ │ ├── app.config.ts
│ │ └── app.routes.ts
│ ├── environments/
│ │ ├── environment.ts # dev (proyecto Supabase de desarrollo)
│ │ └── environment.prod.ts # prod
│ ├── styles.css # estilos globales (variables, modo oscuro)
│ └── main.ts
├── supabase/
│ ├── README.md
│ └── migrations/
│ ├── 0001_rls_y_politicas.sql
│ ├── 0002_registrar_venta.sql
│ ├── 0003_registrar_devolucion.sql
│ └── 0004_email_en_usuarios.sql
├── angular.json
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.spec.json
├── vercel.json
└── README.md

## 🚀 Cómo correr el proyecto

## Requisitos

- Node.js 18.19+ / 20.11+ / 22+
- Angular CLI 18 (`npm install -g @angular/cli@18`)
- Cuenta de Supabase (dev y prod)

## Instalación

npm install
Desarrollo
bash
ng serve
La app estará en http://localhost:4200.

Build de producción
bash
ng build --configuration production
Salida: dist/sistema-pos/browser.

## ⚙️ Configuración de Supabase

- **1. Crear proyecto**
Crea un proyecto en supabase.com. Anota la Project URL y la publishable key (Settings → API).

- **2. Aplicar migraciones**
En el SQL Editor del proyecto (o desde IntelliJ con conexión directa), aplica los archivos de supabase/migrations/ en orden:

       0001_rls_y_politicas.sql

       0004_email_en_usuarios.sql

       0002_registrar_venta.sql

       0003_registrar_devolucion.sql

       Cada uno debe ejecutarse con SET search_path TO public, auth; al inicio (los archivos ya lo incluyen).

- **3. Crear usuario administrador**
En Authentication → Users → Add user → Create new user:

    Email: admin@tudominio.com

    Password: contraseña segura

    Auto Confirm User: activado

    Luego, en la tabla usuarios de public, inserta el perfil con el UID del usuario:

    INSERT INTO usuarios (id, email, nombre, rol, negocio_id, sucursal_id)
    VALUES (
      '<UID_DEL_USUARIO>',
      'admin@tudominio.com',
      'Administrador',
      'superadmin',
      '<NEGOCIO_ID>',
      '<SUCURSAL_ID>'
    );

  
- **4. Datos mínimos**
    Antes de vender, necesitas al menos:

    Un negocio en negocios

    Una sucursal en sucursales

    El usuario superadmin con negocio_id y sucursal_id asignados

- **5. Edge Functions**

   Despliega las funciones:

   gestion-usuarios — crear/editar/eliminar usuarios desde el dashboard

   recibir-venta-pos — (en el proyecto de fidelización) recibe ventas del POS

   obtener-descuentos-cliente — (en el proyecto de fidelización) consulta cupones del cliente

## 🔐 Seguridad
    Autenticación con Supabase Auth (signInWithPassword).

    RLS activo en todas las tablas, con políticas por rol (superadmin, admin, vendedor).

    Funciones RPC SECURITY DEFINER que validan stock y precios en el servidor.

    usuario_id en ventas y cortes se deriva de auth.uid(), no del cliente.

    Precios se recalculan en el servidor para productos reales; solo los ítems a granel usan el subtotal enviado por el cliente (no existe producto real).

    XSS: los nombres y datos dinámicos del ticket se escapan con escapeHtml antes de escribirse en el iframe de impresión.

    Cabeceras: vercel.json incluye CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy y Permissions-Policy.

## 🌐 Despliegue (Vercel)
   Importa el repo en Vercel.

   Framework preset: Angular.

   Build command: npm run build.

   Output directory: dist/sistema-pos/browser.

   vercel.json ya define reescrituras SPA y cabeceras de seguridad.

## 🧪 Tests
   bash
   npx tsc -p tsconfig.spec.json --noEmit
   ng test

## 📋 Pendientes conocidos
   Actualización de Angular (18 → 19/20): Angular 18 ya no tiene soporte LTS y npm audit reporta vulnerabilidades altas en dependencias de Angular.

   npm audit: 70 vulnerabilidades (4 críticas en devDependencies). Parte se resuelve actualizando Angular y las dependencias de build.

   Dependencias sin uso: html2canvas, html5-qrcode, angularx-qrcode, qrcode — revisar si se pueden eliminar del package.json (no se usan en el POS).

   Módulo de devoluciones: la pantalla existe pero hay que verificar que use la RPC registrar_devolucion y valide acumulados.

   Multi-tenant completo: hoy el POS filtra por negocio_id/sucursal_id del usuario, pero no hay aislamiento estricto por negocio en todas las tablas. Evaluar         agregar negocio_id a productos, ventas, compras para soporte SaaS real.

## 📝 Licencia
   Proyecto privado. Uso interno.


## 🛠️ Aplicarlo

git add README.md
git commit -m "docs: actualiza README al proyecto Sistema POS"
git push origin main
