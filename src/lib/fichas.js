import {
  ESTADOS_CERRADOS,
  ESTADOS_EN_TRABAJO,
  ESTADOS_FICHA,
  ESTADO_CIERRE_ANTICIPADO,
  ESTADO_EN_REPARACION,
  ESTADO_ENTREGADO,
  ESTADO_LISTO,
  ESTADO_NO_RETIRADO,
  ESTADO_POR_REASIGNAR,
  PERMISOS,
} from "../constantes.js";
import { clinicaCerrada } from "./clinicas.js";
import { puede } from "./permisos.js";
import {
  hayContacto,
  nuevaPruebaConjunta,
  nuevoContacto,
  resumenPruebaConjunta,
} from "./entrega.js";
import { clinicaDeFicha, puedeClinica, tieneAlcance } from "./sedes.js";
import { crearVerificacion, resumenVerificacion } from "./verificaciones.js";

// ¿La atención sigue en curso? Al cerrarse la clínica sus fichas pendientes ya no
// se pueden terminar: dejan de contar, para que el equipo se pueda recibir en otra
export const estaAbierta = (datos, ficha) =>
  !ESTADOS_CERRADOS.includes(ficha.estado) &&
  !clinicaCerrada(clinicaDeFicha(datos, ficha));

// Lugar del estado en el flujo, para ordenar (los desconocidos van al final)
export const posicionEstado = (estado) => {
  const i = ESTADOS_FICHA.indexOf(estado);
  return i === -1 ? ESTADOS_FICHA.length : i;
};

// Fichas de un equipo, de la más nueva a la más antigua
export const fichasDeEquipo = (datos, equipoId) =>
  datos.fichas
    .filter((f) => f.equipoId === equipoId)
    .sort((a, b) => b.creada.localeCompare(a.creada));

// Fichas en las que el técnico está trabajando ahora
export const fichasEnCursoDe = (datos, usuarioId) =>
  datos.fichas.filter(
    (f) =>
      ESTADOS_EN_TRABAJO.includes(f.estado) &&
      f.tecnicosIds.includes(usuarioId) &&
      estaAbierta(datos, f),
  );

// El propietario dueño de una ficha (ficha -> equipo -> propietario)
export function propietarioDeFicha(datos, ficha) {
  const equipo = datos.equipos.find((e) => e.id === ficha.equipoId);
  return datos.propietarios.find((p) => p.id === equipo?.propietarioId) ?? null;
}

// Contacto del propietario: quien ve las fichas de esa clínica (encargado)
// siempre; el técnico solo si está asignado y la ficha sigue abierta
export const puedeVerContacto = (usuario, ficha, clinica) =>
  Boolean(usuario) &&
  (puedeClinica(usuario, clinica, "fichas") ||
    (ficha.tecnicosIds.includes(usuario.id) &&
      !ESTADOS_CERRADOS.includes(ficha.estado) &&
      !clinicaCerrada(clinica)));

// Solo el técnico asignado edita, mientras la ficha esté en trabajo
// (cerrarla, el cierre anticipado o la entrega la dejan en solo lectura) y la
// clínica no se haya cerrado
export const puedeEditarFicha = (usuario, ficha, clinica) =>
  !clinicaCerrada(clinica) &&
  puede(usuario, PERMISOS.REVISAR_EQUIPOS) &&
  ficha.tecnicosIds.includes(usuario.id) &&
  ESTADOS_EN_TRABAJO.includes(ficha.estado);

// La verificación inicial se puede corregir hasta que empieza el checklist:
// después ya no mostraría cómo llegó el equipo
export const puedeVerificarInicial = (ficha) =>
  !ficha.verificacionInicial || ficha.checklist.every((i) => i.ok === null);

export const checklistCompleto = (ficha) =>
  ficha.checklist.every((i) => i.ok !== null);

// Para cerrarla, el trabajo terminó y se comprobó cómo quedó el equipo
export const puedeCerrarFicha = (ficha) =>
  checklistCompleto(ficha) && Boolean(ficha.verificacionFinal);

// Rechazar, cerrar anticipadamente o cerrar la ficha: mismas condiciones que editar
export const puedeRechazarOCerrar = puedeEditarFicha;

