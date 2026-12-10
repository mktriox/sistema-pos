export type Rol = 'superadmin' | 'admin' | 'vendedor';

export interface Usuario {
  id: string;
  nombre: string;
  usuario: string;
  password?: string; // En un sistema real NUNCA se guarda en texto plano
  rol: Rol;
}
