import { Fragment, useState } from "react";
import { claveResultado } from "../lib/checklists.js";
import BotonResultado from "./BotonResultado.jsx";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";

// Una columna por resultado posible
const RESULTADOS = [
  { clave: "ok", texto: "Correcto", tono: "exito" },
  { clave: "falla", texto: "Con falla", tono: "error" },
  { clave: "na", texto: "No aplica", tono: "neutral" },
];

const COLUMNAS = RESULTADOS.length + 2; // ítem + resultados + observación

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
                      <BotonResultado
                        texto={r.texto}
                        fila={i.texto}
                        tono={r.tono}
                        seleccionado={claveResultado(i.ok) === r.clave}
                        editable={editable}
                        onMarcar={() => onMarcar(i.itemId, r.clave)}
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
