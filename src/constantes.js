// Ids de los roles del sistema (los 3 del diagrama de clases + administrador)
export const ROLES = {
  ADMIN: "admin",
  ENCARGADO: "encargado",
  RECEPCIONISTA: "recepcionista",
  TECNICO: "tecnico",
};

// Permisos que el administrador asigna a cada rol (y puede ajustar por usuario)
export const PERMISOS = {
  GESTIONAR_USUARIOS: "gestionarUsuarios",
  GESTIONAR_ROLES: "gestionarRoles",
  // Los propietarios no tienen sede: este permiso vale para todos
  GESTIONAR_PROPIETARIOS: "gestionarPropietarios",
  // Los permisos de clínicas, checklists, reportes y retroalimentación tienen
  // dos alcances: todas las sedes, o solo la sede del usuario (sufijo _SEDE)
  CREAR_CLINICAS: "crearClinicas",
  CREAR_CLINICAS_SEDE: "crearClinicasSede",
  EDITAR_CHECKLISTS: "editarChecklists",
  EDITAR_CHECKLISTS_SEDE: "editarChecklistsSede",
  VER_TODAS_FICHAS: "verTodasFichas",
  VER_TODAS_FICHAS_SEDE: "verTodasFichasSede",
  VER_REPORTES: "verReportes",
  VER_REPORTES_SEDE: "verReportesSede",
  VER_RETROALIMENTACION: "verRetroalimentacion",
  VER_RETROALIMENTACION_SEDE: "verRetroalimentacionSede",
  RECEPCIONAR: "recepcionar",
  REVISAR_EQUIPOS: "revisarEquipos",
  GENERAR_QR: "generarQr",
};

export const ETIQUETA_PERMISO = {
  gestionarUsuarios: "Gestionar usuarios y permisos",
  gestionarRoles: "Crear y editar roles",
  gestionarPropietarios: "Ver, corregir y eliminar datos de propietarios",
  crearClinicas: "Crear y editar clínicas de todas las sedes",
  crearClinicasSede: "Crear y editar clínicas de su sede",
  editarChecklists: "Editar checklists de todas las sedes",
  editarChecklistsSede: "Editar checklists de su sede",
  verTodasFichas: "Ver todas las fichas de todas las sedes",
  verTodasFichasSede: "Ver todas las fichas de su sede",
  verReportes: "Ver reportes de todas las sedes",
  verReportesSede: "Ver reportes de su sede",
  verRetroalimentacion: "Ver retroalimentación de todas las sedes",
  verRetroalimentacionSede: "Ver retroalimentación de su sede",
  recepcionar: "Recepcionar equipos",
  revisarEquipos: "Revisar equipos",
  generarQr: "Generar QR de inscripción",
};

// Categorías del menú lateral y de las casillas de permisos
export const GRUPOS = {
  CLINICAS: "Gestión de clínicas",
  ATENCION: "Atención",
  ANALISIS: "Análisis",
  ADMINISTRACION: "Administración",
};

// Permisos por categoría, en el orden en que se muestran. Las casillas salen
// de esta lista: un permiso nuevo debe agregarse aquí para poder asignarse.
// Los pares todas las sedes / su sede van juntos y en posición impar para
// compartir fila en dos columnas.
export const GRUPOS_PERMISOS = [
  {
    grupo: GRUPOS.CLINICAS,
    permisos: [
      PERMISOS.CREAR_CLINICAS,
      PERMISOS.CREAR_CLINICAS_SEDE,
      PERMISOS.EDITAR_CHECKLISTS,
      PERMISOS.EDITAR_CHECKLISTS_SEDE,
    ],
  },
  {
    grupo: GRUPOS.ATENCION,
    permisos: [
      PERMISOS.RECEPCIONAR,
      PERMISOS.GENERAR_QR,
      PERMISOS.VER_TODAS_FICHAS,
      PERMISOS.VER_TODAS_FICHAS_SEDE,
      PERMISOS.REVISAR_EQUIPOS,
    ],
  },
  {
    grupo: GRUPOS.ANALISIS,
    permisos: [
      PERMISOS.VER_REPORTES,
      PERMISOS.VER_REPORTES_SEDE,
      PERMISOS.VER_RETROALIMENTACION,
      PERMISOS.VER_RETROALIMENTACION_SEDE,
    ],
  },
  {
    grupo: GRUPOS.ADMINISTRACION,
    permisos: [
      PERMISOS.GESTIONAR_USUARIOS,
      PERMISOS.GESTIONAR_ROLES,
      PERMISOS.GESTIONAR_PROPIETARIOS,
    ],
  },
];

// Comunas de la Región del Biobío (33)
export const COMUNAS_BIOBIO = [
  "Alto Biobío",
  "Antuco",
  "Arauco",
  "Cabrero",
  "Cañete",
  "Chiguayante",
  "Concepción",
  "Contulmo",
  "Coronel",
  "Curanilahue",
  "Florida",
  "Hualpén",
  "Hualqui",
  "Laja",
  "Lebu",
  "Los Álamos",
  "Los Ángeles",
  "Lota",
  "Mulchén",
  "Nacimiento",
  "Negrete",
  "Penco",
  "Quilaco",
  "Quilleco",
  "San Pedro de la Paz",
  "San Rosendo",
  "Santa Bárbara",
  "Santa Juana",
  "Talcahuano",
  "Tirúa",
  "Tomé",
  "Tucapel",
  "Yumbel",
];

