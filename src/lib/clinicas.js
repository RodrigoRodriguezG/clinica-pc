import { SIGLA_SEDE } from "../constantes.js";
import { perteneceATodas } from "./sedes.js";

// Nombre para mostrar: lleva la sigla de la sede para distinguir clínicas con
// el mismo nombre en distintas sedes ("Clínica del PC 2026 · LA")
export const nombreClinica = (clinica) => {
  if (!clinica) return "Clínica no disponible";
  const sigla = SIGLA_SEDE[clinica.sede];
  return sigla ? `${clinica.nombre} · ${sigla}` : clinica.nombre;
};

// Igual, para celdas angostas: si no cabe en una línea, la sigla baja junto al
// año ("2026 · LA") en vez de quedar sola
export const nombreClinicaEnTabla = (clinica) =>
  nombreClinica(clinica).replaceAll(" · ", "\u00a0·\u00a0");

// Año de una clínica: el año de su primer día (null si no tiene días)
export const anioDeClinica = (clinica) => {
  const primero = [...(clinica.dias ?? [])].sort()[0];
  return primero ? Number(primero.slice(0, 4)) : null;
};

export const ESTADOS_CLINICA = {
  ACTIVA: "Activa",
  PROGRAMADA: "Programada",
  CERRADA: "Cerrada",
};

// La cierra (y la reabre) quien puede editar clínicas: no depende del año. Sin
// días o de un año futuro, está programada
export function estadoClinica(clinica) {
  if (clinica.cerrada) return ESTADOS_CLINICA.CERRADA;
  const anio = anioDeClinica(clinica);
  return anio === null || anio > new Date().getFullYear()
    ? ESTADOS_CLINICA.PROGRAMADA
    : ESTADOS_CLINICA.ACTIVA;
}

export const clinicaEsActiva = (clinica) =>
  estadoClinica(clinica) === ESTADOS_CLINICA.ACTIVA;

// Una clínica cerrada es de solo lectura: no cambian su personal, sus
// checklists ni sus fichas
export const clinicaCerrada = (clinica) => Boolean(clinica?.cerrada);

export const cambiarCierre = (datos, clinicaId, cerrada) => ({
  ...datos,
  clinicas: datos.clinicas.map((c) =>
    c.id === clinicaId ? { ...c, cerrada } : c,
  ),
});

// La clínica activa más reciente de una lista (null si no hay): la de un año
// anterior sigue activa mientras nadie la cierre
export const activaMasReciente = (clinicas) =>
  clinicas
    .filter((c) => clinicaEsActiva(c))
    .sort((a, b) => anioDeClinica(b) - anioDeClinica(a))[0] ?? null;

// Ids de quienes trabajaron en una clínica: su personal asignado y quienes
// aparecen en sus fichas (aunque después se les haya quitado la asignación)
export const participantesDe = (datos, clinica) => [
  ...(clinica.personalIds ?? []),
  ...datos.fichas
    .filter((f) => f.clinicaId === clinica.id)
    .flatMap((f) => [f.recepcionistaId, ...(f.tecnicosIds ?? [])]),
];

// Todo lo que pasó por una clínica, según sus fichas: los recuadros del detalle
// muestran las cantidades y cada listado, las filas
export function resumenClinica(datos, clinica) {
  const fichas = datos.fichas.filter((f) => f.clinicaId === clinica.id);

  // Participantes: recepcionistas y técnicos que aparecen en las fichas
  const porUsuario = new Map();
  const sumar = (id, campo) => {
    const usuario = datos.usuarios.find((u) => u.id === id);
    if (!usuario) return;
    const actual = porUsuario.get(id) ?? {
      usuario,
      fichas: 0,
      recepciones: 0,
      revisiones: 0,
    };
    actual.fichas += 1;
    actual[campo] += 1;
    porUsuario.set(id, actual);
  };
  fichas.forEach((f) => {
    if (f.recepcionistaId) sumar(f.recepcionistaId, "recepciones");
    (f.tecnicosIds ?? []).forEach((id) => sumar(id, "revisiones"));
  });

  const idsEquipos = new Set(fichas.map((f) => f.equipoId));
  const equipos = datos.equipos.filter((e) => idsEquipos.has(e.id));
  const idsPropietarios = new Set(equipos.map((e) => e.propietarioId));
  const propietarios = datos.propietarios.filter((x) =>
    idsPropietarios.has(x.id),
  );

  return {
    fichas,
    participantes: [...porUsuario.values()],
    propietarios,
    equipos,
  };
}

// Clínica en la que el usuario trabaja ahora: la activa más reciente de las
// que lo tienen asignado
export const clinicaActivaDe = (datos, usuario) =>
  activaMasReciente(
    datos.clinicas.filter((c) => (c.personalIds ?? []).includes(usuario?.id)),
  );

// Clínicas en las que puede recibir equipos: el administrador, en cualquiera
// activa; el resto, solo en la que tiene asignada
export function clinicasDeTrabajo(datos, usuario) {
  if (perteneceATodas(usuario)) return datos.clinicas.filter(clinicaEsActiva);
  const asignada = clinicaActivaDe(datos, usuario);
  return asignada ? [asignada] : [];
}

// Clínicas abiertas a inscripciones: las no cerradas. Incluye las programadas,
// para inscribir antes de que empiecen. Primero las activas más recientes
export const clinicasParaInscribir = (datos) =>
  datos.clinicas
    .filter((c) => !clinicaCerrada(c))
    .sort(
      (a, b) =>
        clinicaEsActiva(b) - clinicaEsActiva(a) ||
        anioDeClinica(b) - anioDeClinica(a),
    );

// Otra clínica del mismo año donde la persona ya está asignada (null si no
// hay). Las cerradas no cuentan: su personal puede pasar a otra
export const asignacionEnOtraClinica = (datos, clinica, usuarioId) =>
  datos.clinicas.find(
    (c) =>
      c.id !== clinica.id &&
      !clinicaCerrada(c) &&
      anioDeClinica(c) === anioDeClinica(clinica) &&
      (c.personalIds ?? []).includes(usuarioId),
  ) ?? null;
