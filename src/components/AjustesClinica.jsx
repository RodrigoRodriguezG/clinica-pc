import { useApp } from "../store.jsx";
import { PERMISOS } from "../constantes.js";
import { nombreRol } from "../lib/roles.js";
import { puede } from "../lib/permisos.js";
import {
  asignacionEnOtraClinica,
  clinicaCerrada,
  nombreClinica,
} from "../lib/clinicas.js";
import { perteneceATodas } from "../lib/sedes.js";
import { cx } from "./ui/cx.js";

// Personal de una clínica cerrada: solo lectura
function PersonalCerrada({ personas }) {
  const { datos } = useApp();
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-slate-900">
        Personal asignado
        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
          {personas.length}
        </span>
      </h2>
      {personas.length === 0 ? (
        <p className="text-sm text-slate-600">
          Esta clínica no tuvo personal asignado.
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {personas.map((u) => (
            <li
              key={u.id}
              className="rounded-control border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
            >
              <span className="block font-medium text-slate-800">
                {u.nombre}
              </span>
              <span className="block text-xs text-slate-600">
                {nombreRol(datos, u.rol)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AjustesClinica({ clinica }) {
  const { datos, actualizar } = useApp();
  const ids = clinica.personalIds ?? [];
  const cerrada = clinicaCerrada(clinica);

  // Personas que pueden trabajar en una clínica: recepcionan o revisan
  // equipos y son de la sede de la clínica. El administrador no se asigna:
  // pertenece a todas. Quien ya estaba asignado se sigue mostrando, para poder
  // quitarlo
  const personal = datos.usuarios.filter(
    (u) =>
      (puede(u, PERMISOS.RECEPCIONAR) || puede(u, PERMISOS.REVISAR_EQUIPOS)) &&
      ((u.sede === clinica.sede && !perteneceATodas(u)) || ids.includes(u.id)),
  );

  const alternarPersona = (id) => {
    // Se vuelve a comprobar por si se cerró con la página abierta
    if (clinicaCerrada(clinica)) return;
    // Una persona trabaja en una sola clínica por año: no se puede asignar a dos
    if (!ids.includes(id) && asignacionEnOtraClinica(datos, clinica, id))
      return;

    actualizar((d) => ({
      ...d,
      clinicas: d.clinicas.map((c) =>
        c.id !== clinica.id
          ? c
          : {
              ...c,
              personalIds: ids.includes(id)
                ? ids.filter((x) => x !== id)
                : [...ids, id],
            },
      ),
    }));
  };

  return (
    <div className="space-y-5">
      {cerrada ? (
        <PersonalCerrada
          personas={datos.usuarios.filter((u) => ids.includes(u.id))}
        />
      ) : (
        <fieldset className="space-y-3">
          <legend className="text-base font-semibold text-slate-900">
            Personal asignado
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
              {ids.length}
            </span>
          </legend>
          <p className="text-sm leading-relaxed text-slate-600">
            Marca a las personas que podrán recepcionar o revisar equipos en esta
            clínica. Cada persona trabaja en una sola sede por año.
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {personal.map((u) => {
              const marcado = ids.includes(u.id);
              const otra = !marcado
                ? asignacionEnOtraClinica(datos, clinica, u.id)
                : null;
              return (
                <label
                  key={u.id}
                  className={cx(
                    "flex min-h-14 items-center gap-3 rounded-control border px-3 py-2.5 text-sm transition-colors duration-150",
                    marcado
                      ? "border-slate-400 bg-white shadow-sm"
                      : otra
                        ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500"
                        : "cursor-pointer border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                    marcado && "cursor-pointer",
                  )}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0"
                    checked={marcado}
                    disabled={Boolean(otra)}
                    onChange={() => alternarPersona(u.id)}
                    aria-label={`Asignar a ${u.nombre}`}
                  />
                  <span className="min-w-0">
                    <span className="block font-medium text-slate-800">
                      {u.nombre}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {nombreRol(datos, u.rol)}
                      {otra && ` · Ya asignado a ${nombreClinica(otra)}`}
                      {u.sede !== clinica.sede && " · De otra sede"}
                    </span>
                  </span>
                </label>
              );
            })}
            {personal.length === 0 && (
              <p className="text-sm text-slate-600">
                No hay personas de {clinica.sede} con permisos de recepción o
                revisión. Asigna la sede a cada persona en Usuarios.
              </p>
            )}
          </div>
        </fieldset>
      )}
    </div>
  );
}
