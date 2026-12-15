import { useState } from "react";
import {
  CONTACTADO,
  LARGO_NOTA_CONTACTO,
  MEDIOS_CONTACTO,
  RESULTADOS_CONTACTO,
  validarContacto,
} from "../lib/entrega.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";
import Insignia from "./ui/Insignia.jsx";

const CONTACTO_VACIO = { medio: "telefono", resultado: "", nota: "" };

const textoDe = (opciones, valor) =>
  opciones.find((o) => o.valor === valor)?.texto ?? valor;

// Intentos de contacto con el propietario para coordinar la entrega (paso 7)
export default function ContactosFicha({
  contactos,
  editable,
  nombreUsuario,
  onAgregar,
}) {
  const [form, setForm] = useState(CONTACTO_VACIO);
  const [error, setError] = useState("");

  const cambiar = (campo) => (e) => {
    setForm({ ...form, [campo]: e.target.value });
    setError("");
  };

  const agregar = (e) => {
    e.preventDefault();
    const motivo = validarContacto(form);
    if (motivo) return setError(motivo);
    onAgregar(form);
    setForm(CONTACTO_VACIO);
  };

  return (
    <section className="space-y-3 border-t border-slate-200 pt-4">
      <h3 className="font-semibold text-slate-900">
        Contactos con el propietario ({contactos.length})
      </h3>

      {contactos.length === 0 ? (
        <p className="text-slate-600">Aún no se registran contactos.</p>
      ) : (
        <ul className="space-y-2">
          {contactos.map((c) => (
            <li
              key={c.id}
              className="space-y-1 rounded-control border border-slate-200 bg-white p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-800">
                  {textoDe(MEDIOS_CONTACTO, c.medio)}
                </span>
                <Insignia tono={c.resultado === CONTACTADO ? "exito" : "aviso"}>
                  {textoDe(RESULTADOS_CONTACTO, c.resultado)}
                </Insignia>
                {c.anterior && (
                  <Insignia tono="neutral">Antes de reabrir</Insignia>
                )}
              </div>
              {c.nota && (
                <p className="text-slate-700 wrap-anywhere">{c.nota}</p>
              )}
              <p className="text-xs text-slate-500">
                {nombreUsuario(c.autorId)} ·{" "}
                {new Date(c.fecha).toLocaleString("es-CL")}
              </p>
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <form
          onSubmit={agregar}
          className="space-y-3 rounded-control border border-slate-200 bg-slate-50 p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo
              as="select"
              etiqueta="Medio"
              value={form.medio}
              onChange={cambiar("medio")}
            >
              {MEDIOS_CONTACTO.map((m) => (
                <option key={m.valor} value={m.valor}>
                  {m.texto}
                </option>
              ))}
            </Campo>
            <Campo
              as="select"
              etiqueta="Resultado"
              value={form.resultado}
              onChange={cambiar("resultado")}
            >
              <option value="">Selecciona...</option>
              {RESULTADOS_CONTACTO.map((r) => (
                <option key={r.valor} value={r.valor}>
                  {r.texto}
                </option>
              ))}
            </Campo>
          </div>
          <Campo
            etiqueta="Nota (opcional)"
            placeholder="Ej. Viene a las 16:00."
            maxLength={LARGO_NOTA_CONTACTO}
            value={form.nota}
            onChange={cambiar("nota")}
            autoComplete="off"
          />
          {error && (
            <Alerta variante="error" role="alert">
              {error}
            </Alerta>
          )}
          <div className="flex justify-end">
            <Boton type="submit" variante="contorno" bloque className="sm:w-auto">
              Registrar contacto
            </Boton>
          </div>
        </form>
      )}
    </section>
  );
}
