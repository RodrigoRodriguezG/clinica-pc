import { Children } from "react";
import { cx } from "./cx.js";
import Boton from "./Boton.jsx";

// Filtros de una lista, al estilo "Buscar actas": campos en una fila,
// chips debajo y "Limpiar filtros" a la derecha. Sin tarjeta propia.
export default function BarraFiltros({
  hayFiltros = false,
  onLimpiar,
  chips,
  // Sobre una tabla: el primer campo (buscador) toma el ancho libre y los
  // demás quedan al lado con ancho fijo
  compacta = false,
  className = "",
  children,
}) {
  // Muchos campos: si no caben en una fila, el buscador usa una completa y los
  // demás comparten la siguiente (según el ancho de la barra, no de la pantalla)
  const muchos = Children.count(children) > 3;

  const limpiar = onLimpiar && hayFiltros && (
    <Boton variante="enlace" onClick={onLimpiar} className="ml-auto shrink-0">
      Limpiar filtros
    </Boton>
  );

  return (
    <div role="search" className={cx("@container space-y-3", className)}>
      {children && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div
            className={cx(
              "min-w-0 flex-1 gap-3",
              compacta && muchos
                ? "flex flex-col sm:flex-row sm:flex-wrap sm:gap-2 sm:*:min-w-0 sm:*:flex-1 sm:*:first:basis-full @4xl:*:first:basis-48"
                : compacta
                  ? "flex flex-col sm:flex-row sm:items-end sm:gap-2 sm:*:w-52 sm:*:shrink-0 sm:*:first:w-auto sm:*:first:min-w-0 sm:*:first:flex-1"
                  : "grid sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]",
            )}
          >
            {children}
          </div>
          {!chips && limpiar}
        </div>
      )}
      {chips && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {chips}
          {limpiar}
        </div>
      )}
    </div>
  );
}
