-- ============================================================
-- 0007: Permitir al vendedor crear productos y proveedores
-- ============================================================

-- RPC para crear producto (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION registrar_producto(
  p_codigo_barras TEXT,
  p_nombre TEXT,
  p_precio_compra NUMERIC,
  p_precio_venta NUMERIC,
  p_stock_minimo NUMERIC DEFAULT 0,
  p_unidad_medida TEXT DEFAULT 'PZA',
  p_impuesto_porcentaje NUMERIC DEFAULT 19,
  p_departamento_id UUID DEFAULT NULL
)
  RETURNS JSONB
  LANGUAGE plpgsql
  SECURITY DEFINER
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF p_codigo_barras IS NULL OR trim(p_codigo_barras) = '' THEN
    RAISE EXCEPTION 'El código de barras es obligatorio';
  END IF;
  IF p_nombre IS NULL OR trim(p_nombre) = '' THEN
    RAISE EXCEPTION 'El nombre es obligatorio';
  END IF;
  IF p_nombre ~ '[<>]' THEN
    RAISE EXCEPTION 'El nombre no puede contener < o >';
  END IF;
  IF p_precio_venta IS NULL OR p_precio_venta <= 0 THEN
    RAISE EXCEPTION 'El precio de venta debe ser mayor a 0';
  END IF;
  IF EXISTS (SELECT 1 FROM productos WHERE codigo_barras = trim(p_codigo_barras)) THEN
    RAISE EXCEPTION 'Ya existe un producto con ese código de barras';
  END IF;

  INSERT INTO productos (
    codigo_barras, nombre, precio_compra, precio_venta,
    stock_actual, stock_minimo, unidad_medida, impuesto_porcentaje,
    es_granel, activo, departamento_id
  )
  VALUES (
           trim(p_codigo_barras), trim(p_nombre), COALESCE(p_precio_compra, 0), p_precio_venta,
           0, COALESCE(p_stock_minimo, 0), COALESCE(p_unidad_medida, 'PZA'),
           COALESCE(p_impuesto_porcentaje, 19), false, true, p_departamento_id
         )
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('producto_id', v_id);
END;
$$;

REVOKE ALL ON FUNCTION registrar_producto FROM PUBLIC;
GRANT EXECUTE ON FUNCTION registrar_producto TO authenticated;

-- Proveedores: permitir INSERT a vendedor
DROP POLICY IF EXISTS "Vendedor crea proveedores" ON public.proveedores;
CREATE POLICY "Vendedor crea proveedores"
  ON public.proveedores FOR INSERT
  TO authenticated
  WITH CHECK (
  es_admin()
    OR (SELECT rol FROM usuarios WHERE id = current_uid()) = 'vendedor'
  );
