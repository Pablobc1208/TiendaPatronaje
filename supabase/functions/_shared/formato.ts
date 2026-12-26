/**
 * Formatea un importe en céntimos como euros con coma decimal (p. ej. 1250 → "12,50 €").
 * Módulo puro compartido compatible con Deno (Edge Functions) y Vitest.
 */
export function formatearCentimos(centimos: number): string {
  const euros = (centimos / 100).toFixed(2).replace(".", ",");
  return `${euros} €`;
}
