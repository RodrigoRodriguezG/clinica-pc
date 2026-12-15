import { createElement } from "react";
import { cx } from "./ui/cx.js";
import { IconoCheck, IconoNoAplica, IconoXCircle } from "./ui/iconos.jsx";

// Ícono y colores del resultado cuando está marcado
const TONOS = {
  exito: {
    Icono: IconoCheck,
    activo: "border-exito bg-exito-tenue text-exito-fuerte",
  },
  error: {
    Icono: IconoXCircle,
    activo: "border-error bg-error-tenue text-error",
  },
  neutral: {
    Icono: IconoNoAplica,
    activo: "border-slate-400 bg-slate-100 text-slate-700",
  },
};

// Resultado de una fila en las tablas de checklist y de verificación. Es un botón
// que lo marca; en solo lectura, solo el ícono del elegido
export default function BotonResultado({
  texto,
  fila,
  tono,
  seleccionado,
  editable,
  onMarcar,
}) {
  const { Icono, activo } = TONOS[tono];

  if (!editable)
    return (
      seleccionado && (
        <span
          className={cx(
            "inline-flex h-8 w-8 items-center justify-center rounded-control border align-middle",
            activo,
          )}
        >
          {createElement(Icono, { className: "h-4 w-4" })}
          <span className="sr-only">{texto}</span>
        </span>
      )
    );

  return (
    <button
      type="button"
      aria-pressed={seleccionado}
      aria-label={`${texto}: ${fila}`}
      title={texto}
      onClick={onMarcar}
      className={cx(
        "inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-control border align-middle transition-colors duration-150",
        seleccionado
          ? activo
          : "border-slate-200 bg-white text-slate-400 hover:border-slate-400 hover:text-slate-700",
      )}
    >
      {createElement(Icono, { className: "h-4 w-4" })}
    </button>
  );
}
