-- ============================================================
-- 0005: Proveedores, enlace con compras y RPC registrar_compra
-- ============================================================
-- Sigue el patrón de 0001/0002/0003:
--   - Tabla proveedores con RLS (lectura authenticated, gestión admin)
--   - compras.proveedor_id FK a proveedores
--   - RPC transaccional registrar_compra con SECURITY DEFINER
-- ============================================================

-- ------------------------------------------------------------
-- 1. Tabla: proveedores
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.proveedores (
                                                id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                                                nombre text NOT NULL UNIQUE,
                                                contacto text,
                                                telefono text,
                                                email text,
                                                direccion text,
                                                activo boolean NOT NULL DEFAULT true,
                                                creado_en timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.proveedores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin gestiona proveedores" ON public.proveedores;
CREATE POLICY "Admin gestiona proveedores"
  ON public.proveedores FOR ALL
  TO authenticated
  USING (es_admin())
  WITH CHECK (es_admin());

DROP POLICY IF EXISTS "Usuario autenticado lee proveedores" ON public.proveedores;
CREATE POLICY "Usuario autenticado lee proveedores"
  ON public.proveedores FOR SELECT
  TO authenticated
  USING (true);

-- ------------------------------------------------------------
-- 2. Enlace compras -> proveedores
-- ------------------------------------------------------------
ALTER TABLE public.compras
  ADD COLUMN IF NOT EXISTS proveedor_id uuid
    REFERENCES public.proveedores(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_compras_proveedor_id
  ON public.compras(proveedor_id);

-- Backfill: crear proveedores desde compras existentes
INSERT INTO public.proveedores (nombre)
SELECT DISTINCT trim(c.proveedor_nombre)
FROM public.compras c
WHERE c.proveedor_nombre IS NOT NULL
  AND trim(c.proveedor_nombre) <> ''
  AND NOT EXISTS (
  SELECT 1 FROM public.proveedores p
  WHERE lower(p.nombre) = lower(trim(c.proveedor_nombre))
);

UPDATE public.compras c
SET proveedor_id = p.id
FROM public.proveedores p
WHERE c.proveedor_id IS NULL
  AND lower(p.nombre) = lower(trim(c.proveedor_nombre));

-- ------------------------------------------------------------
-- 3. RPC: registrar_compra (transaccional)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION registrar_compra(
  p_proveedor_nombre TEXT,
  p_items JSONB
)
  RETURNS JSONB
  LANGUAGE plpgsql
  SECURITY DEFINER
AS $$
DECLARE
  v_proveedor_id UUID;
  v_proveedor_nombre TEXT;
  v_compra_id UUID;
  v_item JSONB;
  v_producto_id UUID;
  v_cantidad NUMERIC;
  v_costo_total NUMERIC;
  v_costo_unitario NUMERIC;
  v_stock_actual NUMERIC;
  v_total NUMERIC := 0;
  v_detalles INT := 0;
BEGIN
  -- 1. Validar proveedor (nombre obligatorio)
  v_proveedor_nombre := trim(COALESCE(p_proveedor_nombre, ''));
  IF v_proveedor_nombre = '' THEN
    RAISE EXCEPTION 'El nombre del proveedor es obligatorio';
  END IF;

  -- 2. Buscar o crear proveedor
  SELECT id, nombre INTO v_proveedor_id, v_proveedor_nombre
  FROM proveedores
  WHERE lower(nombre) = lower(v_proveedor_nombre)
  LIMIT 1;

  IF v_proveedor_id IS NULL THEN
    INSERT INTO proveedores (nombre, activo)
    VALUES (v_proveedor_nombre, true)
    RETURNING id, nombre INTO v_proveedor_id, v_proveedor_nombre;
  END IF;

  -- 3. Calcular total y validar items antes de insertar
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'La compra debe tener al menos un producto';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_producto_id := (v_item->>'producto_id')::UUID;
      v_cantidad    := (v_item->>'cantidad')::NUMERIC;
      v_costo_total := (v_item->>'costo_total')::NUMERIC;

      IF v_producto_id IS NULL THEN
        RAISE EXCEPTION 'Item sin producto_id';
      END IF;
      IF v_cantidad IS NULL OR v_cantidad <= 0 THEN
        RAISE EXCEPTION 'Cantidad inválida para producto %', v_producto_id;
      END IF;
      IF v_costo_total IS NULL OR v_costo_total < 0 THEN
        RAISE EXCEPTION 'Costo inválido para producto %', v_producto_id;
      END IF;

      -- Verificar que el producto existe (bloqueo para consistencia)
      PERFORM 1 FROM productos WHERE id = v_producto_id FOR UPDATE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Producto % no existe', v_producto_id;
      END IF;

      v_total := v_total + v_costo_total;
    END LOOP;

  -- 4. Insertar cabecera de compra
  INSERT INTO compras (proveedor_id, proveedor_nombre, total_compra, usuario_id)
  VALUES (v_proveedor_id, v_proveedor_nombre, v_total, auth.uid()::text)
  RETURNING id INTO v_compra_id;

  -- 5. Actualizar stock, precio_compra y movimientos
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
      v_producto_id := (v_item->>'producto_id')::UUID;
      v_cantidad    := (v_item->>'cantidad')::NUMERIC;
      v_costo_total := (v_item->>'costo_total')::NUMERIC;
      v_costo_unitario := v_costo_total / v_cantidad;

      SELECT stock_actual INTO v_stock_actual
      FROM productos WHERE id = v_producto_id;

      UPDATE productos
      SET stock_actual = COALESCE(v_stock_actual, 0) + v_cantidad,
          precio_compra = v_costo_unitario
      WHERE id = v_producto_id;

      INSERT INTO movimientos_inventario
      (producto_id, cantidad, tipo, motivo, usuario_id, compra_id)
      VALUES
        (v_producto_id, v_cantidad, 'entrada',
         'Compra a proveedor: ' || v_proveedor_nombre,
         auth.uid()::text, v_compra_id);

      v_detalles := v_detalles + 1;
    END LOOP;

  RETURN jsonb_build_object(
    'compra_id', v_compra_id,
    'proveedor_id', v_proveedor_id,
    'proveedor_nombre', v_proveedor_nombre,
    'total', v_total,
    'detalles', v_detalles
         );
END;
$$;

REVOKE ALL ON FUNCTION registrar_compra FROM PUBLIC;
GRANT EXECUTE ON FUNCTION registrar_compra TO authenticated;

DROP POLICY IF EXISTS "Usuario autenticado lee movimientos" ON public.movimientos_inventario;
CREATE POLICY "Usuario autenticado lee movimientos"
  ON public.movimientos_inventario FOR SELECT
  TO authenticated
  USING (true);
