-- ============================================================
-- 0010: registrar_devolucion con cantidad y monto siempre numéricos
-- ============================================================

CREATE OR REPLACE FUNCTION registrar_devolucion(
  p_venta_id UUID,
  p_items JSONB,
  p_motivo TEXT DEFAULT 'Devolución en caja'
)
  RETURNS JSONB
  LANGUAGE plpgsql
  SECURITY DEFINER
AS $$
DECLARE
  v_item JSONB;
  v_producto_id UUID;
  v_primer_producto_id UUID := NULL;
  v_cantidad_devuelta NUMERIC;
  v_cantidad_vendida NUMERIC;
  v_cantidad_ya_devuelta NUMERIC;
  v_precio_unitario NUMERIC;
  v_total_items NUMERIC := 0;
  v_total_monto NUMERIC := 0;
  v_devolucion_id UUID;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'La devolución debe tener al menos un producto';
  END IF;

  -- 1. Validar items y calcular totales
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_producto_id := (v_item->>'producto_id')::UUID;
      v_cantidad_devuelta := (v_item->>'cantidad')::NUMERIC;

      IF v_producto_id IS NULL OR v_cantidad_devuelta IS NULL OR v_cantidad_devuelta <= 0 THEN
        RAISE EXCEPTION 'Item inválido: producto % cantidad %', v_producto_id, v_cantidad_devuelta;
      END IF;

      SELECT cantidad, precio_unitario INTO v_cantidad_vendida, v_precio_unitario
      FROM ventas_detalle
      WHERE venta_id = p_venta_id AND producto_id = v_producto_id
      LIMIT 1;

      IF v_cantidad_vendida IS NULL THEN
        RAISE EXCEPTION 'Producto % no pertenece a la venta %', v_producto_id, p_venta_id;
      END IF;

      SELECT COALESCE(SUM(dd.cantidad), 0) INTO v_cantidad_ya_devuelta
      FROM devoluciones_detalle dd
             JOIN devoluciones d ON d.id = dd.devolucion_id
      WHERE d.venta_id = p_venta_id AND dd.producto_id = v_producto_id;

      IF v_cantidad_ya_devuelta + v_cantidad_devuelta > v_cantidad_vendida THEN
        RAISE EXCEPTION 'No se puede devolver más de lo vendido para producto %', v_producto_id;
      END IF;

      IF v_primer_producto_id IS NULL THEN
        v_primer_producto_id := v_producto_id;
      END IF;

      v_total_items := v_total_items + v_cantidad_devuelta;
      v_total_monto := v_total_monto + (v_cantidad_devuelta * COALESCE(v_precio_unitario, 0));
    END LOOP;

  -- 2. Cabecera con cantidad y monto siempre numéricos
  INSERT INTO devoluciones (venta_id, producto_id, cantidad, monto_devuelto, motivo, usuario_id)
  VALUES (p_venta_id, v_primer_producto_id, v_total_items, v_total_monto, p_motivo, auth.uid()::text)
  RETURNING id INTO v_devolucion_id;

  -- 3. Detalle, stock y movimientos
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_producto_id := (v_item->>'producto_id')::UUID;
      v_cantidad_devuelta := (v_item->>'cantidad')::NUMERIC;

      INSERT INTO devoluciones_detalle (devolucion_id, producto_id, cantidad)
      VALUES (v_devolucion_id, v_producto_id, v_cantidad_devuelta);

      UPDATE productos
      SET stock_actual = stock_actual + v_cantidad_devuelta
      WHERE id = v_producto_id;

      INSERT INTO movimientos_inventario (producto_id, cantidad, tipo, motivo, usuario_id)
      VALUES (v_producto_id, v_cantidad_devuelta, 'entrada',
              'Devolución venta ' || p_venta_id, auth.uid()::text);
    END LOOP;

  -- 4. Actualizar monto_devuelto en ventas
  UPDATE ventas
  SET monto_devuelto = COALESCE(monto_devuelto, 0) + v_total_monto
  WHERE id = p_venta_id;

  RETURN jsonb_build_object(
    'devolucion_id', v_devolucion_id,
    'total_items', v_total_items,
    'monto_devuelto', v_total_monto
         );

END;
$$;

REVOKE ALL ON FUNCTION registrar_devolucion FROM PUBLIC;
GRANT EXECUTE ON FUNCTION registrar_devolucion TO authenticated;