// Sedes de INACAP donde se realiza la Clínica del PC. Las clínicas y los
// usuarios eligen de esta lista, así los nombres siempre coinciden.
export const SEDES = ["Sede San Pedro de la Paz", "Sede Los Ángeles"];

// Siglas para mostrar la sede donde hay poco espacio
export const SIGLA_SEDE = {
  "Sede San Pedro de la Paz": "SP",
  "Sede Los Ángeles": "LA",
};

// Permisos que el rol Administrador nunca puede perder (evita quedar sin acceso)
export const PERMISOS_FIJOS_ADMIN = ["gestionarUsuarios", "gestionarRoles"];

// Roles con los que parte el sistema. Se copian a datos.roles, donde el
// administrador puede editarlos, renombrarlos o eliminarlos como cualquier otro.
export const ROLES_BASE = [
  {
    id: "admin",
    nombre: "Administrador de sistema",
    // Acceso a todo, también a los permisos que se agreguen más adelante
    permisos: Object.values(PERMISOS),
  },
  {
    id: "encargado",
    nombre: "Encargado de clínica",
    permisos: [
      "crearClinicasSede",
      "editarChecklistsSede",
      "verTodasFichasSede",
      "verReportesSede",
      "verRetroalimentacionSede",
      "generarQr",
    ],
  },
  {
    id: "recepcionista",
    nombre: "Servicio al cliente",
    permisos: ["recepcionar", "generarQr"],
  },
  {
    id: "tecnico",
    nombre: "Técnico",
    permisos: ["revisarEquipos"],
  },
];

// Copia limpia de los roles base (para los datos iniciales y la migración)
export const copiarRolesBase = () =>
  ROLES_BASE.map((r) => ({ ...r, permisos: [...r.permisos] }));

// Resultado "no aplica" de un ítem del checklist
export const NO_APLICA = "na";

export const ESTADO_CIERRE_ANTICIPADO = "Cierre anticipado";
export const ESTADO_POR_REASIGNAR = "Por reasignar";

export const ESTADO_EN_REPARACION = "En reparación";
export const ESTADO_LISTO = "Listo";
export const ESTADO_ENTREGADO = "Entregado"; // desde Listo o Cierre anticipado
export const ESTADO_NO_RETIRADO = "No retirado"; // ídem, si el dueño nunca vino

export const ESTADOS_FICHA = [
  "Recibido",
  "En reparación",
  "Listo",
  "Cierre anticipado",
  "Por reasignar",
  "Entregado",
  "No retirado",
];

export const SERVICIOS = ["Mantención lógica", "Mantención física", "Formateo"];

// Moldes de los checklists de servicio. Cada clínica tiene su propia copia
// (servicioBase: true). Su nombre es el del servicio, así que la ficha parte
// con él cuando el propietario elige el servicio al inscribirse. No se pueden
// eliminar (sus ítems sí se editan). Los checklists adicionales usan su
// propio nombre como servicio.
export const PLANTILLAS_SERVICIO = [
  {
    id: "pl-logica",
    nombre: "Mantención lógica",
    items: [
      { id: "lg1", texto: "Revisión del arranque y rendimiento del sistema" },
      { id: "lg2", texto: "Desinstalación de programas innecesarios" },
      { id: "lg3", texto: "Limpieza de archivos temporales" },
      { id: "lg4", texto: "Análisis antivirus y antimalware" },
      { id: "lg5", texto: "Actualizaciones del sistema operativo" },
      { id: "lg6", texto: "Estado del disco sin errores (SMART)" },
    ],
  },
  {
    id: "pl-fisica",
    nombre: "Mantención física",
    items: [
      { id: "fs1", texto: "Enciende correctamente" },
      { id: "fs2", texto: "Limpieza interna de polvo" },
      { id: "fs3", texto: "Cambio de pasta térmica" },
      { id: "fs4", texto: "Ventiladores funcionan sin ruido" },
      { id: "fs5", texto: "Conectores y puertos en buen estado" },
      { id: "fs6", texto: "Pantalla, teclado y mouse/touchpad funcionan" },
    ],
  },
  {
    id: "pl-formateo",
    nombre: "Formateo",
    items: [
      { id: "fm1", texto: "Respaldo de archivos confirmado con el propietario" },
      { id: "fm2", texto: "Instalación del sistema operativo" },
      { id: "fm3", texto: "Instalación de controladores" },
      { id: "fm4", texto: "Actualizaciones del sistema" },
      { id: "fm5", texto: "Programas básicos instalados" },
      { id: "fm6", texto: "Verificación de arranque y conexión a red" },
    ],
  },
];

export const IDS_PLANTILLAS_SERVICIO = PLANTILLAS_SERVICIO.map((p) => p.id);

// Copias de los 3 checklists de servicio para una clínica
export const plantillasBaseDe = (clinicaId) =>
  PLANTILLAS_SERVICIO.map((p) => ({
    ...p,
    id: `${p.id}-${clinicaId}`,
    clinicaId,
    servicioBase: true,
    items: p.items.map((i) => ({ ...i })),
  }));

// Una ficha en estos estados ya terminó su atención
export const ESTADOS_CERRADOS = [ESTADO_ENTREGADO, ESTADO_NO_RETIRADO];

// El estado avanza solo: "Recibido" al crear la ficha, "En reparación" al guardar
// los datos técnicos y "Listo" cuando el técnico cierra la ficha. Desde "Listo" o
// "Cierre anticipado" el técnico puede reabrirla mientras no entregue el equipo

// Estados en los que los técnicos están trabajando en la ficha
export const ESTADOS_EN_TRABAJO = ["Recibido", "En reparación"];