// Solo el técnico asignado entrega el equipo, cuando la ficha está "Listo"
// o con cierre anticipado, y la clínica no se ha cerrado
export const puedeEntregarFicha = (usuario, ficha, clinica) =>
  !clinicaCerrada(clinica) &&
  puede(usuario, PERMISOS.REVISAR_EQUIPOS) &&
  ficha.tecnicosIds.includes(usuario.id) &&
  [ESTADO_LISTO, ESTADO_CIERRE_ANTICIPADO].includes(ficha.estado);

// El propietario no vino a buscar su equipo: solo si antes se intentó avisarle
export const puedeMarcarNoRetirada = (usuario, ficha, clinica) =>
  puedeEntregarFicha(usuario, ficha, clinica) && hayContacto(ficha);

// Reabrir una ficha cerrada para corregir algo: mismas condiciones que entregar
// (una vez entregado el equipo ya no se puede)
export const puedeReabrirFicha = puedeEntregarFicha;

// Fichas que el usuario puede ver
// Con "ver todas las fichas" se ven las de las clínicas permitidas (todas las
// sedes o solo la suya). El técnico ve el historial de los equipos que revisó,
// solo dentro de su sede
export function fichasVisibles(datos, usuario) {
  if (tieneAlcance(usuario, "fichas"))
    return datos.fichas.filter((f) =>
      puedeClinica(usuario, clinicaDeFicha(datos, f), "fichas"),
    );
  if (!puede(usuario, PERMISOS.REVISAR_EQUIPOS)) return [];

  // Las fichas que el técnico rechazó ya no son suyas: no las ve
  const propias = datos.fichas.filter(
    (f) =>
      !(f.rechazadaPor ?? []).includes(usuario.id) &&
      (!usuario.sede || clinicaDeFicha(datos, f)?.sede === usuario.sede),
  );
  // Equipos que este técnico revisó alguna vez
  const equiposRevisados = new Set(
    propias
      .filter((f) => f.tecnicosIds.includes(usuario.id))
      .map((f) => f.equipoId),
  );
  return propias.filter((f) => equiposRevisados.has(f.equipoId));
}

// --- Cambios de una ficha (devuelven la ficha nueva; no modifican la original) ---

export const nuevaObservacion = (autorId, texto) => ({
  id: crypto.randomUUID(),
  fecha: new Date().toISOString(),
  autorId,
  texto,
});

export function rechazarFicha(ficha, tecnicoId, motivo) {
  const restantes = ficha.tecnicosIds.filter((id) => id !== tecnicoId);
  return {
    ...ficha,
    tecnicosIds: restantes,
    rechazadaPor: [...(ficha.rechazadaPor ?? []), tecnicoId],
    estado: restantes.length === 0 ? ESTADO_POR_REASIGNAR : ficha.estado,
    observaciones: [
      ...ficha.observaciones,
      nuevaObservacion(tecnicoId, `Rechazó la ficha. Motivo: ${motivo}`),
    ],
  };
}

export const TEXTO_EN_REPARACION =
  "Registró los datos técnicos. La ficha pasó a En reparación.";

export const TEXTO_RUT_VERIFICADO =
  "RUT del propietario verificado con su cédula en recepción.";

// Guardar los datos técnicos por primera vez pasa la ficha a "En reparación".
// Como todo cambio de estado, queda registrado quién lo hizo y cuándo (RNF-04)
export const iniciarReparacion = (ficha, tecnicoId) =>
  ficha.estado === "Recibido"
    ? {
        ...ficha,
        estado: ESTADO_EN_REPARACION,
        observaciones: [
          ...ficha.observaciones,
          nuevaObservacion(tecnicoId, TEXTO_EN_REPARACION),
        ],
      }
    : ficha;

// Paso 3: cómo llegó el equipo. Habilita el checklist
export function registrarVerificacionInicial(ficha, tecnicoId, resultados) {
  const verificacionInicial = crearVerificacion(tecnicoId, resultados);
  return {
    ...ficha,
    verificacionInicial,
    observaciones: [
      ...ficha.observaciones,
      nuevaObservacion(
        tecnicoId,
        resumenVerificacion("Verificación inicial", verificacionInicial),
      ),
    ],
  };
}

