import { Fragment, createElement, useState } from "react";
import { claveResultado } from "../lib/checklists.js";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";
import { cx } from "./ui/cx.js";
import { IconoCheck, IconoXCircle } from "./ui/iconos.jsx";

function IconoNoAplica({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8" />
    </svg>
  );
}

// Una columna por resultado posible
const RESULTADOS = [
  {
    clave: "ok",
    texto: "Correcto",
    Icono: IconoCheck,
    activo: "border-exito bg-exito-tenue text-exito-fuerte",
  },
  {
    clave: "falla",
    texto: "Con falla",
    Icono: IconoXCircle,
    activo: "border-error bg-error-tenue text-error",
  },
  {
    clave: "na",
    texto: "No aplica",
    Icono: IconoNoAplica,
    activo: "border-slate-400 bg-slate-100 text-slate-700",
  },
];

const COLUMNAS = RESULTADOS.length + 2; // ítem + resultados + observación

// Botón que marca el resultado; en solo lectura, solo el ícono del elegido
function Resultado({ item, resultado, editable, onMarcar }) {
  const { clave, texto, Icono, activo } = resultado;
  const seleccionado = claveResultado(item.ok) === clave;

  if (!editable)
    return (
      seleccionado && (
        <span
          className={cx(
            "inline-flex h-8 w-8 items-center justify-center rounded-control border align-middle",
            activo,
          )}
        >
          {createElement(Icono, { className: "h-4 w-4" })}
          <span className="sr-only">{texto}</span>
        </span>
      )
    );

  return (
    <button
      type="button"
      aria-pressed={seleccionado}
      aria-label={`${texto}: ${item.texto}`}
      title={texto}
      onClick={() => onMarcar(item.itemId, clave)}
      className={cx(
        "inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-control border align-middle transition-colors duration-150",
        seleccionado
          ? activo
          : "border-slate-200 bg-white text-slate-400 hover:border-slate-400 hover:text-slate-700",
      )}
    >
      {createElement(Icono, { className: "h-4 w-4" })}
    </button>
  );
}

// Observación opcional de un ítem, con el enlace para escribirla
function Observacion({ item, editable, onEditar }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 text-xs font-normal">
      {item.nota && <span className="text-slate-700">{item.nota}</span>}
      {editable && (
        <button
          type="button"
          onClick={onEditar}
          aria-label={`${item.nota ? "Editar" : "Agregar"} observación: ${item.texto}`}
          className="min-h-8 cursor-pointer font-semibold text-inacap-oscuro underline decoration-inacap/40 underline-offset-2 hover:decoration-inacap"
        >
          {item.nota ? (
            "Editar"
          ) : (
            <>
              Agregar
              {/* Bajo el ítem no hay cabecera que diga de qué se trata */}
              <span className="@2xl:hidden"> observación</span>
            </>
          )}
        </button>
      )}
    </span>
  );
}

// Checklist de un servicio de la ficha. Pulsar el resultado ya marcado lo
// desmarca. Usar con key={plantillaId}: al cambiar de checklist se descarta la
// observación a medio escribir.
export default function TablaChecklist({
  seccion,
  editable,
  onMarcar,
  onGuardarNota,
}) {
  // Observación que se está escribiendo: { itemId, texto }
  const [edicion, setEdicion] = useState(null);

  const guardar = () => {
    onGuardarNota(edicion.itemId, edicion.texto.trim());
    setEdicion(null);
  };

  if (seccion.items.length === 0)
    return <p className="text-slate-600">Este checklist no tiene ítems.</p>;

  return (
    <div className="@container overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Checklist: {seccion.nombre}</caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
          <tr>
            <th
              scope="col"
              className="px-3 py-2.5 font-semibold uppercase tracking-wide @xl:px-4"
            >
              Ítem
            </th>
            {RESULTADOS.map(({ clave, texto }) => (
              <th
                key={clave}
                scope="col"
                className="w-13 px-0.5 py-2.5 text-center @max-xl:nth-4:pr-2 text-[0.6875rem] leading-tight font-semibold @xl:w-24 @xl:text-xs @xl:leading-4 @xl:uppercase @xl:tracking-wide"
              >
                {texto}
              </th>
            ))}
            <th
              scope="col"
              className="hidden w-1/4 px-4 py-2.5 font-semibold uppercase tracking-wide @2xl:table-cell"
            >
              Observación
            </th>
          </tr>
        </thead>
        <tbody>
          {seccion.items.map((i) => {
            const editando = edicion?.itemId === i.itemId;
            const observacion = !editando && (
              <Observacion
                item={i}
                editable={editable}
                onEditar={() =>
                  setEdicion({ itemId: i.itemId, texto: i.nota ?? "" })
                }
              />
            );
            return (
              <Fragment key={i.itemId}>
                <tr className="border-slate-100 not-first:border-t">
                  <th
                    scope="row"
                    className="px-3 py-1.5 font-medium text-slate-800 wrap-anywhere @xl:px-4"
                  >
                    {i.texto}
                    {claveResultado(i.ok) === null && (
                      <span
                        className={
                          editable
                            ? "sr-only"
                            : "ml-2 text-xs font-normal text-slate-500"
                        }
                      >
                        Pendiente
                      </span>
                    )}
                    <span className="block @2xl:hidden">{observacion}</span>
                  </th>
                  {RESULTADOS.map((r) => (
                    <td key={r.clave} className="px-0.5 py-1 text-center @max-xl:nth-4:pr-2">
                      <Resultado
                        item={i}
                        resultado={r}
                        editable={editable}
                        onMarcar={onMarcar}
                      />
                    </td>
                  ))}
                  <td className="hidden px-4 py-1.5 wrap-anywhere @2xl:table-cell">
                    {!editable && !i.nota ? (
                      <span className="text-slate-500">—</span>
                    ) : (
                      observacion
                    )}
                  </td>
                </tr>
                {editando && (
                  <tr>
                    <td
                      colSpan={COLUMNAS}
                      className="space-y-2 px-3 pt-1 pb-3 @xl:px-4"
                    >
                      <Campo
                        as="textarea"
                        etiqueta="Observación (opcional)"
                        aria-label={`Observación: ${i.texto}`}
                        rows={2}
                        maxLength={300}
                        value={edicion.texto}
                        onChange={(e) =>
                          setEdicion({ ...edicion, texto: e.target.value })
                        }
                        placeholder="Ej. Se cambió el ventilador por uno nuevo."
                        autoComplete="off"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <Boton tamano="sm" onClick={guardar}>
                          Guardar
                        </Boton>
                        <Boton
                          variante="secundario"
                          tamano="sm"
                          onClick={() => setEdicion(null)}
                        >
                          Cancelar
                        </Boton>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
