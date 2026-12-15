import { cx } from "./cx.js";

// [sin marcar, activa]
const COLORES = {
  normal: [
    "border-slate-300 bg-white text-slate-700 hover:border-slate-400",
    "border-inacap bg-inacap text-white hover:border-inacap-oscuro hover:bg-inacap-oscuro",
  ],
  destacada: [
    "border-amber-300 bg-amber-50 text-amber-900 hover:border-amber-500",
    "border-amber-800 bg-amber-800 text-white hover:border-amber-900 hover:bg-amber-900",
  ],
};

// Filtro de pocas opciones como píldoras: la activa va en rojo.
// Recibe el mismo valor y setter que usaría un <select>. Una opción
// `destacada` pide atención: va en ámbar y separada de las demás.
export default function Chips({
  etiqueta,
  opciones,
  valor,
  onChange,
  className = "",
}) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className={cx("flex flex-wrap gap-2", className)}
    >
      {opciones.map(({ valor: v, texto, destacada }) => {
        const activa = v === valor;
        const chip = (
          <button
            key={String(v)}
            type="button"
            aria-pressed={activa}
            onClick={() => onChange(v)}
            className={cx(
              "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors duration-150",
              COLORES[destacada ? "destacada" : "normal"][activa ? 1 : 0],
            )}
          >
            {texto}
          </button>
        );
        return destacada ? (
          <div
            key={String(v)}
            className="flex border-slate-300 sm:border-l sm:pl-2 sm:not-first:ml-1"
          >
            {chip}
          </div>
        ) : (
          chip
        );
      })}
    </div>
  );
}
