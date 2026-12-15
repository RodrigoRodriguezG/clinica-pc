import { useApp } from "../store.jsx";
import { nombreClinica, nombreClinicaEnTabla } from "../lib/clinicas.js";
import {
  ESTADOS_FICHA,
  ESTADO_POR_REASIGNAR,
  PERMISOS,
} from "../constantes.js";
import { puede } from "../lib/permisos.js";
import { normalizar } from "../lib/texto.js";
import { formatearFecha, fechaLocal } from "../lib/fechas.js";
import { fichasVisibles } from "../lib/fichas.js";
import { puedeClinica, tieneAlcance } from "../lib/sedes.js";
import { ordenarFilas } from "../lib/orden.js";
import { useParametrosUrl } from "../lib/useParametrosUrl.js";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Insignia from "../components/ui/Insignia.jsx";
import Tabla, { DatoSecundario } from "../components/ui/Tabla.jsx";
import Total from "../components/ui/Total.jsx";
import BarraFiltros from "../components/ui/BarraFiltros.jsx";
import Chips from "../components/ui/Chips.jsx";
import { IconoFichas } from "../components/ui/iconos.jsx";

// Estados en los que el técnico tiene el equipo en su poder
const ESTADOS_EN_PODER = ["Recibido", "En reparación", "Listo"];
const EN_PODER = "en-poder";

const posicionEstado = (estado) => {
  const i = ESTADOS_FICHA.indexOf(estado);
  return i === -1 ? ESTADOS_FICHA.length : i;
};

const columnasFichas = ({ usuario, esTecnico, verTodas }) =>
  [
    {
      id: "ficha",
      titulo: "Ficha",
      desde: "md",
      className: "whitespace-nowrap tabular-nums",
      valor: ({ ficha }) => ficha.numero,
      celda: ({ ficha }) => ficha.numero,
    },
    {
      id: "equipo",
      titulo: "Equipo",
      principal: true,
      valor: ({ nombreEquipo }) => nombreEquipo,
      celda: ({ ficha, nombreEquipo, clinica, fecha }) => (
        <>
          {nombreEquipo}
          <DatoSecundario hasta="md">
            {ficha.numero} · {clinica}
          </DatoSecundario>
          <DatoSecundario hasta="lg">{formatearFecha(fecha)}</DatoSecundario>
          {esTecnico && !ficha.tecnicosIds.includes(usuario.id) && (
            <Insignia tono="blanco" punto={false} className="mt-1.5">
              Historial del equipo
            </Insignia>
          )}
        </>
      ),
    },
    {
      id: "clinica",
      titulo: "Clínica",
      desde: "md",
      valor: ({ clinica }) => clinica,
      celda: ({ clinica }) => clinica,
    },
    // El técnico solo ve fichas suyas o de equipos que revisó
    verTodas && {
      id: "tecnicos",
      titulo: "Técnicos",
      desde: "xl",
      valor: ({ tecnicos }) => tecnicos,
      celda: ({ tecnicos }) =>
        tecnicos || <span className="text-slate-500">Sin asignar</span>,
    },
    {
      id: "recepcion",
      titulo: "Recepción",
      desde: "lg",
      className: "whitespace-nowrap tabular-nums",
      valor: ({ ficha }) => ficha.creada,
      celda: ({ fecha }) => formatearFecha(fecha),
    },
    {
      id: "estado",
      titulo: "Estado",
      valor: ({ ficha }) => posicionEstado(ficha.estado),
      celda: ({ ficha }) => <Insignia estado={ficha.estado} />,
    },
  ].filter(Boolean);

