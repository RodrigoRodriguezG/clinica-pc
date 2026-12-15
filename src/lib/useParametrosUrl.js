import { useSearchParams } from "react-router-dom";

// Filtros y orden de un listado guardados en la URL, para que sigan ahí al
// volver desde la página de detalle. Todos los valores son textos y solo se
// escriben los distintos al valor por defecto.
export function useParametrosUrl(defecto) {
  const [parametros, setParametros] = useSearchParams();

  const valores = Object.fromEntries(
    Object.entries(defecto).map(([k, v]) => [k, parametros.get(k) ?? v]),
  );

  const cambiar = (cambios) => {
    const nuevos = new URLSearchParams(parametros);
    Object.entries(cambios).forEach(([k, v]) =>
      v === defecto[k] ? nuevos.delete(k) : nuevos.set(k, v),
    );
    setParametros(nuevos, { replace: true });
  };

  return [valores, cambiar];
}
