-- ============================================================
-- 0001: RLS y políticas por rol
-- ============================================================
-- Nota: usamos current_uid() como envoltorio de auth.uid()
--       para evitar advertencias de IntelliJ al no tener
--       introspeccionado el schema auth.
-- ============================================================

-- Envoltorio de auth.uid()
CREATE OR REPLACE FUNCTION current_uid()
  RETURNS UUID
  LANGUAGE sql
  STABLE
AS $$
SELECT auth.uid();
$$;

-- ------------------------------------------------------------
-- Función auxiliar: es_admin() y es_superadmin()
-- SECURITY DEFINER evita la recursión al evaluar políticas sobre usuarios.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION es_admin()
  RETURNS BOOLEAN
  LANGUAGE sql
  SECURITY DEFINER
  STABLE
AS $$
SELECT EXISTS (
  SELECT 1 FROM usuarios
  WHERE id = current_uid() AND rol IN ('admin', 'superadmin')
);
$$;

CREATE OR REPLACE FUNCTION es_superadmin()
  RETURNS BOOLEAN
  LANGUAGE sql
  SECURITY DEFINER
  STABLE
AS $$
SELECT EXISTS (
  SELECT 1 FROM usuarios
  WHERE id = current_uid() AND rol = 'superadmin'
);
$$;

-- ------------------------------------------------------------
-- Tabla: usuarios
-- ------------------------------------------------------------
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Leer propio perfil" ON usuarios;
CREATE POLICY "Leer propio perfil"
  ON usuarios FOR SELECT
  TO authenticated
  USING (id = current_uid());

DROP POLICY IF EXISTS "Admin lee todos los perfiles" ON usuarios;
CREATE POLICY "Admin lee todos los perfiles"
  ON usuarios FOR SELECT
  TO authenticated
  USING (es_admin());

DROP POLICY IF EXISTS "Superadmin gestiona perfiles" ON usuarios;
CREATE POLICY "Superadmin gestiona perfiles"
  ON usuarios FOR ALL
  TO authenticated
  USING (es_superadmin())
  WITH CHECK (es_superadmin());

-- ------------------------------------------------------------
-- Tabla: productos
-- ------------------------------------------------------------
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin gestiona productos" ON productos;
CREATE POLICY "Admin gestiona productos"
  ON productos FOR ALL
  TO authenticated
  USING (es_admin())
  WITH CHECK (es_admin());

DROP POLICY IF EXISTS "Usuario autenticado lee productos" ON productos;
CREATE POLICY "Usuario autenticado lee productos"
  ON productos FOR SELECT
  TO authenticated
  USING (true);

-- ------------------------------------------------------------
-- Tabla: ventas
-- ------------------------------------------------------------
ALTER TABLE ventas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario crea ventas" ON ventas;
CREATE POLICY "Usuario crea ventas"
  ON ventas FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin lee ventas" ON ventas;
CREATE POLICY "Admin lee ventas"
  ON ventas FOR SELECT
  TO authenticated
  USING (es_admin() OR usuario_id = current_uid()::text);

-- ------------------------------------------------------------
-- Tabla: ventas_detalle
-- ------------------------------------------------------------
ALTER TABLE ventas_detalle ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario crea ventas_detalle" ON ventas_detalle;
CREATE POLICY "Usuario crea ventas_detalle"
  ON ventas_detalle FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin lee ventas_detalle" ON ventas_detalle;
CREATE POLICY "Admin lee ventas_detalle"
  ON ventas_detalle FOR SELECT
  TO authenticated
  USING (es_admin());

-- ------------------------------------------------------------
-- Tabla: movimientos_inventario
-- ------------------------------------------------------------
ALTER TABLE movimientos_inventario ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin gestiona movimientos" ON movimientos_inventario;
CREATE POLICY "Admin gestiona movimientos"
  ON movimientos_inventario FOR ALL
  TO authenticated
  USING (es_admin())
  WITH CHECK (es_admin());

-- ------------------------------------------------------------
-- Tabla: cortes_caja
-- ------------------------------------------------------------
ALTER TABLE cortes_caja ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario abre su propia caja" ON cortes_caja;
CREATE POLICY "Usuario abre su propia caja"
  ON cortes_caja FOR INSERT
  TO authenticated
  WITH CHECK (usuario_id = current_uid()::text);

