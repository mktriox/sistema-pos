-- ============================================================
-- 0002: RPC registrar_venta (transaccional, precios en servidor)
-- ============================================================
CREATE OR REPLACE FUNCTION registrar_venta(
  p_metodo_pago TEXT,
  p_sucursal_id UUID,
  p_cliente_fidelizacion TEXT,
  p_items JSONB
)
  RETURNS JSONB
  LANGUAGE plpgsql
  SECURITY DEFINER
AS $$
DECLARE
  v_folio TEXT;
  v_venta_id UUID;
  v_item JSONB;
  v_producto_id UUID;
  v_cantidad NUMERIC;
  v_precio NUMERIC;
  v_subtotal NUMERIC;
  v_stock_actual NUMERIC;
  v_nuevo_stock NUMERIC;
  v_total NUMERIC := 0;
  v_detalles_insertados INT := 0;
  v_granel_count INT := 0;
BEGIN
  -- 1. Generar folio único en servidor
  v_folio := 'V-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' ||
             LPAD((EXTRACT(EPOCH FROM NOW())::BIGINT % 1000000)::TEXT, 6, '0');

  -- 2. Calcular totales y validar stock ANTES de insertar
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_producto_id := (v_item->>'producto_id')::UUID;
      v_cantidad    := (v_item->>'cantidad')::NUMERIC;

      -- Granel: sin producto real, solo suma al total
      IF v_producto_id IS NULL OR (v_item->>'es_granel')::BOOLEAN = TRUE THEN
        v_granel_count := v_granel_count + 1;
        v_total := v_total + COALESCE((v_item->>'subtotal')::NUMERIC, 0);
        CONTINUE;
      END IF;

      -- Buscar precio y stock reales en la tabla
      SELECT precio_venta, stock_actual
      INTO v_precio, v_stock_actual
      FROM productos
      WHERE id = v_producto_id
        FOR UPDATE;

      IF v_precio IS NULL THEN
        RAISE EXCEPTION 'Producto % no existe', v_producto_id;
      END IF;

      IF v_stock_actual < v_cantidad THEN
        RAISE EXCEPTION 'Stock insuficiente para producto % (stock: %, solicitado: %)',
          v_producto_id, v_stock_actual, v_cantidad;
      END IF;

      v_subtotal := v_precio * v_cantidad;
      v_total := v_total + v_subtotal;
    END LOOP;

  -- 3. Insertar cabecera de venta
  INSERT INTO ventas (folio, subtotal, iva, total, metodo_pago, usuario_id, sucursal_id)
  VALUES (
           v_folio,
           ROUND(v_total / 1.19, 2),
           ROUND(v_total - (v_total / 1.19), 2),
           v_total,
           p_metodo_pago,
           auth.uid()::text,
           p_sucursal_id
         )
  RETURNING id INTO v_venta_id;

  -- 4. Insertar detalle y descontar stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_producto_id := (v_item->>'producto_id')::UUID;
      v_cantidad    := (v_item->>'cantidad')::NUMERIC;

      IF v_producto_id IS NULL OR (v_item->>'es_granel')::BOOLEAN = TRUE THEN
        CONTINUE;
      END IF;

      SELECT precio_venta INTO v_precio FROM productos WHERE id = v_producto_id;
      v_subtotal := v_precio * v_cantidad;

      INSERT INTO ventas_detalle (venta_id, producto_id, cantidad, precio_unitario, subtotal)
      VALUES (v_venta_id, v_producto_id, v_cantidad, v_precio, v_subtotal);

      UPDATE productos SET stock_actual = stock_actual - v_cantidad
      WHERE id = v_producto_id;

      INSERT INTO movimientos_inventario (producto_id, cantidad, tipo, motivo, usuario_id)
      VALUES (v_producto_id, v_cantidad, 'salida', 'Venta en caja', auth.uid()::text);

      v_detalles_insertados := v_detalles_insertados + 1;
    END LOOP;

  RETURN jsonb_build_object(
    'venta_id', v_venta_id,
    'folio', v_folio,
    'total', v_total,
    'detalles', v_detalles_insertados,
    'granel', v_granel_count
         );
END;
$$;

REVOKE ALL ON FUNCTION registrar_venta FROM PUBLIC;
GRANT EXECUTE ON FUNCTION registrar_venta TO authenticated;
