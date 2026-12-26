// @vitest-environment node
import { describe, expect, it } from "vitest";

import { formatearCentimos } from "./formato.ts";

describe("formatearCentimos", () => {
  it("formatea importes en céntimos a euros con coma decimal", () => {
    expect(formatearCentimos(1250)).toBe("12,50 €");
    expect(formatearCentimos(999)).toBe("9,99 €");
  });

  it("formatea correctamente cero y céntimos sueltos", () => {
    expect(formatearCentimos(0)).toBe("0,00 €");
    expect(formatearCentimos(5)).toBe("0,05 €");
  });

  it("mantiene el signo negativo si se recibe un importe negativo", () => {
    expect(formatearCentimos(-350)).toBe("-3,50 €");
  });
});
