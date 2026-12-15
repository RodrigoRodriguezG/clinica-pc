import { Link, useLocation } from "react-router-dom";
import { IconoFlechaIzquierda } from "./iconos.jsx";

// Vuelve al listado con los filtros y el orden que tenía (los envía la tabla).
// Si se entró directo por la URL, va al listado sin filtros.
export default function EnlaceVolver({ a, children }) {
  const { state } = useLocation();
  return (
    <Link
      to={state?.volver ?? a}
      className="-mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors duration-150 hover:text-inacap"
    >
      <IconoFlechaIzquierda className="h-4 w-4" />
      {children}
    </Link>
  );
}
