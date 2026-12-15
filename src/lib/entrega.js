import { ESTADO_CIERRE_ANTICIPADO } from "../constantes.js";

// Prueba conjunta con el propietario antes de entregar el equipo (paso 8). Estas
// reglas dependen solo de la ficha; quién puede aplicarlas está en fichas.js

export const CONFORME = "conforme";
const NO_APLICA_PRUEBA = "no-aplica";

export const RESULTADOS_CONJUNTA = [
  { valor: CONFORME, texto: "Conforme" },
  { valor: "reparos", texto: "Con reparos" },
  { valor: NO_APLICA_PRUEBA, texto: "No aplica" },
];

export const LARGO_COMENTARIO_PRUEBA = 300;

// "No aplica" es solo para equipos que se devuelven sin reparar: puede no haber
// nada que probar
export const opcionesConjunta = (ficha) =>
  RESULTADOS_CONJUNTA.filter(
    (r) =>
      r.valor !== NO_APLICA_PRUEBA || ficha.estado === ESTADO_CIERRE_ANTICIPADO,
  );

// Mensaje de error, o null si se puede guardar
export function validarPruebaConjunta(ficha, { resultado, comentario }) {
  if (!opcionesConjunta(ficha).some((r) => r.valor === resultado))
    return "Elige el resultado de la prueba.";
  if (resultado !== CONFORME && !comentario.trim())
    return resultado === NO_APLICA_PRUEBA
      ? "Explica por qué no se puede probar el equipo."
      : "Anota los reparos del propietario.";
  return null;
}

export const nuevaPruebaConjunta = (autorId, { resultado, comentario }) => ({
  fecha: new Date().toISOString(),
  autorId,
  resultado,
  comentario: comentario.trim(),
});

export const resumenPruebaConjunta = ({ resultado, comentario }) =>
  `Prueba conjunta con el propietario: ${RESULTADOS_CONJUNTA.find((r) => r.valor === resultado).texto.toLowerCase()}.${comentario ? ` ${comentario}` : ""}`;
