// Verificación de funcionamiento (pasos 3 y 6 del flujo). El sistema no prueba
// el equipo: el técnico lo prueba a mano y aquí queda el resultado, para
// demostrar cómo llegó y que se devuelve funcionando igual o mejor.

export const PRUEBAS = [
  { id: "enciende", texto: "Enciende" },
  { id: "sistema", texto: "Inicia el sistema operativo" },
  { id: "pantalla", texto: "Pantalla" },
  { id: "teclado", texto: "Teclado y mouse" },
  { id: "puertos", texto: "Puertos (USB, audio, video)" },
  { id: "red", texto: "Conexión a red" },
];

export const FUNCIONA = "funciona";
export const FALLA = "falla";
export const SIN_PROBAR = "sin-probar";

export const RESULTADOS_PRUEBA = [
  { valor: FUNCIONA, texto: "Funciona", tono: "exito" },
  { valor: FALLA, texto: "Falla", tono: "error" },
  { valor: SIN_PROBAR, texto: "No se pudo probar", tono: "neutral" },
];

export const LARGO_NOTA_PRUEBA = 200;

// Una verificación: { fecha, autorId, resultados: { enciende: { valor, nota } } }
export const crearVerificacion = (autorId, resultados) => ({
  fecha: new Date().toISOString(),
  autorId,
  resultados: Object.fromEntries(
    PRUEBAS.map(({ id }) => [
      id,
      { valor: resultados[id].valor, nota: (resultados[id].nota ?? "").trim() },
    ]),
  ),
});

// Mensaje de error, o null si se puede guardar
export function validarVerificacion(resultados) {
  const falta = PRUEBAS.find(({ id }) => !resultados[id]?.valor);
  if (falta) return `Marca el resultado de todas las pruebas. Falta: ${falta.texto}.`;
  return null;
}

// "Verificación inicial: 4 funcionan. Con falla: Pantalla. Sin probar: Red."
export function resumenVerificacion(nombre, { resultados }) {
  const con = (valor) =>
    PRUEBAS.filter(({ id }) => resultados[id].valor === valor).map((p) => p.texto);
  const [funcionan, fallan, sinProbar] = [FUNCIONA, FALLA, SIN_PROBAR].map(con);
  return [
    `${nombre}: ${funcionan.length} de ${PRUEBAS.length} pruebas funcionan.`,
    fallan.length > 0 && `Con falla: ${fallan.join(", ")}.`,
    sinProbar.length > 0 && `Sin probar: ${sinProbar.join(", ")}.`,
  ]
    .filter(Boolean)
    .join(" ");
}
