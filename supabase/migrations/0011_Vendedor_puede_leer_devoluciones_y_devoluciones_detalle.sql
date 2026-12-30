-- ============================================================
-- 0011: Vendedor puede leer devoluciones y devoluciones_detalle
-- ============================================================

DROP POLICY IF EXISTS "Vendedor lee devoluciones" ON public.devoluciones;
CREATE POLICY "Vendedor lee devoluciones"
  ON public.devoluciones FOR SELECT
  TO authenticated
  USING (
    es_admin()
    OR (SELECT rol FROM usuarios WHERE id = current_uid()) IN ('admin', 'superadmin', 'vendedor')
  );

DROP POLICY IF EXISTS "Vendedor lee devoluciones_detalle" ON public.devoluciones_detalle;
CREATE POLICY "Vendedor lee devoluciones_detalle"
  ON public.devoluciones_detalle FOR SELECT
  TO authenticated
  USING (
    es_admin()
    OR (SELECT rol FROM usuarios WHERE id = current_uid()) IN ('admin', 'superadmin', 'vendedor')
  );
