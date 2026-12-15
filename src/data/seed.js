import {
  PLANTILLAS_SERVICIO,
  ROLES_BASE,
  copiarRolesBase,
  plantillasBaseDe,
} from "../constantes.js";
import { resumenPruebaConjunta } from "../lib/entrega.js";
import { TEXTO_EN_REPARACION, TEXTO_RUT_VERIFICADO } from "../lib/fichas.js";
import {
  FUNCIONA,
  PRUEBAS,
  resumenVerificacion,
} from "../lib/verificaciones.js";

const PLANTILLA = Object.fromEntries(PLANTILLAS_SERVICIO.map((p) => [p.id, p]));

// Servicios de una ficha de ejemplo: por cada uno, [checklist base, resultados
// de sus ítems, observaciones por ítem opcionales]. Los ids apuntan a la copia
// del checklist en la clínica.
const serviciosDe = (clinicaId, servicios) => ({
  plantillaIds: servicios.map(([base]) => `${base}-${clinicaId}`),
  servicios: servicios.map(([base]) => PLANTILLA[base].nombre),
  checklist: servicios.flatMap(([base, resultados, notas = {}]) =>
    PLANTILLA[base].items.map((i, n) => ({
      plantillaId: `${base}-${clinicaId}`,
      itemId: i.id,
      texto: i.texto,
      ok: resultados[n],
      ...(notas[i.id] && { nota: notas[i.id] }),
    })),
  ),
});

// Observaciones que la app agrega sola (mismos textos que en lib/fichas.js)
const TEXTO_CIERRE =
  "Ficha cerrada. Se envió un correo al propietario para que retire su equipo.";
const TEXTO_ENTREGA = "Equipo entregado al propietario.";

// Verificación de ejemplo: todo funciona, salvo lo indicado en `otros`
// ({ red: ["falla", "No detecta el WiFi."] })
const verificacion = (fecha, autorId, otros = {}) => ({
  fecha,
  autorId,
  resultados: Object.fromEntries(
    PRUEBAS.map(({ id }) => {
      const [valor, nota = ""] = otros[id] ?? [FUNCIONA];
      return [id, { valor, nota }];
    }),
  ),
});

// Equipo que no enciende: nada más se puede probar
const noEnciende = (nota) => ({
  ...Object.fromEntries(PRUEBAS.map(({ id }) => [id, ["sin-probar"]])),
  enciende: ["falla", nota],
});

// Completa una ficha de ejemplo con lo que no tiene y con las observaciones que
// la app escribe sola en cada paso, en orden de fecha
const completarFicha = (ficha) => {
  const f = {
    verificacionInicial: null,
    verificacionFinal: null,
    contactos: [],
    pruebaConjunta: null,
    ...ficha,
  };
  const primerTecnico = f.tecnicosIds[0];
  const masTarde = (minutos) =>
    new Date(Date.parse(f.creada) + minutos * 60_000).toISOString();
  const automaticas = [
    [f.creada, f.recepcionistaId, TEXTO_RUT_VERIFICADO],
    f.trabajo && [masTarde(5), primerTecnico, TEXTO_EN_REPARACION],
    f.verificacionInicial && [
      f.verificacionInicial.fecha,
      f.verificacionInicial.autorId,
      resumenVerificacion("Verificación inicial", f.verificacionInicial),
    ],
    f.verificacionFinal && [
      f.verificacionFinal.fecha,
      f.verificacionFinal.autorId,
      resumenVerificacion("Verificación final", f.verificacionFinal),
    ],
    f.pruebaConjunta && [
      f.pruebaConjunta.fecha,
      f.pruebaConjunta.autorId,
      resumenPruebaConjunta(f.pruebaConjunta),
    ],
  ]
    .filter(Boolean)
    .map(([fecha, autorId, texto], n) => ({
      id: `${f.id}-auto${n}`,
      fecha,
      autorId,
      texto,
    }));
  return {
    ...f,
    observaciones: [...f.observaciones, ...automaticas].sort((a, b) =>
      a.fecha.localeCompare(b.fecha),
    ),
  };
};

