import { Fragment, useState } from "react";
import {
  LARGO_NOTA_PRUEBA,
  PRUEBAS,
  RESULTADOS_PRUEBA,
  empeoro,
  validarVerificacion,
} from "../lib/verificaciones.js";
import BotonResultado from "./BotonResultado.jsx";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";

const COLUMNAS = RESULTADOS_PRUEBA.length + 2; // prueba + resultados + nota

const textoResultado = (valor) =>
  RESULTADOS_PRUEBA.find((r) => r.valor === valor)?.texto;

// Nota de una prueba, con el enlace para escribirla
function Nota({ texto, nota, editable, onEditar }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 text-xs font-normal">
      {nota && <span className="text-slate-700">{nota}</span>}
      {editable && (
        <button
          type="button"
          onClick={onEditar}
          aria-label={`${nota ? "Editar" : "Agregar"} nota: ${texto}`}
          className="min-h-8 cursor-pointer font-semibold text-inacap-oscuro underline decoration-inacap/40 underline-offset-2 hover:decoration-inacap"
        >
          {nota ? (
            "Editar"
          ) : (
            <>
              Agregar
              {/* Bajo la prueba no hay cabecera que diga de qué se trata */}
              <span className="@2xl:hidden"> nota</span>
            </>
          )}
        </button>
      )}
    </span>
  );
}

// Verificación de funcionamiento del equipo, en una tabla como la del checklist.
// Con `editable` es un formulario; si no, muestra lo registrado. La final recibe
// la `inicial` para compararlas.
export default function VerificacionEquipo({
  titulo,
  ayuda,
  verificacion,
  inicial = null,
  editable,
  nombreUsuario,
  onGuardar,
}) {
  const [resultados, setResultados] = useState(verificacion?.resultados ?? {});
  const [notaAbierta, setNotaAbierta] = useState(null); // id de la prueba
  const [error, setError] = useState("");

  const cambiar = (id, cambio) => {
    setResultados((prev) => ({ ...prev, [id]: { ...prev[id], ...cambio } }));
    setError("");
  };

  // Pulsar el resultado ya marcado lo desmarca. Si algo que funcionaba dejó de
  // funcionar, se abre la nota: hay que explicarlo
  const marcar = (id, valor) => {
    const nuevo = resultados[id]?.valor === valor ? "" : valor;
    cambiar(id, { valor: nuevo });
    if (
      empeoro(id, { [id]: { valor: nuevo } }, inicial) &&
      !resultados[id]?.nota
    )
      setNotaAbierta(id);
  };

  const guardar = (e) => {
    e.preventDefault();
    const motivo = validarVerificacion(resultados, inicial);
    if (motivo) return setError(motivo);
    onGuardar(resultados);
  };

  const filas = editable ? resultados : verificacion?.resultados;

  return (
    <section role="tabpanel" className="space-y-4">
      <div className="space-y-1">
        <h3 className="font-semibold text-slate-900">{titulo}</h3>
        {editable && <p className="text-xs text-slate-600">{ayuda}</p>}
        {verificacion && (
          <p className="text-xs text-slate-600">
            Registrada por {nombreUsuario(verificacion.autorId)} el{" "}
            {new Date(verificacion.fecha).toLocaleString("es-CL")}
          </p>
        )}
      </div>

      {!filas ? (
        <Alerta variante="info">No se registró esta verificación.</Alerta>
      ) : (
        <form onSubmit={guardar} className="space-y-4">
          <div className="@container overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{titulo}</caption>
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th
                    scope="col"
                    className="px-3 py-2.5 font-semibold uppercase tracking-wide @xl:px-4"
                  >
                    Prueba
                  </th>
                  {RESULTADOS_PRUEBA.map(({ valor, texto }) => (
                    <th
                      key={valor}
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
                    Nota
                  </th>
                </tr>
              </thead>
              <tbody>
                {PRUEBAS.map(({ id, texto }) => {
                  const r = filas[id] ?? {};
                  const antes = inicial?.resultados[id];
                  const explicar = editable && empeoro(id, filas, inicial);
                  const editando = editable && notaAbierta === id;
                  const nota = !editando && (
                    <Nota
                      texto={texto}
                      nota={r.nota}
                      editable={editable}
                      onEditar={() => setNotaAbierta(id)}
                    />
                  );
                  return (
                    <Fragment key={id}>
                      <tr className="border-slate-100 not-first:border-t">
                        <th
                          scope="row"
                          className="px-3 py-1.5 font-medium text-slate-800 wrap-anywhere @xl:px-4"
                        >
                          {texto}
                          {editable && !r.valor && (
                            <span className="sr-only"> Pendiente</span>
                          )}
                          {antes && (
                            <span className="block text-xs font-normal text-slate-500">
                              Al recibir: {textoResultado(antes.valor)}
                              {antes.nota && ` (${antes.nota})`}
                            </span>
                          )}
                          <span className="block @2xl:hidden">{nota}</span>
                        </th>
                        {RESULTADOS_PRUEBA.map((opcion) => (
                          <td
                            key={opcion.valor}
                            className="px-0.5 py-1 text-center @max-xl:nth-4:pr-2"
                          >
                            <BotonResultado
                              texto={opcion.texto}
                              fila={texto}
                              tono={opcion.tono}
                              seleccionado={r.valor === opcion.valor}
                              editable={editable}
                              onMarcar={() => marcar(id, opcion.valor)}
                            />
                          </td>
                        ))}
                        <td className="hidden px-4 py-1.5 wrap-anywhere @2xl:table-cell">
                          {!editable && !r.nota ? (
                            <span className="text-slate-500">—</span>
                          ) : (
                            nota
                          )}
                        </td>
                      </tr>
                      {editando && (
                        <tr>
                          <td
                            colSpan={COLUMNAS}
                            className="space-y-2 px-3 pt-1 pb-3 @xl:px-4"
                          >
                            {/* Se guarda con la verificación: "Listo" solo
                                cierra el campo */}
                            <Campo
                              as="textarea"
                              etiqueta={
                                explicar
                                  ? "Funcionaba al recibir el equipo: explica qué pasó"
                                  : "Nota (opcional)"
                              }
                              aria-label={`Nota: ${texto}`}
                              rows={2}
                              maxLength={LARGO_NOTA_PRUEBA}
                              value={r.nota ?? ""}
                              onChange={(e) =>
                                cambiar(id, { nota: e.target.value })
                              }
                              placeholder="Ej. No detecta el WiFi."
                              autoComplete="off"
                              autoFocus
                            />
                            <Boton
                              variante="secundario"
                              tamano="sm"
                              onClick={() => setNotaAbierta(null)}
                            >
                              Listo
                            </Boton>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {error && (
            <Alerta variante="error" role="alert">
              {error}
            </Alerta>
          )}

          {editable && (
            <div className="flex justify-end">
              <Boton type="submit" bloque className="sm:w-auto">
                Guardar verificación
              </Boton>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
