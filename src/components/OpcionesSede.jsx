import { SEDES } from "../constantes.js";

// Opciones de sede: "" = sin sede, o todas para el administrador
export default function OpcionesSede({ todas = false }) {
  return (
    <>
      <option value="">{todas ? "Todas las sedes" : "Sin sede"}</option>
      {SEDES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </>
  );
}