DROP POLICY IF EXISTS "Usuario lee sus propios cortes" ON cortes_caja;
CREATE POLICY "Usuario lee sus propios cortes"
  ON cortes_caja FOR SELECT
  TO authenticated
  USING (usuario_id = current_uid()::text OR es_admin());

DROP POLICY IF EXISTS "Usuario cierra su propia caja" ON cortes_caja;
CREATE POLICY "Usuario cierra su propia caja"
  ON cortes_caja FOR UPDATE
  TO authenticated
  USING (usuario_id = current_uid()::text)
  WITH CHECK (usuario_id = current_uid()::text);

-- ------------------------------------------------------------
-- Tabla: departamentos
-- ------------------------------------------------------------
ALTER TABLE departamentos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin gestiona departamentos" ON departamentos;
CREATE POLICY "Admin gestiona departamentos"
  ON departamentos FOR ALL
  TO authenticated
  USING (es_admin())
  WITH CHECK (es_admin());

DROP POLICY IF EXISTS "Usuario lee departamentos" ON departamentos;
CREATE POLICY "Usuario lee departamentos"
  ON departamentos FOR SELECT
  TO authenticated
  USING (true);

-- ------------------------------------------------------------
-- Tabla: sucursales
-- ------------------------------------------------------------
ALTER TABLE sucursales ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Superadmin gestiona sucursales" ON sucursales;
CREATE POLICY "Superadmin gestiona sucursales"
  ON sucursales FOR ALL
  TO authenticated
  USING (es_superadmin())
  WITH CHECK (es_superadmin());

DROP POLICY IF EXISTS "Usuario lee sucursales" ON sucursales;
CREATE POLICY "Usuario lee sucursales"
  ON sucursales FOR SELECT
  TO authenticated
  USING (true);

-- ------------------------------------------------------------
-- Tabla: negocios
-- ------------------------------------------------------------
ALTER TABLE negocios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Superadmin gestiona negocios" ON negocios;
CREATE POLICY "Superadmin gestiona negocios"
  ON negocios FOR ALL
  TO authenticated
  USING (es_superadmin())
  WITH CHECK (es_superadmin());

DROP POLICY IF EXISTS "Usuario lee negocios" ON negocios;
CREATE POLICY "Usuario lee negocios"
  ON negocios FOR SELECT
  TO authenticated
  USING (true);

-- ------------------------------------------------------------
-- Tabla: configuracion_pos
-- ------------------------------------------------------------
ALTER TABLE configuracion_pos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin gestiona configuracion" ON configuracion_pos;
CREATE POLICY "Admin gestiona configuracion"
  ON configuracion_pos FOR ALL
  TO authenticated
  USING (es_admin())
  WITH CHECK (es_admin());

DROP POLICY IF EXISTS "Usuario lee configuracion" ON configuracion_pos;
CREATE POLICY "Usuario lee configuracion"
  ON configuracion_pos FOR SELECT
  TO authenticated
  USING (true);

-- ------------------------------------------------------------
-- Tabla: compras
-- ------------------------------------------------------------
ALTER TABLE compras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin gestiona compras" ON compras;
CREATE POLICY "Admin gestiona compras"
  ON compras FOR ALL
  TO authenticated
  USING (es_admin())
  WITH CHECK (es_admin());

-- ------------------------------------------------------------
-- Tabla: devoluciones
-- ------------------------------------------------------------
ALTER TABLE devoluciones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario crea devoluciones" ON devoluciones;
CREATE POLICY "Usuario crea devoluciones"
  ON devoluciones FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin lee devoluciones" ON devoluciones;
CREATE POLICY "Admin lee devoluciones"
  ON devoluciones FOR SELECT
  TO authenticated
  USING (es_admin());

-- ------------------------------------------------------------
-- Tabla: devoluciones_detalle
-- ------------------------------------------------------------
ALTER TABLE devoluciones_detalle ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario crea devoluciones_detalle" ON devoluciones_detalle;
CREATE POLICY "Usuario crea devoluciones_detalle"
  ON devoluciones_detalle FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin lee devoluciones_detalle" ON devoluciones_detalle;
CREATE POLICY "Admin lee devoluciones_detalle"
  ON devoluciones_detalle FOR SELECT
  TO authenticated
  USING (es_admin());
