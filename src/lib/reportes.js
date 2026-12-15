import { ESTADO_CIERRE_ANTICIPADO, ESTADO_ENTREGADO } from "../constantes.js";
import { notaPromedio, porcentaje, respuestaDeFicha } from "./encuestas.js";
import { fechaLocal, formatearFecha, hoyLocal } from "./fechas.js";
import { descargarLibroXlsx } from "./importacion.js";
import { nombreClinica } from "./clinicas.js";
import { textoServicios } from "./checklists.js";
import { formatearRut } from "./rut.js";
import { puedeClinica } from "./sedes.js";
import { mostrarTelefono, nombreCompleto } from "./texto.js";

// Informes de equipos (RF-14). Una fila por ficha (atención), con los datos
// del equipo. En pantalla solo se usa la comuna del propietario. Sus datos
// personales (RUT, nombre, contacto) se exportan solo si se piden y solo de las
// clínicas cuyas fichas el usuario puede ver (minimización de datos).

const SIN_DATO = "Sin dato";

// Dimensiones por las que se agrupan los conteos
export const DIMENSIONES = [
  { campo: "marca", titulo: "Por marca" },
  { campo: "tipo", titulo: "Por tipo de equipo" },
  { campo: "servicios", titulo: "Por servicio" },
  { campo: "estado", titulo: "Por estado" },
  { campo: "comuna", titulo: "Por comuna del propietario" },
];

// ¿Puede exportar los datos personales de los propietarios de esta clínica?
// La misma regla con la que se ven los contactos en Fichas
export const puedeExportarPersonales = (usuario, clinica) =>
  puedeClinica(usuario, clinica, "fichas");

const datosPersonales = (propietario) => ({
  rut: propietario?.rut ? formatearRut(propietario.rut) : "",
  propietario: propietario ? nombreCompleto(propietario) : "",
  correo: propietario?.correo ?? "",
  telefono: mostrarTelefono(propietario?.telefono),
  sector: propietario?.sector ?? "",
});

// idsClinicas: las clínicas que el usuario puede ver (y el filtro elegido).
// "desde" y "hasta" (2026-11-12, ambos incluidos) son del día de recepción
export function filasReporte(
  datos,
  idsClinicas,
  usuario,
  { estado = "", desde = "", hasta = "" } = {},
) {
  return datos.fichas
    .filter((f) => {
      const dia = fechaLocal(f.creada);
      return (
        idsClinicas.includes(f.clinicaId) &&
        (!estado || f.estado === estado) &&
        (!desde || dia >= desde) &&
        (!hasta || dia <= hasta)
      );
    })
    .map((f) => {
      const equipo = datos.equipos.find((e) => e.id === f.equipoId);
      const propietario = datos.propietarios.find(
        (p) => p.id === equipo?.propietarioId,
      );
      const clinica = datos.clinicas.find((c) => c.id === f.clinicaId);
      const respuesta = respuestaDeFicha(datos, f.id);
      return {
        ficha: f.numero,
        clinica: clinica ? nombreClinica(clinica) : SIN_DATO,
        fecha: formatearFecha(fechaLocal(f.creada)),
        numeroEquipo: equipo?.numeroEquipo ?? "",
        tipo: equipo?.tipo || SIN_DATO,
        marca: equipo?.marca?.trim() || SIN_DATO,
        modelo: equipo?.modelo ?? "",
        numeroSerie: equipo?.numeroSerie ?? "",
        // Una ficha puede tener varios servicios: en el detalle van juntos
        // y en el conteo "Por servicio" cada uno suma por separado
        servicio: textoServicios(f) || SIN_DATO,
        servicios: f.servicios.length > 0 ? f.servicios : [SIN_DATO],
        estado: f.estado,
        comuna: propietario?.comuna || SIN_DATO,
        tecnicos: f.tecnicosIds
          .map((id) => datos.usuarios.find((u) => u.id === id)?.nombre)
          .filter(Boolean)
          .join(", "),
        nota: respuesta?.nota ?? null,
        conforme: respuesta ? respuesta.conforme : null,
        ...datosPersonales(
          puedeExportarPersonales(usuario, clinica) ? propietario : null,
        ),
      };
    });
}

// [{ valor, cantidad }] de mayor a menor; "Sin dato" siempre al final.
// Si el campo es una lista, cada valor de la lista suma uno
export function contarPor(filas, campo) {
  const cuenta = new Map();
  for (const fila of filas)
    for (const valor of [fila[campo]].flat())
      cuenta.set(valor, (cuenta.get(valor) ?? 0) + 1);
  return [...cuenta]
    .map(([valor, cantidad]) => ({ valor, cantidad }))
    .sort(
      (a, b) =>
        (a.valor === SIN_DATO) - (b.valor === SIN_DATO) ||
        b.cantidad - a.cantidad ||
        a.valor.localeCompare(b.valor, "es"),
    );
}

