import { Link, useLocation, useNavigate } from "react-router-dom";
import { leerOrden, siguienteOrden } from "../../lib/orden.js";
import { cx } from "./cx.js";
import { IconoChevronAbajo, IconoChevronDerecha } from "./iconos.jsx";

// Anchos de la tabla (no de la pantalla: el menú lateral ocupa parte de ella)
// desde los que se muestra una columna. Las clases van completas para que
// Tailwind las encuentre.
const DESDE = {
  md: "hidden @xl:table-cell",
  lg: "hidden @3xl:table-cell",
  xl: "hidden @4xl:table-cell",
};

const HASTA = {
  md: "@xl:hidden",
  lg: "@3xl:hidden",
  xl: "@4xl:hidden",
};

// Dato secundario bajo el texto principal. Con "hasta" solo aparece mientras
// la columna que lo muestra (desde: el mismo ancho) está oculta.
export function DatoSecundario({ hasta, className = "", children }) {
  return (
    <span
      className={cx(
        "mt-0.5 block text-xs font-normal leading-relaxed text-slate-600",
        HASTA[hasta],
        className,
      )}
    >
      {children}
    </span>
  );
}

function Cabecera({ columna, orden, onOrdenar }) {
  const { id, titulo, valor, desde, className } = columna;
  const actual = leerOrden(orden);
  const activa = Boolean(valor) && actual.columna === id;

  return (
    <th
      scope="col"
      aria-sort={
        activa ? (actual.descendente ? "descending" : "ascending") : undefined
      }
      className={cx("p-0 font-semibold", DESDE[desde], className)}
    >
      {valor ? (
        <button
          type="button"
          onClick={() => onOrdenar(siguienteOrden(orden, id))}
          className={cx(
            "group/orden flex min-h-10 w-full cursor-pointer items-center gap-1 px-4 py-2 text-left uppercase tracking-wide transition-colors duration-150 hover:text-slate-900 focus-visible:-outline-offset-2",
            activa && "text-slate-900",
          )}
        >
          {titulo}
          <IconoChevronAbajo
            className={cx(
              "h-3.5 w-3.5 shrink-0 transition-[opacity,transform] duration-150",
              activa
                ? "text-inacap"
                : "opacity-0 group-hover/orden:opacity-60 group-focus-visible/orden:opacity-60",
              activa && !actual.descendente && "rotate-180",
            )}
          />
        </button>
      ) : (
        <span className="flex min-h-10 items-center px-4 py-2">{titulo}</span>
      )}
    </th>
  );
}

// Tabla de un listado.
// columnas: { id, titulo, celda(fila), valor(fila)?, principal?, desde?, className? }
// - valor: con qué se ordena; sin él la columna no es ordenable
// - principal: celda que identifica la fila (y lleva el enlace)
// - desde: ancho desde el que se muestra ("md", "lg" o "xl")
// enlaceFila(fila): página de detalle; toda la fila lleva a ella
// acciones(fila, state): botones de la fila, en lugar de la flecha. En angosto
// no caben: vuelve la flecha y las acciones se hacen en la página de detalle.
// "state" se pasa a los enlaces al detalle, para que sepa volver
// seleccion: agrega casillas a la izquierda. { ids (Set), onAlternar(fila),
// puede(fila), etiqueta(fila) }
//
// Bordes: el contorno y la cabecera (slate-200) pesan más que las líneas entre
// filas (slate-100). Es estructura, por eso lleva borde y no sombra.
export default function Tabla({
  titulo,
  columnas,
  filas,
  claveFila = (fila) => fila.id,
  orden = "",
  onOrdenar,
  enlaceFila,
  acciones,
  seleccion,
  claseFila,
}) {
  const navegar = useNavigate();
  const { pathname, search } = useLocation();
  // El detalle usa esto para volver con los mismos filtros y orden
  const state = { volver: pathname + search };

  const alPulsarFila = (fila) => (e) => {
    // Los controles de la fila (y el propio enlace) hacen lo suyo, y
    // seleccionar texto para copiarlo no debe cambiar de página
    if (e.target.closest("a, button, input, select, label, [data-acciones]")) return;
    if (window.getSelection()?.toString()) return;
    navegar(enlaceFila(fila), { state });
  };

  return (
    <div className="@container overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{titulo}</caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
          <tr>
            {seleccion && (
              <th scope="col" className="w-11 p-0">
                <span className="sr-only">Seleccionar</span>
              </th>
            )}
            {columnas.map((c) => (
              <Cabecera
                key={c.id}
                columna={c}
                orden={orden}
                onOrdenar={onOrdenar}
              />
            ))}
            {acciones && (
              <th
                scope="col"
                className="hidden px-4 py-2 text-right font-semibold @xl:table-cell"
              >
                Acciones
              </th>
            )}
            {enlaceFila && (
              <th
                scope="col"
                className={cx("w-10 p-0", acciones && "@xl:hidden")}
              >
                <span className="sr-only">Abrir</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((fila) => (
            <tr
              key={claveFila(fila)}
              onClick={enlaceFila ? alPulsarFila(fila) : undefined}
              className={cx(
                enlaceFila &&
                  "group cursor-pointer outline-inacap transition-colors duration-150 hover:bg-slate-50 has-[th_a:focus-visible]:outline-2 has-[th_a:focus-visible]:-outline-offset-2",
                claseFila?.(fila),
                seleccion?.ids.has(claveFila(fila)) &&
                  "bg-inacap-tenue/50 hover:bg-inacap-tenue",
              )}
            >
              {seleccion && (
                <td data-acciones className="w-11 cursor-default p-0">
                  {seleccion.puede(fila) && (
                    <label className="flex min-h-11 w-11 cursor-pointer items-center justify-end">
                      <input
                        type="checkbox"
                        className="h-4 w-4 cursor-pointer"
                        checked={seleccion.ids.has(claveFila(fila))}
                        onChange={() => seleccion.onAlternar(fila)}
                        aria-label={seleccion.etiqueta(fila)}
                      />
                    </label>
                  )}
                </td>
              )}
              {columnas.map((c) => {
                const clases = cx(
                  "px-4 py-3 wrap-anywhere",
                  DESDE[c.desde],
                  c.className,
                );
                if (!c.principal)
                  return (
                    <td key={c.id} className={cx("text-slate-700", clases)}>
                      {c.celda(fila)}
                    </td>
                  );
                return (
                  <th
                    key={c.id}
                    scope="row"
                    // En angosto toma el ancho que dejan libre las demás
                    className={cx(
                      "w-full font-semibold text-slate-900 transition-colors duration-150 @xl:w-auto",
                      enlaceFila && "group-hover:text-inacap-oscuro",
                      clases,
                    )}
                  >
                    {enlaceFila ? (
                      <Link
                        to={enlaceFila(fila)}
                        state={state}
                        // El anillo de foco se dibuja en la fila completa
                        className="block focus-visible:outline-none"
                      >
                        {c.celda(fila)}
                      </Link>
                    ) : (
                      c.celda(fila)
                    )}
                  </th>
                );
              })}
              {acciones && (
                <td
                  data-acciones
                  className="hidden cursor-default px-4 py-3 @xl:table-cell"
                >
                  <div className="flex justify-end gap-2 whitespace-nowrap">
                    {acciones(fila, state)}
                  </div>
                </td>
              )}
              {enlaceFila && (
                <td
                  className={cx(
                    "w-10 pr-4 text-slate-400",
                    acciones && "@xl:hidden",
                  )}
                  aria-hidden="true"
                >
                  <IconoChevronDerecha className="h-5 w-5 transition-colors duration-150 group-hover:text-inacap" />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
