// Orden de una tabla en un solo texto, para poder guardarlo en la URL:
// "" = orden original, "nombre" = ascendente, "-nombre" = descendente

export const leerOrden = (orden) => ({
  columna: orden.replace(/^-/, ""),
  descendente: orden.startsWith("-"),
});

// Cada clic en una columna avanza: ascendente -> descendente -> original
export function siguienteOrden(orden, columna) {
  const actual = leerOrden(orden);
  if (actual.columna !== columna) return columna;
  return actual.descendente ? "" : `-${columna}`;
}

const estaVacio = (v) => v === null || v === undefined || v === "";

const comparar = (a, b) =>
  typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b), "es", { numeric: true });

// Devuelve una copia ordenada. Los valores vacíos siempre quedan al final
export function ordenarFilas(filas, columnas, orden) {
  const { columna, descendente } = leerOrden(orden);
  const valor = columnas.find((c) => c.id === columna)?.valor;
  if (!valor) return filas;
  return [...filas].sort((x, y) => {
    const a = valor(x);
    const b = valor(y);
    if (estaVacio(a) || estaVacio(b)) return estaVacio(a) - estaVacio(b);
    return descendente ? comparar(b, a) : comparar(a, b);
  });
}
