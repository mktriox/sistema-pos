-- ============================================================
-- 0012: actualizar_producto permite ajustar stock con movimiento
-- ============================================================

DROP FUNCTION IF EXISTS public.actualizar_producto(
  uuid, text, text, numeric, numeric, numeric, text, numeric, uuid, text, boolean
);

CREATE OR REPLACE FUNCTION public.actualizar_producto(
  p_id UUID,
  p_codigo_barras TEXT,
  p_nombre TEXT,
  p_precio_compra NUMERIC,
  p_precio_venta NUMERIC,
  p_stock_minimo NUMERIC,
  p_unidad_medida TEXT,
  p_impuesto_porcentaje NUMERIC,
  p_departamento_id UUID,
  p_descripcion TEXT,
  p_activo BOOLEAN,
  p_stock_actual NUMERIC DEFAULT NULL
)
  RETURNS JSONB
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public
AS $$
DECLARE
  v_rol TEXT;
  v_stock_previo NUMERIC;
  v_stock_nuevo NUMERIC;
  v_diferencia NUMERIC;
BEGIN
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

  SELECT stock_actual INTO v_stock_previo FROM productos WHERE id = p_id;

  -- Si viene stock actual y difiere, lo usamos; si no, mantenemos el actual
  IF p_stock_actual IS NOT NULL THEN
    v_stock_nuevo := p_stock_actual;
  ELSE
    v_stock_nuevo := v_stock_previo;
  END IF;

  UPDATE productos
  SET codigo_barras = trim(p_codigo_barras),
      nombre = trim(p_nombre),
      precio_compra = COALESCE(p_precio_compra, precio_compra),
      precio_venta = p_precio_venta,
      stock_actual = v_stock_nuevo,
      stock_minimo = COALESCE(p_stock_minimo, stock_minimo),
      unidad_medida = COALESCE(p_unidad_medida, unidad_medida),
      impuesto_porcentaje = COALESCE(p_impuesto_porcentaje, impuesto_porcentaje),
      departamento_id = p_departamento_id,
      descripcion = p_descripcion,
      activo = COALESCE(p_activo, activo)
  WHERE id = p_id;

  -- Si el stock cambió, registrar movimiento de ajuste
  v_diferencia := COALESCE(v_stock_nuevo, 0) - COALESCE(v_stock_previo, 0);
  IF v_diferencia <> 0 THEN
    INSERT INTO movimientos_inventario (producto_id, cantidad, tipo, motivo, usuario_id)
    VALUES (p_id, v_diferencia, 'ajuste', 'Ajuste desde edición de producto', auth.uid()::text);
  END IF;

  RETURN jsonb_build_object('producto_id', p_id, 'stock_actual', v_stock_nuevo);
END;
$$;

REVOKE ALL ON FUNCTION public.actualizar_producto(uuid, text, text, numeric, numeric, numeric, text, numeric, uuid, text, boolean, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.actualizar_producto(uuid, text, text, numeric, numeric, numeric, text, numeric, uuid, text, boolean, numeric) TO authenticated;
