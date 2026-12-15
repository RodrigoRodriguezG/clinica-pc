import { useState } from "react";
import {
  LARGO_NOTA_PRUEBA,
  PRUEBAS,
  RESULTADOS_PRUEBA,
  empeoro,
  validarVerificacion,
} from "../lib/verificaciones.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";
import Insignia from "./ui/Insignia.jsx";
import { cx } from "./ui/cx.js";

const buscarResultado = (valor) =>
  RESULTADOS_PRUEBA.find((r) => r.valor === valor);

function ResultadoPrueba({ valor }) {
  const r = buscarResultado(valor);
  return <Insignia tono={r?.tono}>{r?.texto ?? "Pendiente"}</Insignia>;
}

// Verificación de funcionamiento del equipo. Con `editable` es un formulario;
// si no, muestra lo registrado. La final recibe la `inicial` para compararlas.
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
  const [error, setError] = useState("");

  const cambiar = (id, cambio) => {
    setResultados((prev) => ({ ...prev, [id]: { ...prev[id], ...cambio } }));
    setError("");
  };

  const guardar = (e) => {
    e.preventDefault();
    const motivo = validarVerificacion(resultados, inicial);
    if (motivo) return setError(motivo);
    onGuardar(resultados);
  };

  const registro = verificacion && (
    <p className="text-xs text-slate-600">
      Registrada por {nombreUsuario(verificacion.autorId)} el{" "}
      {new Date(verificacion.fecha).toLocaleString("es-CL")}
    </p>
  );

  return (
    <section role="tabpanel" className="space-y-4">
      <div className="space-y-1">
        <h3 className="font-semibold text-slate-900">{titulo}</h3>
        {editable && <p className="text-xs text-slate-600">{ayuda}</p>}
        {registro}
      </div>

      {!editable && !verificacion && (
        <Alerta variante="info">No se registró esta verificación.</Alerta>
      )}

      {!editable && verificacion && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {PRUEBAS.map(({ id, texto }) => {
            const r = verificacion.resultados[id];
            return (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2.5 sm:px-4"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">{texto}</p>
                  {inicial && (
                    <p className="text-xs text-slate-500">
                      Al recibir:{" "}
                      {buscarResultado(inicial.resultados[id].valor)?.texto}
                    </p>
                  )}
                  {r?.nota && (
                    <p className="text-xs text-slate-600 wrap-anywhere">
                      {r.nota}
                    </p>
                  )}
                </div>
                <ResultadoPrueba valor={r?.valor} />
              </li>
            );
          })}
        </ul>
      )}

      {editable && (
        <form onSubmit={guardar} className="space-y-4">
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {PRUEBAS.map(({ id, texto }) => {
              const r = resultados[id] ?? {};
              const explicar = empeoro(id, resultados, inicial);
              return (
                <fieldset key={id} className="space-y-2 px-3 py-3 sm:px-4">
                  <legend className="float-left font-medium text-slate-800">
                    {texto}
                  </legend>
                  {inicial && (
                    <p className="clear-both text-xs text-slate-500">
                      Al recibir:{" "}
                      {buscarResultado(inicial.resultados[id].valor)?.texto}
                      {inicial.resultados[id].nota &&
                        ` (${inicial.resultados[id].nota})`}
                    </p>
                  )}
                  <div className="clear-both flex flex-wrap gap-2">
                    {RESULTADOS_PRUEBA.map(({ valor, texto: opcion }) => (
                      <label
                        key={valor}
                        className={cx(
                          "flex min-h-10 cursor-pointer items-center rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-inacap/30",
                          r.valor === valor
                            ? "border-slate-800 bg-slate-800 text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:border-slate-400",
                        )}
                      >
                        <input
                          type="radio"
                          name={`prueba-${id}`}
                          className="sr-only"
                          checked={r.valor === valor}
                          onChange={() => cambiar(id, { valor })}
                        />
                        {opcion}
                      </label>
                    ))}
                  </div>
                  {explicar && (
                    <p className="text-xs font-semibold text-inacap-oscuro">
                      Funcionaba al recibir el equipo: explica qué pasó.
                    </p>
                  )}
                  {r.valor && (
                    <Campo
                      etiqueta={`Nota de ${texto}`}
                      etiquetaOculta
                      placeholder={
                        explicar ? "Nota (obligatoria)" : "Nota (opcional)"
                      }
                      maxLength={LARGO_NOTA_PRUEBA}
                      value={r.nota ?? ""}
                      onChange={(e) => cambiar(id, { nota: e.target.value })}
                      autoComplete="off"
                    />
                  )}
                </fieldset>
              );
            })}
          </div>

          {error && (
            <Alerta variante="error" role="alert">
              {error}
            </Alerta>
          )}

          <div className="flex justify-end">
            <Boton type="submit" bloque className="sm:w-auto">
              Guardar verificación
            </Boton>
          </div>
        </form>
      )}
    </section>
  );
}
