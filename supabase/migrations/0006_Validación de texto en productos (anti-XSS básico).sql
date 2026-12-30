-- ============================================================
-- 0006: Validación de texto en productos (anti-XSS básico)
-- ============================================================

CREATE OR REPLACE FUNCTION validar_texto_producto()
  RETURNS TRIGGER
  LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.nombre IS NULL OR trim(NEW.nombre) = '' THEN
    RAISE EXCEPTION 'El nombre del producto es obligatorio';
  END IF;

  IF NEW.nombre ~ '[<>]' THEN
    RAISE EXCEPTION 'El nombre del producto no puede contener < o >';
  END IF;

  IF NEW.descripcion IS NOT NULL AND NEW.descripcion ~ '[<>]' THEN
    RAISE EXCEPTION 'La descripción no puede contener < o >';
  END IF;

  IF NEW.codigo_barras IS NOT NULL AND NEW.codigo_barras ~ '[<>]' THEN
    RAISE EXCEPTION 'El código de barras no puede contener < o >';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validar_texto_producto ON public.productos;
CREATE TRIGGER trg_validar_texto_producto
  BEFORE INSERT OR UPDATE ON public.productos
  FOR EACH ROW
  EXECUTE FUNCTION validar_texto_producto();
