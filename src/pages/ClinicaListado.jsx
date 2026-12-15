import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { useApp } from "../store.jsx";
import { PERMISOS } from "../constantes.js";
import { nombreClinica, resumenClinica } from "../lib/clinicas.js";
import { fechaLocal, formatearFecha } from "../lib/fechas.js";
import { posicionEstado } from "../lib/fichas.js";
import { ordenarFilas } from "../lib/orden.js";
import { puede } from "../lib/permisos.js";
import { nombreRol } from "../lib/roles.js";
import { enmascararRut, limpiarRut } from "../lib/rut.js";
import { puedeClinica } from "../lib/sedes.js";
import {
  comunaYSector,
  mostrarTelefono,
  nombreCompleto,
  normalizar,
} from "../lib/texto.js";
import { useParametrosUrl } from "../lib/useParametrosUrl.js";
import BarraFiltros from "../components/ui/BarraFiltros.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EnlaceVolver from "../components/ui/EnlaceVolver.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Insignia from "../components/ui/Insignia.jsx";
import Tabla, { DatoSecundario } from "../components/ui/Tabla.jsx";
import Total from "../components/ui/Total.jsx";
import {
  IconoClinicas,
  IconoFichas,
  IconoMonitor,
  IconoUsuarios,
} from "../components/ui/iconos.jsx";

const SIN_PROPIETARIO = "Sin propietario registrado";

const unir = (...partes) => partes.filter(Boolean).join(" · ");
const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const pendiente = (texto) =>
  texto || <span className="text-slate-500">Pendiente</span>;

const nombrePropietario = (datos, equipo) => {
  const p = datos.propietarios.find((x) => x.id === equipo?.propietarioId);
  return p ? nombreCompleto(p) : SIN_PROPIETARIO;
};

// Columna con una cantidad
const columnaNumero = (id, titulo, desde) => ({
  id,
  titulo,
  desde,
  className: "whitespace-nowrap tabular-nums",
  valor: (fila) => fila[id],
  celda: (fila) => fila[id],
});

// --- Columnas de cada listado ---

const COLUMNAS_FICHAS = [
  {
    id: "ficha",
    titulo: "Ficha",
    desde: "md",
    className: "whitespace-nowrap tabular-nums",
    valor: (f) => f.numero,
    celda: (f) => f.numero,
  },
  {
    id: "equipo",
    titulo: "Equipo",
    principal: true,
    valor: (f) => f.equipo,
    celda: (f) => (
      <>
        {f.equipo}
        <DatoSecundario hasta="md">
          {f.numero} · {f.propietario}
        </DatoSecundario>
        <DatoSecundario hasta="lg">{formatearFecha(f.fecha)}</DatoSecundario>
      </>
    ),
  },
  {
    id: "propietario",
    titulo: "Propietario",
    desde: "md",
    valor: (f) => f.propietario,
    celda: (f) => f.propietario,
  },
  {
    id: "tecnicos",
    titulo: "Técnicos",
    desde: "xl",
    valor: (f) => f.tecnicos,
    celda: (f) =>
      f.tecnicos || <span className="text-slate-500">Sin asignar</span>,
  },
  {
    id: "recepcion",
    titulo: "Recepción",
    desde: "lg",
    className: "whitespace-nowrap tabular-nums",
    valor: (f) => f.creada,
    celda: (f) => formatearFecha(f.fecha),
  },
  {
    id: "estado",
    titulo: "Estado",
    valor: (f) => posicionEstado(f.estado),
    celda: (f) => <Insignia estado={f.estado} />,
  },
];

const COLUMNAS_PARTICIPANTES = [
  {
    id: "nombre",
    titulo: "Nombre",
    principal: true,
    valor: (p) => p.nombre,
    celda: (p) => (
      <>
        {p.nombre}
        <DatoSecundario>{p.correo}</DatoSecundario>
        <DatoSecundario hasta="md">{p.rol}</DatoSecundario>
        <DatoSecundario hasta="lg">
          {contar(p.recepciones, "recepción", "recepciones")} ·{" "}
          {contar(p.revisiones, "revisión", "revisiones")}
        </DatoSecundario>
      </>
    ),
  },
  {
    id: "rol",
    titulo: "Rol",
    desde: "md",
    valor: (p) => p.rol,
    celda: (p) => p.rol,
  },
  columnaNumero("recepciones", "Recepciones", "lg"),
  columnaNumero("revisiones", "Revisiones", "lg"),
  columnaNumero("fichas", "Fichas"),
];