// Paso 6: cómo quedó el equipo después del trabajo
export function registrarVerificacionFinal(ficha, tecnicoId, resultados) {
  const verificacionFinal = crearVerificacion(tecnicoId, resultados);
  return {
    ...ficha,
    verificacionFinal,
    observaciones: [
      ...ficha.observaciones,
      nuevaObservacion(
        tecnicoId,
        resumenVerificacion("Verificación final", verificacionFinal),
      ),
    ],
  };
}

// El técnico termina el trabajo: la ficha queda "Listo" para la entrega
export const cerrarFicha = (ficha, tecnicoId) => ({
  ...ficha,
  estado: ESTADO_LISTO,
  observaciones: [
    ...ficha.observaciones,
    nuevaObservacion(
      tecnicoId,
      "Ficha cerrada. Se envió un correo al propietario para que retire su equipo.",
    ),
  ],
});

// Paso 7: cada intento de avisar al propietario, con medio y resultado
export const registrarContacto = (ficha, tecnicoId, contacto) => ({
  ...ficha,
  contactos: [...ficha.contactos, nuevoContacto(tecnicoId, contacto)],
});

// Paso 8: el propietario prueba su equipo con el técnico antes de llevárselo
export function registrarPruebaConjunta(ficha, tecnicoId, form) {
  const pruebaConjunta = nuevaPruebaConjunta(tecnicoId, form);
  return {
    ...ficha,
    pruebaConjunta,
    observaciones: [
      ...ficha.observaciones,
      nuevaObservacion(tecnicoId, resumenPruebaConjunta(pruebaConjunta)),
    ],
  };
}

// El propietario retiró su equipo: la atención termina. Se crea el token de
// la encuesta de satisfacción, que el propietario responde por QR
export const entregarFicha = (ficha, tecnicoId) => ({
  ...ficha,
  estado: ESTADO_ENTREGADO,
  cerrada: new Date().toISOString(),
  tokenEncuesta: ficha.tokenEncuesta ?? crypto.randomUUID(),
  observaciones: [
    ...ficha.observaciones,
    nuevaObservacion(tecnicoId, "Equipo entregado al propietario."),
  ],
});

// El propietario nunca retiró su equipo: la atención termina sin entrega
export const marcarNoRetirada = (ficha, tecnicoId, motivo) => ({
  ...ficha,
  estado: ESTADO_NO_RETIRADO,
  cerrada: new Date().toISOString(),
  observaciones: [
    ...ficha.observaciones,
    nuevaObservacion(
      tecnicoId,
      `El propietario no retiró el equipo. Motivo: ${motivo}`,
    ),
  ],
});

// El técnico deja de trabajar en el equipo; la ficha sigue abierta para la entrega
export const cerrarAnticipadamente = (ficha, tecnicoId, motivo) => ({
  ...ficha,
  estado: ESTADO_CIERRE_ANTICIPADO,
  observaciones: [
    ...ficha.observaciones,
    nuevaObservacion(tecnicoId, `Cierre anticipado. Motivo: ${motivo}`),
  ],
});

// El técnico olvidó algo: la ficha vuelve a estar en trabajo, sin perder nada.
// Sin datos técnicos guardados (cierre anticipado temprano) vuelve a "Recibido".
// Se volverá a trabajar en el equipo: la verificación final y la prueba
// conjunta ya no valen (su resumen queda en las observaciones)
export const reabrirFicha = (ficha, tecnicoId, motivo) => ({
  ...ficha,
  verificacionFinal: null,
  pruebaConjunta: null,
  contactos: ficha.contactos.map((c) => ({ ...c, anterior: true })),
  estado:
    ficha.trabajo && ficha.plantillaIds.length > 0
      ? ESTADO_EN_REPARACION
      : "Recibido",
  observaciones: [
    ...ficha.observaciones,
    nuevaObservacion(tecnicoId, `Reabrió la ficha. Motivo: ${motivo}`),
  ],
});

// Recepción asigna nuevos técnicos a una ficha por reasignar
export const reasignarFicha = (ficha, tecnicosIds, usuarioId) => ({
  ...ficha,
  tecnicosIds,
  estado: "Recibido",
  observaciones: [
    ...ficha.observaciones,
    nuevaObservacion(usuarioId, "Ficha reasignada a nuevos técnicos."),
  ],
});
