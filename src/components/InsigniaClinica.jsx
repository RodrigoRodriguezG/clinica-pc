import { ESTADOS_CLINICA, estadoClinica } from "../lib/clinicas.js";
import Insignia from "./ui/Insignia.jsx";

const TONOS = {
  [ESTADOS_CLINICA.ACTIVA]: "exito",
  [ESTADOS_CLINICA.PROGRAMADA]: "info",
  [ESTADOS_CLINICA.CERRADA]: "neutral",
};

// Estado de una clínica: Activa, Programada o Cerrada
export default function InsigniaClinica({ clinica }) {
  const estado = estadoClinica(clinica);
  return <Insignia tono={TONOS[estado]}>{estado}</Insignia>;
}
