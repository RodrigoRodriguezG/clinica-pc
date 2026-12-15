// Total de un listado, bajo el título de la página: "8 usuarios" o, si hay
// filas filtradas, "3 de 8 usuarios"
export default function Total({ visibles, total, uno, varios }) {
  return (
    <span aria-live="polite" className="tabular-nums">
      {visibles !== total && `${visibles} de `}
      {total} {total === 1 ? uno : varios}
    </span>
  );
}