export function resumen(filas) {
  const entregadas = filas.filter((f) => f.estado === ESTADO_ENTREGADO);
  const respondidas = filas.filter((f) => f.nota !== null);
  return {
    total: filas.length,
    entregadas: entregadas.length,
    cierreAnticipado: filas.filter((f) => f.estado === ESTADO_CIERRE_ANTICIPADO)
      .length,
    respuestas: respondidas.length,
    tasaRespuesta: porcentaje(respondidas.length, entregadas.length),
    notaPromedio: notaPromedio(respondidas),
    conformes: porcentaje(
      respondidas.filter((f) => f.conforme).length,
      respondidas.length,
    ),
  };
}

// --- Exportación: el usuario elige las secciones del resumen y las columnas ---

const INDICADORES = "indicadores";

export const SECCIONES_RESUMEN = [
  { campo: INDICADORES, titulo: "Indicadores" },
  ...DIMENSIONES,
];

// "ancho" es el de la columna en el Excel
export const COLUMNAS_DETALLE = [
  { campo: "ficha", titulo: "Ficha", ancho: 10 },
  { campo: "clinica", titulo: "Clínica", ancho: 38 },
  { campo: "fecha", titulo: "Fecha", ancho: 12 },
  { campo: "numeroEquipo", titulo: "N° equipo", ancho: 11 },
  { campo: "tipo", titulo: "Tipo", ancho: 20 },
  { campo: "marca", titulo: "Marca", ancho: 14 },
  { campo: "modelo", titulo: "Modelo", ancho: 18 },
  { campo: "numeroSerie", titulo: "N° de serie", ancho: 16 },
  { campo: "servicio", titulo: "Servicio", ancho: 18 },
  { campo: "estado", titulo: "Estado", ancho: 18 },
  { campo: "comuna", titulo: "Comuna", ancho: 20 },
  { campo: "tecnicos", titulo: "Técnicos", ancho: 34 },
  { campo: "nota", titulo: "Nota encuesta", ancho: 14 },
];

export const COLUMNAS_PERSONALES = [
  { campo: "rut", titulo: "RUT", ancho: 14 },
  { campo: "propietario", titulo: "Propietario", ancho: 32 },
  { campo: "correo", titulo: "Correo", ancho: 30 },
  { campo: "telefono", titulo: "Teléfono", ancho: 18 },
  { campo: "sector", titulo: "Sector", ancho: 20 },
];

// Contenido del reporte, igual para el Excel y el PDF.
// secciones y columnas: los "campo" elegidos; filtros: [[nombre, valor]]
export function armarReporte(filas, { secciones, columnas, filtros }) {
  const r = resumen(filas);
  const elegidas = [...COLUMNAS_DETALLE, ...COLUMNAS_PERSONALES].filter((c) =>
    columnas.includes(c.campo),
  );
  return {
    titulo: "Reporte de equipos · Clínica del PC",
    encabezado: [...filtros, ["Generado", new Date().toLocaleString("es-CL")]],
    indicadores: secciones.includes(INDICADORES)
      ? [
          ["Fichas", r.total],
          ["Entregadas", r.entregadas],
          ["Cierre anticipado", r.cierreAnticipado],
          ["Encuestas respondidas", r.respuestas],
          ["Nota promedio", r.notaPromedio ?? "—"],
        ]
      : [],
    conteos: DIMENSIONES.filter((d) => secciones.includes(d.campo)).map(
      ({ campo, titulo }) => ({ titulo, conteo: contarPor(filas, campo) }),
    ),
    columnas: elegidas,
    detalle: elegidas.length
      ? filas.map((f) => elegidas.map(({ campo }) => f[campo] ?? ""))
      : [],
  };
}

// Sin extensión: el PDF la agrega el navegador
export const nombreArchivoReporte = () => `reporte-clinica-pc-${hoyLocal()}`;

// Solo lleva las hojas con contenido
export function exportarExcel(reporte) {
  const { titulo, encabezado, indicadores, conteos, columnas, detalle } =
    reporte;
  const hojas = [];
  if (indicadores.length || conteos.length) {
    const filas = [[titulo], ...encabezado];
    if (indicadores.length) filas.push([], ...indicadores);
    for (const { titulo: dimension, conteo } of conteos)
      filas.push(
        [],
        [dimension, "Cantidad"],
        ...conteo.map(({ valor, cantidad }) => [valor, cantidad]),
      );
    hojas.push({ nombre: "Resumen", filas, anchos: [32, 40] });
  }
  if (columnas.length)
    hojas.push({
      nombre: "Detalle",
      filas: [columnas.map((c) => c.titulo), ...detalle],
      anchos: columnas.map((c) => c.ancho),
    });
  return descargarLibroXlsx(hojas, `${nombreArchivoReporte()}.xlsx`);
}
