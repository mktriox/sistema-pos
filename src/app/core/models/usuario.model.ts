export type Rol = 'superadmin' | 'admin' | 'vendedor';

export interface Usuario {
  id: string;
  nombre: string;
  usuario: string;
  password?: string;
  rol: Rol;
  negocio_id?: string;
  sucursal_id?: string;
}