const COLUMNAS_PROPIETARIOS = [
  {
    id: "nombre",
    titulo: "Nombre",
    principal: true,
    valor: (p) => p.nombre,
    celda: (p) => (
      <>
        {p.nombre}
        <DatoSecundario hasta="md">RUT {p.rut}</DatoSecundario>
        <DatoSecundario hasta="lg">{p.correo}</DatoSecundario>
        <DatoSecundario hasta="lg">{p.telefono}</DatoSecundario>
        <DatoSecundario hasta="xl">{p.comuna}</DatoSecundario>
      </>
    ),
  },
  {
    // Sin orden: el RUT se muestra enmascarado
    id: "rut",
    titulo: "RUT",
    desde: "md",
    className: "whitespace-nowrap tabular-nums",
    celda: (p) => p.rut,
  },
  {
    id: "correo",
    titulo: "Correo",
    desde: "lg",
    valor: (p) => p.correo,
    celda: (p) => p.correo,
  },
  {
    id: "telefono",
    titulo: "Teléfono",
    desde: "lg",
    className: "whitespace-nowrap tabular-nums",
    celda: (p) => p.telefono,
  },
  {
    id: "comuna",
    titulo: "Comuna y sector",
    desde: "xl",
    valor: (p) => p.comuna,
    celda: (p) => p.comuna,
  },
  columnaNumero("equipos", "Equipos"),
];

// Un equipo puede tener varias fichas en la clínica: el enlace va en cada una
const columnasEquipos = (verFichas, volver) => [
  {
    id: "numero",
    titulo: "N° equipo",
    principal: true,
    valor: (e) => e.numero,
    celda: (e) => (
      <>
        {e.numero}
        <DatoSecundario hasta="md">
          {unir(e.tipo, e.modelo)}
        </DatoSecundario>
        <DatoSecundario hasta="lg">{e.propietario}</DatoSecundario>
        {e.serie && (
          <DatoSecundario hasta="xl">Serie {e.serie}</DatoSecundario>
        )}
      </>
    ),
  },
  {
    id: "tipo",
    titulo: "Tipo",
    desde: "md",
    valor: (e) => e.tipo,
    celda: (e) => e.tipo,
  },
  {
    id: "modelo",
    titulo: "Marca y modelo",
    desde: "md",
    valor: (e) => e.modelo,
    celda: (e) => pendiente(e.modelo),
  },
  {
    id: "serie",
    titulo: "N° de serie",
    desde: "xl",
    valor: (e) => e.serie,
    celda: (e) => pendiente(e.serie),
  },
  {
    id: "propietario",
    titulo: "Propietario",
    desde: "lg",
    valor: (e) => e.propietario,
    celda: (e) => e.propietario,
  },
  {
    id: "fichas",
    titulo: "Fichas",
    celda: (e) => (
      <ul className="space-y-1.5">
        {e.fichas.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {verFichas ? (
              <Link
                to={`/fichas/${f.id}`}
                state={{ volver }}
                className="whitespace-nowrap font-semibold tabular-nums text-inacap-oscuro underline decoration-inacap/40 underline-offset-2 hover:decoration-inacap"
              >
                {f.numero}
              </Link>
            ) : (
              <span className="whitespace-nowrap font-semibold tabular-nums">
                {f.numero}
              </span>
            )}
            <Insignia estado={f.estado} />
          </li>
        ))}
      </ul>
    ),
  },
];

// --- Filas de cada listado. "buscar" reúne los textos del buscador ---

