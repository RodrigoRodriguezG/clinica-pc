import { useMemo, useRef, useState } from "react";
import { COMUNAS_BIOBIO } from "../constantes.js";
import { normalizar } from "../lib/texto.js";

const ESTILO_INPUT =
  "block w-full min-h-11 rounded-control border border-neutral-300 bg-white px-3 py-2.5 text-base text-tinta placeholder:text-neutral-400 transition-[border-color,box-shadow,background-color] duration-150 hover:border-neutral-400 focus:border-inacap focus:outline-none focus:ring-4 focus:ring-inacap/15";

// Selector con escritura para filtrar la lista de comunas
export default function SelectorComuna({ valor, onChange, error }) {
  const [abierto, setAbierto] = useState(false);
  const [indice, setIndice] = useState(-1);
  const contenedor = useRef(null);

  const filtradas = useMemo(() => {
    const busqueda = normalizar(valor.trim());
    if (!busqueda) return COMUNAS_BIOBIO;
    return COMUNAS_BIOBIO.filter((c) => normalizar(c).includes(busqueda));
  }, [valor]);

  const seleccionar = (comuna) => {
    onChange(comuna);
    setAbierto(false);
    setIndice(-1);
  };

  const alTeclear = (e) => {
    onChange(e.target.value);
    setAbierto(true);
    setIndice(-1);
  };

  const alPresionarTecla = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAbierto(true);
      setIndice((i) => Math.min(i + 1, filtradas.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndice((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (abierto && filtradas.length > 0) {
        e.preventDefault();
        seleccionar(filtradas[indice >= 0 ? indice : 0]);
      }
    } else if (e.key === "Escape") {
      setAbierto(false);
      setIndice(-1);
    }
  };

  // Cierra la lista al salir del componente (y no al hacer clic en una opción)
  const alSalir = (e) => {
    if (!contenedor.current?.contains(e.relatedTarget)) {
      setAbierto(false);
      setIndice(-1);
    }
  };

  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-semibold text-tinta">
        Comuna
        <span aria-hidden="true" className="ml-0.5 text-inacap">
          *
        </span>
        <span className="sr-only"> (obligatorio)</span>
      </span>
      <div ref={contenedor} className="relative" onBlur={alSalir}>
        <input
          className={`${ESTILO_INPUT} ${
            error
              ? "border-error hover:border-error focus:border-error focus:ring-error/15"
              : ""
          }`}
          placeholder="Escribe para filtrar (ej. Concepción)"
          value={valor}
          onChange={alTeclear}
          onFocus={() => setAbierto(true)}
          onKeyDown={alPresionarTecla}
          role="combobox"
          aria-expanded={abierto}
          aria-controls="lista-comunas"
          aria-autocomplete="list"
          aria-label="Comuna"
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          required
        />

        {abierto && (
          <ul
            id="lista-comunas"
            role="listbox"
            className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-control border border-neutral-200 bg-white py-1 shadow-elevada"
          >
            {filtradas.length === 0 && (
              <li className="px-3 py-2 text-sm text-neutral-600">
                No hay comunas que coincidan.
              </li>
            )}
            {filtradas.map((comuna, i) => (
              <li key={comuna} role="option" aria-selected={valor === comuna}>
                <button
                  type="button"
                  onClick={() => seleccionar(comuna)}
                  className={`block min-h-11 w-full px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-neutral-100 ${
                    i === indice ? "bg-neutral-100" : ""
                  }`}
                >
                  {comuna}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <span className="text-sm font-medium text-error">
          Selecciona una comuna de la lista.
        </span>
      )}
    </label>
  );
}
