import { SEDES } from "../constantes.js";

// Opciones de sede: "" = sin sede (por ejemplo, quien ve todas las sedes)
export default function OpcionesSede() {
  return (
    <>
      <option value="">Sin sede</option>
      {SEDES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </>
  );
}
