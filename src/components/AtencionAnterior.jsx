import { useApp } from "../store.jsx";
import { nombreClinica } from "../lib/clinicas.js";
import { formatearFecha } from "../lib/fechas.js";
import { seccionesChecklist, textoServicios } from "../lib/checklists.js";
import { resumenPruebaConjunta } from "../lib/entrega.js";
import { resumenVerificacion } from "../lib/verificaciones.js";
import Boton from "./ui/Boton.jsx";
import Insignia from "./ui/Insignia.jsx";
import Tarjeta from "./ui/Tarjeta.jsx";

export default function AtencionAnterior({ ficha, onCerrar }) {
  const { datos } = useApp();

  const clinica = datos.clinicas.find((c) => c.id === ficha.clinicaId);
  const nombreUsuario = (id) =>
    datos.usuarios.find((u) => u.id === id)?.nombre ?? "Usuario no disponible";
  // Ítems con falla, agrupados por servicio
  const detalle = seccionesChecklist(ficha)
    .map((s) => ({ ...s, items: s.items.filter((i) => i.ok === false) }))
    .filter((s) => s.items.length > 0);
  const variosServicios = ficha.servicios.length > 1;
  const pruebas = [
    ficha.verificacionInicial &&
      resumenVerificacion("Verificación inicial", ficha.verificacionInicial),
    ficha.verificacionFinal &&
      resumenVerificacion("Verificación final", ficha.verificacionFinal),
    ficha.pruebaConjunta && resumenPruebaConjunta(ficha.pruebaConjunta),
  ].filter(Boolean);

  return (
    <Tarjeta as="section" className="mt-4 bg-slate-50 p-4 sm:p-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">
              Atención anterior {ficha.numero}
            </h3>
            <Insignia estado={ficha.estado} />
          </div>
          <p className="text-sm text-slate-600">
            {nombreClinica(clinica)} ·{" "}
            {formatearFecha(ficha.creada.slice(0, 10))}
          </p>
        </div>
        {onCerrar && (
          <Boton variante="secundario" onClick={onCerrar}>
            Cerrar
          </Boton>
        )}
      </header>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Problema</dt>
          <dd className="mt-0.5 text-slate-800">{ficha.diagnostico}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Trabajo realizado</dt>
          <dd className="mt-0.5 text-slate-800">{ficha.trabajo}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Servicios</dt>
          <dd className="mt-0.5 text-slate-800">
            {textoServicios(ficha) || "Sin servicio"}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Revisado por</dt>
          <dd className="mt-0.5 text-slate-800">
            {ficha.tecnicosIds.map(nombreUsuario).join(" y ")}
          </dd>
        </div>
      </dl>

      <div className="mt-4 space-y-1 text-sm">
        <p className="font-semibold text-slate-700">Detalles</p>
        {detalle.length === 0 ? (
          <p className="text-slate-600">Ninguna.</p>
        ) : (
          detalle.map((s) => (
            <div key={s.plantillaId}>
              {variosServicios && (
                <p className="text-slate-600">{s.nombre}</p>
              )}
              <ul className="list-disc space-y-1 pl-5 text-slate-700">
                {s.items.map((i) => (
                  <li key={i.itemId}>
                    {i.texto}
                    {i.nota && (
                      <span className="text-slate-600"> — {i.nota}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>

      {pruebas.length > 0 && (
        <div className="mt-4 space-y-1 text-sm">
          <p className="font-semibold text-slate-700">Pruebas del equipo</p>
          <ul className="list-disc space-y-1 pl-5 text-slate-700">
            {pruebas.map((texto) => (
              <li key={texto}>{texto}</li>
            ))}
          </ul>
        </div>
      )}

      {(ficha.anotaciones ?? []).length > 0 && (
        <div className="mt-4 space-y-1 text-sm">
          <p className="font-semibold text-slate-700">
            Anotaciones para el propietario
          </p>
          <ul className="list-disc space-y-1 pl-5 text-slate-700">
            {ficha.anotaciones.map((a) => (
              <li key={a.id}>{a.texto}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 space-y-1 text-sm">
        <p className="font-semibold text-slate-700">Observaciones</p>
        {ficha.observaciones.length === 0 ? (
          <p className="text-slate-600">Sin observaciones.</p>
        ) : (
          <ul className="space-y-2">
            {ficha.observaciones.map((o) => (
              <li
                key={o.id}
                className="rounded-control border border-slate-200 bg-white p-3"
              >
                <span className="whitespace-pre-line">{o.texto}</span>{" "}
                <span className="text-slate-600">
                  ({nombreUsuario(o.autorId)},{" "}
                  {new Date(o.fecha).toLocaleString("es-CL")})
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Tarjeta>
  );
}
