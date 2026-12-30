export function contieneHtml(valor: string | null | undefined): boolean {
  if (!valor) return false;
  return /[<>]/.test(valor);
}

export function limpiarHtml(valor: string): string {
  return valor.replace(/<[^>]*>/g, '').trim();
}
