-- ============================================================
-- 0003: RPC registrar_devolucion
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
  v_cantidad_devuelta NUMERIC;
  v_cantidad_vendida NUMERIC;
  v_cantidad_ya_devuelta NUMERIC;
  v_total_items NUMERIC := 0;
  v_devolucion_id UUID;
BEGIN
  INSERT INTO devoluciones (venta_id, usuario_id, motivo)
  VALUES (p_venta_id, auth.uid()::text, p_motivo)
  RETURNING id INTO v_devolucion_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_producto_id := (v_item->>'producto_id')::UUID;
      v_cantidad_devuelta := (v_item->>'cantidad')::NUMERIC;

      SELECT cantidad INTO v_cantidad_vendida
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

      INSERT INTO devoluciones_detalle (devolucion_id, producto_id, cantidad)
      VALUES (v_devolucion_id, v_producto_id, v_cantidad_devuelta);

      UPDATE productos SET stock_actual = stock_actual + v_cantidad_devuelta
      WHERE id = v_producto_id;

      INSERT INTO movimientos_inventario (producto_id, cantidad, tipo, motivo, usuario_id)
      VALUES (v_producto_id, v_cantidad_devuelta, 'entrada',
              'Devolución venta ' || p_venta_id, auth.uid()::text);

      v_total_items := v_total_items + v_cantidad_devuelta;
    END LOOP;

  RETURN jsonb_build_object(
    'devolucion_id', v_devolucion_id,
    'total_items', v_total_items
         );
END;
$$;

REVOKE ALL ON FUNCTION registrar_devolucion FROM PUBLIC;
GRANT EXECUTE ON FUNCTION registrar_devolucion TO authenticated;
