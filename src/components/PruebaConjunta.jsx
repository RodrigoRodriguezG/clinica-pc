import { useState } from "react";
import {
  CONFORME,
  LARGO_COMENTARIO_PRUEBA,
  RESULTADOS_CONJUNTA,
  opcionesConjunta,
  validarPruebaConjunta,
} from "../lib/entrega.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";
import Chips from "./ui/Chips.jsx";
import Insignia from "./ui/Insignia.jsx";

// Prueba del equipo junto al propietario antes de entregarlo (paso 8)
export default function PruebaConjunta({
  ficha,
  editable,
  nombreUsuario,
  onGuardar,
}) {
  const prueba = ficha.pruebaConjunta;
  const [form, setForm] = useState({ resultado: "", comentario: "" });
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [error, setError] = useState("");

  const cambiar = (cambio) => {
    setForm((prev) => ({ ...prev, ...cambio }));
    setError("");
  };

  const guardar = (e) => {
    e.preventDefault();
    const motivo = validarPruebaConjunta(ficha, form);
    if (motivo) return setError(motivo);
    onGuardar(form);
    setCorrigiendo(false);
  };

  const corregir = () => {
    setForm({ resultado: prueba.resultado, comentario: prueba.comentario });
    setCorrigiendo(true);
  };

  return (
    <section className="space-y-3 border-t border-slate-200 pt-4">
      <h3 className="font-semibold text-slate-900">
        Prueba conjunta con el propietario
      </h3>

      {prueba && !corrigiendo && (
        <div className="space-y-1 rounded-control border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Insignia tono={prueba.resultado === CONFORME ? "exito" : "aviso"}>
              {
                RESULTADOS_CONJUNTA.find((r) => r.valor === prueba.resultado)
                  ?.texto
              }
            </Insignia>
            {editable && (
              <Boton variante="enlace" onClick={corregir}>
                Corregir
              </Boton>
            )}
          </div>
          {prueba.comentario && (
            <p className="text-slate-700 wrap-anywhere">{prueba.comentario}</p>
          )}
          <p className="text-xs text-slate-500">
            {nombreUsuario(prueba.autorId)} ·{" "}
            {new Date(prueba.fecha).toLocaleString("es-CL")}
          </p>
        </div>
      )}

      {editable && (!prueba || corrigiendo) && (
        <form
          onSubmit={guardar}
          className="space-y-3 rounded-control border border-slate-200 bg-slate-50 p-4"
        >
          <p className="text-slate-600">
            Enciendan y prueben el equipo juntos. Explica qué se hizo y qué no se
            pudo resolver.
          </p>
          <Chips
            etiqueta="Resultado de la prueba conjunta"
            valor={form.resultado}
            onChange={(resultado) => cambiar({ resultado })}
            opciones={opcionesConjunta(ficha)}
          />
          <Campo
            as="textarea"
            etiqueta={
              form.resultado && form.resultado !== CONFORME
                ? "Comentario (obligatorio)"
                : "Comentario (opcional)"
            }
            rows={2}
            maxLength={LARGO_COMENTARIO_PRUEBA}
            value={form.comentario}
            onChange={(e) => cambiar({ comentario: e.target.value })}
            autoComplete="off"
          />
          {error && (
            <Alerta variante="error" role="alert">
              {error}
            </Alerta>
          )}
          <div className="flex justify-end">
            <Boton type="submit" variante="contorno" bloque className="sm:w-auto">
              Guardar prueba conjunta
            </Boton>
          </div>
        </form>
      )}
    </section>
  );
}