const permisosBase = (id) => [
  ...ROLES_BASE.find((r) => r.id === id).permisos,
];

// Datos de demostración. Es una función para que "restablecer" siempre
// devuelva una copia limpia.
export const crearDatosIniciales = () => ({
  adminAccesoTotal: true, // sus permisos ya son todos (ver store.jsx)
  roles: copiarRolesBase(),
  usuarios: [
    {
      id: "u1",
      nombre: "Pablo Pesce",
      rut: "14.582.316-1",
      correo: "pablo@pesce.cl",
      clave: "Demo1234",
      rol: "admin",
      permisos: permisosBase("admin"),
      sede: "",
      activo: true,
    },
    {
      id: "u2",
      nombre: "Prof. German Mardones",
      rut: "13.947.205-5",
      correo: "german@mardones.cl",
      clave: "Patito123",
      rol: "encargado",
      permisos: permisosBase("encargado"),
      sede: "Sede San Pedro de la Paz",
      activo: true,
    },
    {
      id: "u3",
      nombre: "Sebastian Neira",
      rut: "20.418.637-5",
      correo: "sebastian@neira.cl",
      clave: "Demo1234",
      rol: "recepcionista",
      permisos: permisosBase("recepcionista"),
      sede: "Sede San Pedro de la Paz",
      activo: true,
    },
    {
      id: "u4",
      nombre: "Rodrigo Rodriguez",
      rut: "19.876.054-4",
      correo: "rodrigo@rodriguez.cl",
      clave: "Demo1234",
      rol: "tecnico",
      permisos: permisosBase("tecnico"),
      sede: "Sede San Pedro de la Paz",
      activo: true,
    },
    {
      id: "u5",
      nombre: "Cristian Millaqueo",
      rut: "20.731.948-1",
      correo: "cristian@millaqueo.cl",
      clave: "Demo1234",
      rol: "tecnico",
      permisos: permisosBase("tecnico"),
      sede: "Sede San Pedro de la Paz",
      activo: true,
    },
    // Equipo de la Sede Los Ángeles: solo ven las clínicas de esa sede
    {
      id: "u6",
      nombre: "Nilson Guerra",
      rut: "15.203.874-7",
      correo: "nilson@guerra.cl",
      clave: "Demo1234",
      rol: "encargado",
      permisos: permisosBase("encargado"),
      sede: "Sede Los Ángeles",
      activo: true,
    },
    {
      id: "u7",
      nombre: "Martín Riffo",
      rut: "19.342.760-K",
      correo: "martin@riffo.cl",
      clave: "Demo1234",
      rol: "recepcionista",
      permisos: permisosBase("recepcionista"),
      sede: "Sede Los Ángeles",
      activo: true,
    },
    {
      id: "u8",
      nombre: "Felipe Ruiz",
      rut: "20.954.183-1",
      correo: "felipe@ruiz.cl",
      clave: "Demo1234",
      rol: "tecnico",
      permisos: permisosBase("tecnico"),
      sede: "Sede Los Ángeles",
      activo: true,
    },
  ],
  // Cada clínica tiene sus propios checklists: los 3 de servicio y, si quiere,
  // otros adicionales (Los Ángeles agrega "Cambio de batería")
  plantillas: [
    ...plantillasBaseDe("c0"),
    ...plantillasBaseDe("c1"),
    ...plantillasBaseDe("c2"),
    {
      id: "pl-bateria-c2",
      nombre: "Cambio de batería",
      clinicaId: "c2",
      items: [
        { id: "bt1", texto: "Estado de la batería antigua registrado" },
        { id: "bt2", texto: "Batería nueva instalada" },
        { id: "bt3", texto: "Carga completa sin errores" },
      ],
    },
  ],
  clinicas: [
    {
      id: "c0",
      nombre: "Clínica del PC 2025",
      sede: "Sede San Pedro de la Paz",
      dias: ["2025-10-09"],
      cerrada: true,
      personalIds: ["u3", "u4", "u5"],
    },
    {
      id: "c1",
      nombre: "Clínica del PC 2026",
      sede: "Sede San Pedro de la Paz",
      dias: ["2026-12-01", "2026-12-02"],
      cerrada: false,
      personalIds: ["u3", "u4", "u5"],
    },
    {
      id: "c2",
      nombre: "Clínica del PC 2026",
      sede: "Sede Los Ángeles",
      dias: ["2026-12-03"],
      cerrada: false,
      personalIds: ["u7", "u8"],
    },
  ],
  // Los presenciales aceptan los términos desde el correo (pendiente)
  propietarios: [
    {
      id: "p1",
      rut: "17.345.678-6",
      nombre: "Matías",
      apellidoPaterno: "Vega",
      apellidoMaterno: "Núñez",
      correo: "matias@ejemplo.cl",
      telefono: "923456789",
      comuna: "Talcahuano",
      sector: "",
      aceptaTerminos: true,
      fechaAceptacion: "2025-10-08T15:00:00.000Z",
      origen: "QR",
      creadoEn: "2025-10-08T15:00:00.000Z",
    },
    {
      id: "p2",
      rut: "15.234.567-4",
      nombre: "Javiera",
      apellidoPaterno: "Fuentes",
      apellidoMaterno: "Lara",
      correo: "javiera@ejemplo.cl",
      telefono: "912345678",
      comuna: "Concepción",
      sector: "Barrio Norte",
      aceptaTerminos: true,
      fechaAceptacion: "2026-12-03T15:00:00.000Z",
      origen: "QR",
      creadoEn: "2026-11-24T22:10:00.000Z",
    },
    {
      id: "p3",
      rut: "13.876.542-3",
      nombre: "Carlos",
      apellidoPaterno: "Arriagada",
      apellidoMaterno: "Pino",
      correo: "carlos@ejemplo.cl",
      telefono: "978901234",
      comuna: "Coronel",
      sector: "Lagunillas",
      aceptaTerminos: true,
      fechaAceptacion: "2026-11-26T14:40:00.000Z",
      origen: "QR",
      creadoEn: "2026-11-26T14:40:00.000Z",
    },
    {
      id: "p4",
      rut: "18.234.907-0",
      nombre: "Daniela",
      apellidoPaterno: "Riquelme",
      apellidoMaterno: "Soto",
      correo: "daniela@ejemplo.cl",
      telefono: "989012345",
      comuna: "Chiguayante",
      sector: "",
      aceptaTerminos: true,
      fechaAceptacion: "2026-11-27T19:25:00.000Z",
      origen: "QR",
      creadoEn: "2026-11-27T19:25:00.000Z",
    },
    {
      id: "p5",
      rut: "19.567.890-1",
      nombre: "Tomás",
      apellidoPaterno: "Ibáñez",
      apellidoMaterno: "Silva",
      correo: "tomas@ejemplo.cl",
      telefono: "945678901",
      comuna: "San Pedro de la Paz",
      sector: "",
      aceptaTerminos: true,
      fechaAceptacion: "2026-11-30T16:20:00.000Z",
      origen: "QR",
      creadoEn: "2026-11-30T16:20:00.000Z",
    },
    {
      id: "p6",
      rut: "18.456.789-K",
      nombre: "Rosa",
      apellidoPaterno: "Muñoz",
      apellidoMaterno: "Díaz",
      correo: "rosa@ejemplo.cl",
      telefono: "934567890",
      comuna: "Hualpén",
      sector: "Peñuelas",
      aceptaTerminos: false,
      fechaAceptacion: null,
      correoTerminosEnviadoEn: "2026-12-01T12:20:00.000Z",
      origen: "presencial",
      creadoEn: "2026-12-01T12:20:00.000Z",
    },
    {
      id: "p7",
      rut: "10.562.318-6",
      nombre: "Luis",
      apellidoPaterno: "Henríquez",
      apellidoMaterno: "Parra",
      correo: "luis@ejemplo.cl",
      telefono: "990123456",
      comuna: "San Pedro de la Paz",
      sector: "Boca Sur",
      aceptaTerminos: false,
      fechaAceptacion: null,
      correoTerminosEnviadoEn: "2026-12-02T13:20:00.000Z",
      origen: "presencial",
      creadoEn: "2026-12-02T13:20:00.000Z",
    },
    // Inscritos en la Sede Los Ángeles
    {
      id: "p8",
      rut: "16.789.012-1",
      nombre: "Valentina",
      apellidoPaterno: "Cárcamo",
      apellidoMaterno: "Reyes",
      correo: "valentina@ejemplo.cl",
      telefono: "956789012",
      comuna: "Los Ángeles",
      sector: "",
      aceptaTerminos: false,
      fechaAceptacion: null,
      correoTerminosEnviadoEn: "2026-12-03T12:20:00.000Z",
      origen: "presencial",
      creadoEn: "2026-12-03T12:20:00.000Z",
    },
    {
      id: "p9",
      rut: "20.123.456-5",
      nombre: "Ignacio",
      apellidoPaterno: "Sepúlveda",
      apellidoMaterno: "Mora",
      correo: "ignacio@ejemplo.cl",
      telefono: "967890123",
      comuna: "Mulchén",
      sector: "",
      aceptaTerminos: true,
      fechaAceptacion: "2026-12-03T14:30:00.000Z",
      origen: "QR",
      creadoEn: "2026-12-03T14:30:00.000Z",
    },
  ],
  // Al crear la ficha, el problema y el servicio pasan a ella y el equipo queda
  // con ambos vacíos. La marca, el modelo y la serie los guarda el técnico
  equipos: [
    // Matías: ya pasó por la Clínica 2025, se puede recibir como reingreso
    {
      id: "e1",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p1",
      tipo: "PC de escritorio",
      marca: "Dell",
      modelo: "OptiPlex 3050",
      numeroSerie: "DL3050-7731",
      numeroEquipo: "EQ-001",
      problema: "",
      accesorios: "Cable de poder, mouse",
      servicio: "",
      creadoEn: "2025-10-08T15:00:00.000Z",
    },
    // Javiera inscribió dos equipos juntos
    {
      id: "e2",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p2",
      tipo: "Notebook",
      marca: "Acer",
      modelo: "Aspire 5 A515",
      numeroSerie: "AC515-2094",
      numeroEquipo: "EQ-002",
      problema: "",
      accesorios: "Cargador",
      servicio: "",
      creadoEn: "2026-11-24T22:10:00.000Z",
    },
    {
      id: "e3",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p2",
      tipo: "All-in-One (AIO)",
      marca: "HP",
      modelo: "All-in-One 24-df1",
      numeroSerie: "HP24DF-8163",
      numeroEquipo: "EQ-003",
      problema: "",
      accesorios: "Cable de poder, teclado y mouse",
      servicio: "",
      creadoEn: "2026-11-24T22:10:00.000Z",
    },
    {
      id: "e4",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p3",
      tipo: "Notebook",
      marca: "Toshiba",
      modelo: "Satellite C55",
      numeroSerie: "TSC55-3307",
      numeroEquipo: "EQ-004",
      problema: "",
      accesorios: "",
      servicio: "",
      creadoEn: "2026-11-26T14:40:00.000Z",
    },
    // Daniela y Tomás: sus técnicos aún no registran los datos técnicos
    {
      id: "e5",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p4",
      tipo: "PC de escritorio",
      marca: "",
      modelo: "",
      numeroSerie: "",
      numeroEquipo: "EQ-005",
      problema: "",
      accesorios: "",
      servicio: "",
      creadoEn: "2026-11-27T19:25:00.000Z",
    },
    {
      id: "e6",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p5",
      tipo: "Notebook",
      marca: "",
      modelo: "",
      numeroSerie: "",
      numeroEquipo: "EQ-006",
      problema: "",
      accesorios: "",
      servicio: "",
      creadoEn: "2026-11-30T16:20:00.000Z",
    },
    {
      id: "e7",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p6",
      tipo: "Notebook",
      marca: "HP",
      modelo: "250 G8",
      numeroSerie: "HP250-5520",
      numeroEquipo: "EQ-007",
      problema: "",
      accesorios: "Cargador",
      servicio: "",
      creadoEn: "2026-12-01T12:20:00.000Z",
    },
    {
      id: "e8",
      sede: "Sede San Pedro de la Paz",
      propietarioId: "p7",
      tipo: "Notebook",
      marca: "Asus",
      modelo: "VivoBook X515",
      numeroSerie: "ASX515-6248",
      numeroEquipo: "EQ-008",
      problema: "",
      accesorios: "Cargador, bolso",
      servicio: "",
      creadoEn: "2026-12-02T13:20:00.000Z",
    },
    // Valentina (Los Ángeles): un equipo en reparación y otro recién recibido
    {
      id: "e9",
      sede: "Sede Los Ángeles",
      propietarioId: "p8",
      tipo: "Notebook",
      marca: "Lenovo",
      modelo: "IdeaPad 3",
      numeroSerie: "LN-IP3-4410",
      numeroEquipo: "EQ-009",
      problema: "",
      accesorios: "Cargador",
      servicio: "",
      creadoEn: "2026-12-03T12:20:00.000Z",
    },
    {
      id: "e10",
      sede: "Sede Los Ángeles",
      propietarioId: "p8",
      tipo: "PC de escritorio",
      marca: "",
      modelo: "",
      numeroSerie: "",
      numeroEquipo: "EQ-010",
      problema: "",
      accesorios: "",
      servicio: "",
      creadoEn: "2026-12-03T12:20:00.000Z",
    },
    // Ignacio (Los Ángeles): recién inscrito por QR, por recibir
    {
      id: "e11",
      sede: "Sede Los Ángeles",
      propietarioId: "p9",
      tipo: "PC de escritorio",
      marca: "",
      modelo: "",
      numeroSerie: "",
      numeroEquipo: "EQ-011",
      problema: "Se reinicia solo después de un rato.",
      accesorios: "",
      servicio: "Mantención física",
      creadoEn: "2026-12-03T14:30:00.000Z",
    },
    // Javiera también se inscribió en Los Ángeles: esta atención es de esa
    // sede, mientras sus otros equipos siguen en San Pedro de la Paz
    {
      id: "e12",
      sede: "Sede Los Ángeles",
      propietarioId: "p2",
      tipo: "Notebook",
      marca: "",
      modelo: "",
      numeroSerie: "",
      numeroEquipo: "EQ-012",
      problema: "La batería no carga.",
      accesorios: "",
      servicio: "",
      creadoEn: "2026-12-03T15:00:00.000Z",
    },
  ],
  // Un ejemplo de cada estado, tal como los deja la app: hasta guardar los datos
  // técnicos la ficha sigue en "Recibido" y sin ítems revisados, y solo se cierra
  // con el checklist completo. "diagnostico" es el problema que contó el
  // propietario. Las horas están en UTC (Chile: tres horas menos)
  fichas: [
    // Entregada en la clínica anterior, con la encuesta respondida
    {
      id: "f1",
      numero: "FT-001",
      clinicaId: "c0",
      equipoId: "e1",
      recepcionistaId: "u3",
      tecnicosIds: ["u4", "u5"],
      diagnostico: "No enciende. Al apretar el botón no pasa nada.",
      trabajo: "Reemplazar fuente de poder y probar arranque.",
      estado: "Entregado",
      ...serviciosDe("c0", [
        [
          "pl-fisica",
          [true, true, true, true, true, false],
          { fs6: "El mouse USB no responde." },
        ],
      ]),
      observaciones: [
        {
          id: "o1",
          fecha: "2025-10-09T15:30:00.000Z",
          autorId: "u4",
          texto: "Se reemplazó la fuente de poder. El equipo enciende.",
        },
        {
          id: "o2",
          fecha: "2025-10-09T18:10:00.000Z",
          autorId: "u5",
          texto: "El mouse USB no responde; se recomienda cambiarlo.",
        },
        {
          id: "o3",
          fecha: "2025-10-09T18:30:00.000Z",
          autorId: "u4",
          texto: TEXTO_CIERRE,
        },
        {
          id: "o4",
          fecha: "2025-10-09T19:40:00.000Z",
          autorId: "u4",
          texto: TEXTO_ENTREGA,
        },
      ],
      // Lo que verá el propietario en la encuesta al retirar su equipo
      anotaciones: [
        {
          id: "a1",
          fecha: "2025-10-09T18:20:00.000Z",
          autorId: "u5",
          texto: "El mouse USB no funciona: le recomendamos reemplazarlo.",
        },
        {
          id: "a2",
          fecha: "2025-10-09T18:25:00.000Z",
          autorId: "u4",
          texto:
            "Conecte el equipo a una regleta con protección contra sobrecargas para cuidar la nueva fuente de poder.",
        },
      ],
      creada: "2025-10-09T13:15:00.000Z",
      verificacionInicial: verificacion(
        "2025-10-09T13:30:00.000Z",
        "u4",
        noEnciende("No responde al botón de encendido."),
      ),
      verificacionFinal: verificacion("2025-10-09T18:15:00.000Z", "u4", {
        teclado: ["falla", "El mouse USB no responde."],
      }),
      contactos: [
        {
          id: "ct1",
          fecha: "2025-10-09T18:45:00.000Z",
          autorId: "u4",
          medio: "telefono",
          resultado: "contactado",
          nota: "Viene durante la tarde.",
        },
      ],
      pruebaConjunta: {
        fecha: "2025-10-09T19:35:00.000Z",
        autorId: "u4",
        resultado: "conforme",
        comentario: "",
      },
      cerrada: "2025-10-09T19:40:00.000Z",
      tokenEncuesta: "7f3c2a9e-4b1d-4e8a-9c55-2d6f0b8e1a47",
    },
    // En reparación, con el checklist recién empezado
    {
      id: "f2",
      numero: "FT-002",
      clinicaId: "c1",
      equipoId: "e7",
      recepcionistaId: "u3",
      tecnicosIds: ["u4"],
      diagnostico: "Se demora mucho en prender y en abrir los programas.",
      trabajo: "Revisar disco y limpiar programas de inicio.",
      estado: "En reparación",
      ...serviciosDe("c1", [
        ["pl-logica", [true, null, null, null, null, null]],
      ]),
      observaciones: [],
      anotaciones: [],
      creada: "2026-12-01T12:35:00.000Z",
      verificacionInicial: verificacion("2026-12-01T12:50:00.000Z", "u4"),
      cerrada: null,
    },
    // En reparación, con una falla anotada en un ítem
    {
      id: "f3",
      numero: "FT-003",
      clinicaId: "c1",
      equipoId: "e2",
      recepcionistaId: "u3",
      tecnicosIds: ["u4"],
      diagnostico: "Prende, pero la pantalla se queda en negro.",
      trabajo: "Revisar pantalla y reemplazar cable flex si es necesario.",
      estado: "En reparación",
      ...serviciosDe("c1", [
        [
          "pl-fisica",
          [true, true, null, null, true, false],
          { fs6: "La pantalla queda en negro; con un monitor externo da imagen." },
        ],
      ]),
      observaciones: [
        {
          id: "o5",
          fecha: "2026-12-01T14:40:00.000Z",
          autorId: "u4",
          texto: "Da imagen en un monitor externo: se revisará el cable flex.",
        },
      ],
      anotaciones: [],
      creada: "2026-12-01T13:10:00.000Z",
      verificacionInicial: verificacion("2026-12-01T13:30:00.000Z", "u4", {
        pantalla: ["falla", "Queda en negro después de prender."],
      }),
      cerrada: null,
    },
    // Lista para la entrega, con dos servicios y una pareja de técnicos
    {
      id: "f4",
      numero: "FT-004",
      clinicaId: "c1",
      equipoId: "e3",
      recepcionistaId: "u3",
      tecnicosIds: ["u4", "u5"],
      diagnostico: "Está lento y el ventilador suena muy fuerte.",
      trabajo: "Limpieza interna, cambio de pasta térmica y optimización.",
      estado: "Listo",
      ...serviciosDe("c1", [
        ["pl-fisica", [true, true, true, true, true, true]],
        ["pl-logica", [true, true, true, true, true, true]],
      ]),
      observaciones: [
        {
          id: "o6",
          fecha: "2026-12-01T19:15:00.000Z",
          autorId: "u5",
          texto: TEXTO_CIERRE,
        },
      ],
      anotaciones: [
        {
          id: "a3",
          fecha: "2026-12-01T19:05:00.000Z",
          autorId: "u5",
          texto:
            "Deje espacio libre detrás del equipo para que el ventilador no se tape.",
        },
      ],
      creada: "2026-12-01T13:20:00.000Z",
      verificacionInicial: verificacion("2026-12-01T13:40:00.000Z", "u4"),
      verificacionFinal: verificacion("2026-12-01T19:00:00.000Z", "u5"),
      cerrada: null,
    },
    // Recibida. El propietario eligió "Otro": el técnico elige los checklists
    {
      id: "f5",
      numero: "FT-005",
      clinicaId: "c1",
      equipoId: "e6",
      recepcionistaId: "u3",
      tecnicosIds: ["u5"],
      diagnostico: "Salen ventanas de error y a veces se cierra todo.",
      trabajo: "",
      estado: "Recibido",
      plantillaIds: [],
      servicios: [],
      checklist: [],
      observaciones: [],
      anotaciones: [],
      creada: "2026-12-02T12:30:00.000Z",
      cerrada: null,
    },
    // Cerrada anticipadamente: el equipo no tiene reparación
    {
      id: "f6",
      numero: "FT-006",
      clinicaId: "c1",
      equipoId: "e4",
      recepcionistaId: "u3",
      tecnicosIds: ["u5"],
      diagnostico: "Se le cayó agua encima y no volvió a prender.",
      trabajo: "Desarmar, revisar daño por líquido y probar la placa madre.",
      estado: "Cierre anticipado",
      ...serviciosDe("c1", [
        [
          "pl-fisica",
          [false, true, null, null, false, null],
          {
            fs1: "No enciende con ningún cargador.",
            fs5: "Conector de carga con corrosión.",
          },
        ],
      ]),
      observaciones: [
        {
          id: "o7",
          fecha: "2026-12-02T15:45:00.000Z",
          autorId: "u5",
          texto:
            "Cierre anticipado. Motivo: La placa madre está dañada por líquido y no tiene reparación.",
        },
      ],
      anotaciones: [
        {
          id: "a4",
          fecha: "2026-12-02T15:40:00.000Z",
          autorId: "u5",
          texto:
            "El disco no parece dañado: sus archivos se podrían recuperar desde otro computador.",
        },
      ],
      creada: "2026-12-02T12:50:00.000Z",
      verificacionInicial: verificacion(
        "2026-12-02T13:10:00.000Z",
        "u5",
        noEnciende("Con daño por agua: no prende."),
      ),
      contactos: [
        {
          id: "ct2",
          fecha: "2026-12-02T16:10:00.000Z",
          autorId: "u5",
          medio: "telefono",
          resultado: "no-contesta",
          nota: "",
        },
      ],
      cerrada: null,
    },
    // Rechazada por su único técnico: espera en Recepción una nueva asignación
    {
      id: "f7",
      numero: "FT-007",
      clinicaId: "c1",
      equipoId: "e5",
      recepcionistaId: "u3",
      tecnicosIds: [],
      rechazadaPor: ["u4"],
      diagnostico: "Se apaga solo cuando lleva un rato prendido.",
      trabajo: "",
      estado: "Por reasignar",
      ...serviciosDe("c1", [
        ["pl-fisica", [null, null, null, null, null, null]],
      ]),
      observaciones: [
        {
          id: "o8",
          fecha: "2026-12-02T13:30:00.000Z",
          autorId: "u4",
          texto:
            "Rechazó la ficha. Motivo: No tengo experiencia con equipos de refrigeración líquida.",
        },
      ],
      anotaciones: [],
      creada: "2026-12-02T13:05:00.000Z",
      cerrada: null,
    },
    // Entregada, con la encuesta sin responder (para probar el QR)
    {
      id: "f8",
      numero: "FT-008",
      clinicaId: "c1",
      equipoId: "e8",
      recepcionistaId: "u3",
      tecnicosIds: ["u4", "u5"],
      diagnostico: "Quiero dejarlo como nuevo, tiene muchos virus.",
      trabajo: "Respaldo de archivos y formateo con Windows 11.",
      estado: "Entregado",
      ...serviciosDe("c1", [
        ["pl-formateo", [true, true, true, true, true, true]],
      ]),
      observaciones: [
        {
          id: "o9",
          fecha: "2026-12-02T14:15:00.000Z",
          autorId: "u5",
          texto: "Respaldo hecho en un disco externo del propietario.",
        },
        {
          id: "o10",
          fecha: "2026-12-02T18:50:00.000Z",
          autorId: "u4",
          texto: TEXTO_CIERRE,
        },
        {
          id: "o11",
          fecha: "2026-12-02T20:10:00.000Z",
          autorId: "u4",
          texto: TEXTO_ENTREGA,
        },
      ],
      anotaciones: [
        {
          id: "a5",
          fecha: "2026-12-02T18:40:00.000Z",
          autorId: "u4",
          texto:
            "Descargue programas solo desde sus páginas oficiales para evitar nuevos virus.",
        },
      ],
      creada: "2026-12-02T13:35:00.000Z",
      verificacionInicial: verificacion("2026-12-02T13:50:00.000Z", "u4"),
      verificacionFinal: verificacion("2026-12-02T18:35:00.000Z", "u4"),
      contactos: [
        {
          id: "ct3",
          fecha: "2026-12-02T18:55:00.000Z",
          autorId: "u4",
          medio: "telefono",
          resultado: "contactado",
          nota: "Pasa a buscarlo a las 17:00.",
        },
      ],
      pruebaConjunta: {
        fecha: "2026-12-02T20:05:00.000Z",
        autorId: "u4",
        resultado: "conforme",
        comentario: "",
      },
      cerrada: "2026-12-02T20:10:00.000Z",
      tokenEncuesta: "c41b8e02-93d7-4f6a-8a1e-5b7d20f9c364",
    },
    // Sede Los Ángeles: en reparación
    {
      id: "f9",
      numero: "FT-009",
      clinicaId: "c2",
      equipoId: "e9",
      recepcionistaId: "u7",
      tecnicosIds: ["u8"],
      diagnostico: "Muy lento y aparecen ventanas de publicidad.",
      trabajo: "Análisis antimalware y limpieza de programas de inicio.",
      estado: "En reparación",
      ...serviciosDe("c2", [
        ["pl-logica", [true, true, null, null, null, null]],
      ]),
      observaciones: [],
      anotaciones: [],
      creada: "2026-12-03T12:35:00.000Z",
      verificacionInicial: verificacion("2026-12-03T12:50:00.000Z", "u8"),
      cerrada: null,
    },
    // Sede Los Ángeles: recibida con el servicio que eligió la propietaria
    {
      id: "f10",
      numero: "FT-010",
      clinicaId: "c2",
      equipoId: "e10",
      recepcionistaId: "u7",
      tecnicosIds: ["u8"],
      diagnostico: "Tiene mucho polvo y se calienta.",
      trabajo: "",
      estado: "Recibido",
      ...serviciosDe("c2", [
        ["pl-fisica", [null, null, null, null, null, null]],
      ]),
      observaciones: [],
      anotaciones: [],
      creada: "2026-12-03T12:45:00.000Z",
      cerrada: null,
    },
  ].map(completarFicha),
  // Respuestas a la encuesta de satisfacción (constancia de recepción)
  retros: [
    {
      id: "r1",
      fichaId: "f1",
      fecha: "2025-10-09T20:05:00.000Z",
      nota: 5,
      conforme: true,
      comentario: "Muy buena atención, el equipo volvió a encender.",
    },
  ],
});