const filasFichas = (datos, { fichas }) =>
  fichas
    .map((f) => {
      const equipo = datos.equipos.find((e) => e.id === f.equipoId);
      const fila = {
        id: f.id,
        numero: f.numero,
        estado: f.estado,
        creada: f.creada,
        fecha: fechaLocal(f.creada),
        equipo:
          unir(equipo?.tipo, equipo?.marca, equipo?.modelo) ||
          "Equipo no disponible",
        propietario: nombrePropietario(datos, equipo),
        tecnicos: (f.tecnicosIds ?? [])
          .map(
            (id) =>
              datos.usuarios.find((u) => u.id === id)?.nombre ??
              "Usuario no disponible",
          )
          .join(", "),
      };
      return {
        ...fila,
        buscar: [
          fila.numero,
          equipo?.numeroEquipo,
          fila.equipo,
          equipo?.numeroSerie,
          fila.propietario,
          fila.tecnicos,
          fila.estado,
        ],
      };
    })
    .sort(
      (a, b) =>
        posicionEstado(a.estado) - posicionEstado(b.estado) ||
        b.creada.localeCompare(a.creada),
    );

const filasParticipantes = (datos, { participantes }) =>
  participantes
    .map(({ usuario: u, fichas, recepciones, revisiones }) => {
      const rol = nombreRol(datos, u.rol);
      return {
        id: u.id,
        nombre: u.nombre,
        correo: u.correo,
        rol,
        fichas,
        recepciones,
        revisiones,
        buscar: [u.nombre, u.correo, rol],
      };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

const filasPropietarios = (_datos, { propietarios, equipos }) =>
  propietarios
    .map((p) => ({
      id: p.id,
      nombre: nombreCompleto(p),
      rut: enmascararRut(p.rut),
      correo: p.correo,
      telefono: mostrarTelefono(p.telefono),
      comuna: comunaYSector(p),
      equipos: equipos.filter((e) => e.propietarioId === p.id).length,
      buscar: [
        nombreCompleto(p),
        p.correo,
        p.comuna,
        p.sector,
        p.telefono,
        mostrarTelefono(p.telefono),
      ],
      buscarRut: limpiarRut(p.rut),
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

const filasEquipos = (datos, { equipos, fichas }) =>
  equipos
    .map((e) => {
      const propietario = nombrePropietario(datos, e);
      return {
        id: e.id,
        numero: e.numeroEquipo,
        tipo: e.tipo,
        modelo: [e.marca, e.modelo].filter(Boolean).join(" "),
        serie: e.numeroSerie,
        propietario,
        fichas: fichas.filter((f) => f.equipoId === e.id),
        buscar: [
          e.numeroEquipo,
          e.tipo,
          [e.marca, e.modelo].filter(Boolean).join(" "),
          e.numeroSerie,
          propietario,
        ],
      };
    })
    .sort((a, b) => a.numero.localeCompare(b.numero));

// La clave es el final de la URL: /clinicas/:clinicaId/fichas
const LISTADOS = {
  fichas: {
    titulo: "Fichas",
    uno: "ficha",
    varios: "fichas",
    Icono: IconoFichas,
    busqueda: "Ficha, equipo, serie, propietario, técnico o estado",
    vacio: "Aparecerán cuando se reciba el primer equipo.",
    filas: filasFichas,
    columnas: () => COLUMNAS_FICHAS,
    enlace: ({ verFichas }) => verFichas && ((f) => `/fichas/${f.id}`),
  },
  participantes: {
    titulo: "Participantes",
    uno: "participante",
    varios: "participantes",
    Icono: IconoUsuarios,
    busqueda: "Nombre, correo o rol",
    vacio:
      "Aquí aparecen quienes recepcionaron o revisaron equipos, desde la primera ficha.",
    filas: filasParticipantes,
    columnas: () => COLUMNAS_PARTICIPANTES,
    enlace: ({ verUsuarios }) => verUsuarios && ((u) => `/usuarios/${u.id}`),
  },
  propietarios: {
    titulo: "Propietarios",
    uno: "propietario",
    varios: "propietarios",
    Icono: IconoUsuarios,
    busqueda: "Nombre, RUT, correo, teléfono, comuna o sector",
    vacio: "Aparecerán cuando se cree la primera ficha.",
    filas: filasPropietarios,
    columnas: () => COLUMNAS_PROPIETARIOS,
  },
  equipos: {
    titulo: "Equipos",
    uno: "equipo",
    varios: "equipos",
    Icono: IconoMonitor,
    busqueda: "N° de equipo, tipo, marca, serie o propietario",
    vacio: "Aparecerán cuando se cree la primera ficha.",
    filas: filasEquipos,
    columnas: ({ verFichas, volver }) => columnasEquipos(verFichas, volver),
  },
};

// Detalle en tabla de cada recuadro de la clínica
export default function ClinicaListado() {
  const { clinicaId, listado } = useParams();
  const { datos, usuario } = useApp();
  const { pathname, search } = useLocation();
  const [{ texto, orden }, cambiar] = useParametrosUrl({ texto: "", orden: "" });

  // Una clínica de otra sede (sin el permiso de todas las sedes) se trata
  // como no encontrada
  const clinica = datos.clinicas.find((c) => c.id === clinicaId);
  if (!puedeClinica(usuario, clinica, "clinicas")) {
    return (
      <div className="mx-auto max-w-xl">
        <EstadoVacio
          icono={<IconoClinicas className="h-6 w-6" />}
          titulo="Clínica no encontrada"
          descripcion="Puede que el enlace sea incorrecto o que la clínica ya no exista."
          accion={
            <Boton as={Link} to="/clinicas">
              Volver a clínicas
            </Boton>
          }
        />
      </div>
    );
  }
  if (!Object.hasOwn(LISTADOS, listado))
    return <Navigate to={`/clinicas/${clinica.id}`} replace />;

  const config = LISTADOS[listado];
  const { titulo, uno, varios, Icono } = config;
  // Solo se enlaza a las páginas que el usuario puede abrir
  const contexto = {
    verFichas: puedeClinica(usuario, clinica, "fichas"),
    verUsuarios: puede(usuario, PERMISOS.GESTIONAR_USUARIOS),
    volver: pathname + search,
  };
  const columnas = config.columnas(contexto);
  const filas = config.filas(datos, resumenClinica(datos, clinica));

  const q = normalizar(texto.trim());
  const qRut = limpiarRut(texto);
  const visibles = filas.filter(
    (f) =>
      !q ||
      f.buscar.some((t) => normalizar(t).includes(q)) ||
      (qRut.length >= 3 && f.buscarRut?.includes(qRut)),
  );
  const limpiar = () => cambiar({ texto: "" });

  return (
    <div className="space-y-6">
      <EnlaceVolver a={`/clinicas/${clinica.id}`}>
        Volver a la clínica
      </EnlaceVolver>
      <Encabezado
        eyebrow={nombreClinica(clinica)}
        titulo={titulo}
        descripcion={
          <Total
            visibles={visibles.length}
            total={filas.length}
            uno={uno}
            varios={varios}
          />
        }
      />

      <section aria-label={`Listado de ${varios}`} className="space-y-4">
        {filas.length > 0 && (
          <BarraFiltros
            compacta
            hayFiltros={Boolean(texto)}
            onLimpiar={limpiar}
          >
            <Campo
              etiqueta={`Buscar ${varios}`}
              etiquetaOculta
              type="search"
              placeholder={config.busqueda}
              value={texto}
              onChange={(e) => cambiar({ texto: e.target.value })}
              autoComplete="off"
            />
          </BarraFiltros>
        )}

        {filas.length === 0 ? (
          <EstadoVacio
            icono={<Icono className="h-6 w-6" />}
            titulo={`Esta clínica aún no tiene ${varios}`}
            descripcion={config.vacio}
          />
        ) : visibles.length === 0 ? (
          <EstadoVacio
            icono={<Icono className="h-6 w-6" />}
            titulo={`No hay ${varios} que coincidan`}
            descripcion="Prueba con otra búsqueda."
            accion={
              <Boton variante="secundario" onClick={limpiar}>
                Limpiar búsqueda
              </Boton>
            }
          />
        ) : (
          <Tabla
            titulo={`${titulo} de ${nombreClinica(clinica)}`}
            columnas={columnas}
            filas={ordenarFilas(visibles, columnas, orden)}
            orden={orden}
            onOrdenar={(v) => cambiar({ orden: v })}
            enlaceFila={config.enlace?.(contexto) || undefined}
          />
        )}
      </section>
    </div>
  );
}
