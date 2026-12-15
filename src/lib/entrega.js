// Entrega del equipo: contacto con el propietario (paso 7). Estas reglas
// dependen solo de la ficha; quién puede aplicarlas está en fichas.js

export const CONTACTADO = "contactado";

export const MEDIOS_CONTACTO = [
  { valor: "telefono", texto: "Teléfono" },
  { valor: "correo", texto: "Correo" },
  { valor: "presencial", texto: "Presencial" },
];

export const RESULTADOS_CONTACTO = [
  { valor: CONTACTADO, texto: "Contactado" },
  { valor: "no-contesta", texto: "No contesta" },
];

export const LARGO_NOTA_CONTACTO = 200;

// Mensaje de error, o null si se puede guardar
export function validarContacto({ medio, resultado }) {
  if (!MEDIOS_CONTACTO.some((m) => m.valor === medio))
    return "Elige el medio de contacto.";
  if (!RESULTADOS_CONTACTO.some((r) => r.valor === resultado))
    return "Elige el resultado del contacto.";
  if (medio === "presencial" && resultado !== CONTACTADO)
    return "Si fue presencial, el propietario sí fue contactado.";
  return null;
}

export const nuevoContacto = (autorId, { medio, resultado, nota }) => ({
  id: crypto.randomUUID(),
  fecha: new Date().toISOString(),
  autorId,
  medio,
  resultado,
  nota: nota.trim(),
});

// Los contactos de antes de reabrir la ficha quedan como historial, pero no
// sirven para entregar: se avisó por un trabajo que todavía no terminaba
const vigentes = (ficha) => ficha.contactos.filter((c) => !c.anterior);

export const hayContacto = (ficha) => vigentes(ficha).length > 0;

export const seLogroContacto = (ficha) =>
  vigentes(ficha).some((c) => c.resultado === CONTACTADO);

// Qué falta para poder entregar el equipo (lista vacía si nada)
export const faltaParaEntregar = (ficha) =>
  [!seLogroContacto(ficha) && "registrar un contacto logrado con el propietario"].filter(
    Boolean,
  );