export default function Fichas() {
  const { datos, usuario } = useApp();
  const esTecnico = puede(usuario, PERMISOS.REVISAR_EQUIPOS);
  const verTodas = tieneAlcance(usuario, "fichas");
  const visibles = fichasVisibles(datos, usuario);
  // Solo las clínicas que el usuario puede ver (su sede o todas)
  const clinicasFiltro = datos.clinicas.filter(
    (c) =>
      puedeClinica(usuario, c, "fichas") ||
      visibles.some((f) => f.clinicaId === c.id),
  );
  const soloTecnico = esTecnico && !verTodas;
  const estadoPorDefecto = soloTecnico ? EN_PODER : "";

  const [filtros, cambiarUrl] = useParametrosUrl({
    texto: "",
    estado: estadoPorDefecto,
    clinicaId: "",
    fecha: "",
    orden: "",
  });
  const limpiar = () =>
    cambiarUrl({
      texto: "",
      estado: estadoPorDefecto,
      clinicaId: "",
      fecha: "",
    });

  const cambiar = (campo) => (e) => cambiarUrl({ [campo]: e.target.value });

  const opcionesEstado = soloTecnico
    ? [
        { valor: EN_PODER, texto: "En mi poder" },
        ...ESTADOS_FICHA.filter((s) => s !== ESTADO_POR_REASIGNAR).map(
          (s) => ({ valor: s, texto: s }),
        ),
        { valor: "", texto: "Todas" },
      ]
    : [
        { valor: "", texto: "Todas" },
        ...ESTADOS_FICHA.map((s) => ({ valor: s, texto: s })),
      ];

  const q = normalizar(filtros.texto.trim());
  const lista = visibles
    .filter((f) => {
      const eq = datos.equipos.find((e) => e.id === f.equipoId);
      if (filtros.estado === EN_PODER) {
        if (
          !ESTADOS_EN_PODER.includes(f.estado) ||
          !f.tecnicosIds.includes(usuario.id)
        )
          return false;
      } else if (filtros.estado && f.estado !== filtros.estado) return false;
      if (filtros.clinicaId && f.clinicaId !== filtros.clinicaId) return false;
      if (filtros.fecha && fechaLocal(f.creada) !== filtros.fecha) return false;
      if (q) {
        const haystack = normalizar(
          [
            f.numero,
            eq?.numeroEquipo,
            eq?.marca,
            eq?.modelo,
            eq?.numeroSerie,
          ].join(" "),
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        posicionEstado(a.estado) - posicionEstado(b.estado) ||
        b.creada.localeCompare(a.creada),
    )
    .map((f) => {
      const eq = datos.equipos.find((e) => e.id === f.equipoId);
      return {
        ficha: f,
        nombreEquipo:
          [eq?.tipo, eq?.marca, eq?.modelo].filter(Boolean).join(" · ") ||
          "Equipo no disponible",
        clinica: nombreClinicaEnTabla(
          datos.clinicas.find((c) => c.id === f.clinicaId),
        ),
        tecnicos: f.tecnicosIds
          .map(
            (id) =>
              datos.usuarios.find((u) => u.id === id)?.nombre ??
              "Usuario no disponible",
          )
          .join(", "),
        fecha: fechaLocal(f.creada),
      };
    });
  const columnas = columnasFichas({ usuario, esTecnico, verTodas });

  const hayFiltros =
    filtros.texto ||
    filtros.estado !== estadoPorDefecto ||
    filtros.clinicaId ||
    filtros.fecha;

  return (
    <div className="space-y-6">
      <Encabezado
        titulo={verTodas ? "Fichas" : "Mis fichas"}
        descripcion={
          <Total
            visibles={lista.length}
            total={visibles.length}
            uno="ficha"
            varios="fichas"
          />
        }
      />

      <section aria-label="Listado de fichas" className="space-y-4">
        <BarraFiltros
          compacta
          hayFiltros={Boolean(hayFiltros)}
          onLimpiar={limpiar}
          chips={
            <Chips
              etiqueta="Filtrar por estado"
              valor={filtros.estado}
              onChange={(v) => cambiarUrl({ estado: v })}
              opciones={opcionesEstado}
            />
          }
        >
          <Campo
            etiqueta="Buscar ficha"
            etiquetaOculta
            type="search"
            placeholder="Ficha, equipo, marca o serie"
            value={filtros.texto}
            onChange={cambiar("texto")}
            autoComplete="off"
          />
          <Campo
            as="select"
            etiqueta="Filtrar por clínica"
            etiquetaOculta
            value={filtros.clinicaId}
            onChange={cambiar("clinicaId")}
          >
            <option value="">Todas las clínicas</option>
            {clinicasFiltro.map((c) => (
              <option key={c.id} value={c.id}>
                {nombreClinica(c)}
              </option>
            ))}
          </Campo>
          <Campo
            etiqueta="Fecha de recepción"
            type="date"
            value={filtros.fecha}
            onChange={cambiar("fecha")}
          />
        </BarraFiltros>

        {lista.length === 0 ? (
          <EstadoVacio
            icono={<IconoFichas className="h-6 w-6" />}
            titulo="No hay fichas que mostrar"
            descripcion={
              hayFiltros
                ? "Ninguna ficha coincide con los filtros seleccionados."
                : "Cuando se reciba un equipo aparecerá aquí con su estado y detalle."
            }
            accion={
              hayFiltros ? (
                <Boton
                  variante="secundario"
                  onClick={limpiar}
                >
                  Limpiar filtros
                </Boton>
              ) : null
            }
          />
        ) : (
          <Tabla
            titulo="Fichas"
            columnas={columnas}
            filas={ordenarFilas(lista, columnas, filtros.orden)}
            claveFila={({ ficha }) => ficha.id}
            orden={filtros.orden}
            onOrdenar={(orden) => cambiarUrl({ orden })}
            enlaceFila={({ ficha }) => `/fichas/${ficha.id}`}
          />
        )}
      </section>
    </div>
  );
}
