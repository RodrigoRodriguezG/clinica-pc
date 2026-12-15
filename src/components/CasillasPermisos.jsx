import { useId } from "react";
import { ETIQUETA_PERMISO, GRUPOS_PERMISOS } from "../constantes.js";
import { cx } from "./ui/cx.js";

// Casillas de todos los permisos, agrupadas con las mismas categorías del menú
// lateral. "bloqueado" indica cuáles no se pueden cambiar y "motivoBloqueo" lo
// explica; "contexto" completa el nombre accesible ("Recepcionar equipos de Ana").
export default function CasillasPermisos({
  permisos,
  onAlternar,
  bloqueado = () => false,
  motivoBloqueo,
  contexto = "",
}) {
  const id = useId();

  return (
    <div className="divide-y divide-slate-200">
      {GRUPOS_PERMISOS.map(({ grupo, permisos: delGrupo }, i) => {
        const marcados = delGrupo.filter((p) => permisos.includes(p)).length;
        return (
          <div
            key={grupo}
            role="group"
            aria-labelledby={`${id}-${i}`}
            className="py-2.5 first:pt-1 last:pb-0"
          >
            <div className="mb-0.5 flex items-baseline justify-between gap-3 px-2">
              <p
                id={`${id}-${i}`}
                className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-slate-600"
              >
                {grupo}
              </p>
              <span className="shrink-0 text-xs tabular-nums text-slate-500">
                {marcados} de {delGrupo.length}
              </span>
            </div>
            <div className="grid gap-x-1 sm:grid-cols-2">
              {delGrupo.map((permiso) => {
                const etiqueta = ETIQUETA_PERMISO[permiso];
                const fijo = bloqueado(permiso);
                return (
                  <label
                    key={permiso}
                    className={cx(
                      "flex min-h-8 items-center gap-3 rounded-md px-2 py-1 text-sm transition-colors duration-150 pointer-coarse:min-h-11",
                      fijo
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer hover:bg-slate-50",
                    )}
                    title={fijo ? motivoBloqueo : undefined}
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0"
                      checked={permisos.includes(permiso)}
                      onChange={() => onAlternar(permiso)}
                      disabled={fijo}
                      aria-label={
                        contexto ? `${etiqueta} ${contexto}` : undefined
                      }
                    />
                    {etiqueta}
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
