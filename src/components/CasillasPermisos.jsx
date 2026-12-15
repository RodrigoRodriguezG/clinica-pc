import { ETIQUETA_PERMISO } from "../constantes.js";
import { cx } from "./ui/cx.js";

// Casillas de todos los permisos. "bloqueado" indica cuáles no se pueden
// cambiar y "motivoBloqueo" lo explica; "contexto" completa el nombre
// accesible ("Recepcionar equipos de Ana").
export default function CasillasPermisos({
  permisos,
  onAlternar,
  bloqueado = () => false,
  motivoBloqueo,
  contexto = "",
}) {
  return (
    <div className="grid gap-1 sm:grid-cols-2">
      {Object.entries(ETIQUETA_PERMISO).map(([permiso, etiqueta]) => {
        const fijo = bloqueado(permiso);
        return (
          <label
            key={permiso}
            className={cx(
              "flex min-h-11 items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors duration-150",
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
              aria-label={contexto ? `${etiqueta} ${contexto}` : undefined}
            />
            {etiqueta}
          </label>
        );
      })}
    </div>
  );
}
