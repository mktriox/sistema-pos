-- ============================================================
-- 0008: Vendedor puede editar productos (RPC actualizar_producto)
-- ============================================================

CREATE OR REPLACE FUNCTION actualizar_producto(
  p_id UUID,
  p_codigo_barras TEXT,
  p_nombre TEXT,
  p_precio_compra NUMERIC,
  p_precio_venta NUMERIC,
  p_stock_minimo NUMERIC,
  p_unidad_medida TEXT,
  p_impuesto_porcentaje NUMERIC,
  p_departamento_id UUID DEFAULT NULL,
  p_descripcion TEXT DEFAULT NULL,
  p_activo BOOLEAN DEFAULT true
)
  RETURNS JSONB
  LANGUAGE plpgsql
  SECURITY DEFINER
AS $$
DECLARE
  v_rol TEXT;
BEGIN
  -- Validar que el usuario tenga rol permitido
  SELECT rol INTO v_rol FROM usuarios WHERE id = current_uid();
  IF v_rol IS NULL OR v_rol NOT IN ('admin', 'superadmin', 'vendedor') THEN
    RAISE EXCEPTION 'No autorizado para editar productos';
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
  IF NOT EXISTS (SELECT 1 FROM productos WHERE id = p_id) THEN
    RAISE EXCEPTION 'Producto % no existe', p_id;
  END IF;
  IF EXISTS (
    SELECT 1 FROM productos
    WHERE codigo_barras = trim(p_codigo_barras)
      AND id <> p_id
  ) THEN
    RAISE EXCEPTION 'Ya existe otro producto con ese código de barras';
  END IF;

  UPDATE productos
  SET codigo_barras = trim(p_codigo_barras),
      nombre = trim(p_nombre),
      precio_compra = COALESCE(p_precio_compra, precio_compra),
      precio_venta = p_precio_venta,
      stock_minimo = COALESCE(p_stock_minimo, stock_minimo),
      unidad_medida = COALESCE(p_unidad_medida, unidad_medida),
      impuesto_porcentaje = COALESCE(p_impuesto_porcentaje, impuesto_porcentaje),
      departamento_id = p_departamento_id,
      descripcion = COALESCE(p_descripcion, descripcion),
      activo = COALESCE(p_activo, activo)
  WHERE id = p_id;

  RETURN jsonb_build_object('producto_id', p_id);
END;
$$;

REVOKE ALL ON FUNCTION actualizar_producto FROM PUBLIC;
GRANT EXECUTE ON FUNCTION actualizar_producto TO authenticated;
