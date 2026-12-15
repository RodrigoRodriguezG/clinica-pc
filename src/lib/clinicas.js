import { SIGLA_SEDE } from "../constantes.js";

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

// Una clínica está activa si es la del año actual. No se guarda: se calcula
export const clinicaEsActiva = (clinica, hoy = new Date()) =>
  anioDeClinica(clinica) === hoy.getFullYear();

// Ids de quienes trabajaron en una clínica: su personal asignado y quienes
// aparecen en sus fichas (aunque después se les haya quitado la asignación)
export const participantesDe = (datos, clinica) => [
  ...(clinica.personalIds ?? []),
  ...datos.fichas
    .filter((f) => f.clinicaId === clinica.id)
    .flatMap((f) => [f.recepcionistaId, ...(f.tecnicosIds ?? [])]),
];

// Clínica en la que el usuario trabaja ahora: del año actual y con él asignado
export const clinicaActivaDe = (datos, usuario) =>
  datos.clinicas.find(
    (c) => clinicaEsActiva(c) && (c.personalIds ?? []).includes(usuario?.id),
  ) ?? null;

// Otra clínica del mismo año donde la persona ya está asignada (null si no hay)
export const asignacionEnOtraClinica = (datos, clinica, usuarioId) =>
  datos.clinicas.find(
    (c) =>
      c.id !== clinica.id &&
      anioDeClinica(c) === anioDeClinica(clinica) &&
      (c.personalIds ?? []).includes(usuarioId),
  ) ?? null;
