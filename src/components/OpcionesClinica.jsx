import {
  ESTADOS_CLINICA,
  estadoClinica,
  nombreClinica,
} from "../lib/clinicas.js";

// Opciones de clínica para inscribir: avisa cuáles aún no empiezan
export default function OpcionesClinica({ clinicas }) {
  return clinicas.map((c) => (
    <option key={c.id} value={c.id}>
      {nombreClinica(c)}
      {estadoClinica(c) === ESTADOS_CLINICA.PROGRAMADA && " (programada)"}
    </option>
  ));
}
