import { Link, useLocation } from "react-router-dom";
import { useApp } from "../store.jsx";
import { nombreClinica, nombreClinicaEnTabla } from "../lib/clinicas.js";
import {
  alcanceTodas,
  clinicasPermitidas,
  motivoSinClinicas,
} from "../lib/sedes.js";
import { ESTADO_ENTREGADO } from "../constantes.js";
import { notaPromedio, porcentaje } from "../lib/encuestas.js";
import { formatearFecha, fechaLocal } from "../lib/fechas.js";
import { fichasVisibles } from "../lib/fichas.js";
import { ordenarFilas } from "../lib/orden.js";
import { useParametrosUrl } from "../lib/useParametrosUrl.js";
import BarraFiltros from "../components/ui/BarraFiltros.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Insignia from "../components/ui/Insignia.jsx";
import Seccion from "../components/ui/Seccion.jsx";
import Tabla, { DatoSecundario } from "../components/ui/Tabla.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import { IconoEstrella } from "../components/ui/iconos.jsx";

const hora = (iso) =>
  new Date(iso).toLocaleTimeString("es-CL", { timeStyle: "short" });

function Dato({ etiqueta, valor }) {
  return (
    <Tarjeta className="p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {etiqueta}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-tinta">{valor}</p>
    </Tarjeta>
  );
}

function Conformidad({ conforme }) {
  return (
    <Insignia tono={conforme ? "exito" : "aviso"}>
      {conforme ? "Conforme" : "Con reparos"}
    </Insignia>
  );
}

const COLUMNAS = [
  {
    id: "fecha",
    titulo: "Fecha",
    desde: "md",
    className: "whitespace-nowrap tabular-nums",
    valor: (f) => f.respuesta.fecha,
    celda: (f) => (
      <>
        {formatearFecha(fechaLocal(f.respuesta.fecha))}
        <DatoSecundario>{hora(f.respuesta.fecha)}</DatoSecundario>
      </>
    ),
  },
  {
    id: "ficha",
    titulo: "Ficha",
    principal: true,
    valor: (f) => f.numero,
    celda: (f) => (
      <>
        {f.enlace ? (
          <Link
            to={f.enlace}
            state={{ volver: f.volver }}
            className="whitespace-nowrap text-inacap-oscuro underline decoration-inacap/40 underline-offset-2 hover:decoration-inacap"
          >
            {f.numero}
          </Link>
        ) : (
          <span className="whitespace-nowrap">{f.numero}</span>
        )}
        <DatoSecundario hasta="lg">{f.equipo}</DatoSecundario>
        <DatoSecundario hasta="xl">{f.clinica}</DatoSecundario>
        <DatoSecundario hasta="md">
          {formatearFecha(fechaLocal(f.respuesta.fecha))},{" "}
          {hora(f.respuesta.fecha)}
        </DatoSecundario>
        {f.respuesta.comentario && (
          <DatoSecundario hasta="md" className="text-slate-800">
            “{f.respuesta.comentario}”
          </DatoSecundario>
        )}
      </>
    ),
  },
  {
    id: "equipo",
    titulo: "Equipo",
    desde: "lg",
    valor: (f) => f.equipo,
    celda: (f) => f.equipo,
  },
  {
    id: "clinica",
    titulo: "Clínica",
    desde: "xl",
    valor: (f) => f.clinica,
    celda: (f) => f.clinica,
  },
  {
    id: "nota",
    titulo: "Nota",
    className: "whitespace-nowrap tabular-nums",
    valor: (f) => f.respuesta.nota,
    celda: (f) => (
      <>
        <span className="font-semibold text-slate-900">
          {f.respuesta.nota}/5
        </span>
        <DatoSecundario hasta="md">
          <Conformidad conforme={f.respuesta.conforme} />
        </DatoSecundario>
      </>
    ),
  },
  {
    id: "conformidad",
    titulo: "Conformidad",
    desde: "md",
    valor: (f) => (f.respuesta.conforme ? "Conforme" : "Con reparos"),
    celda: (f) => <Conformidad conforme={f.respuesta.conforme} />,
  },
  {
    id: "comentario",
    titulo: "Comentario",
    desde: "md",
    className: "min-w-48",
    celda: (f) =>
      f.respuesta.comentario ? (
        `“${f.respuesta.comentario}”`
      ) : (
        <span className="text-slate-500">Sin comentario</span>
      ),
  },
];

// Respuestas de la encuesta de satisfacción (RF-10)
export default function Retroalimentacion() {
  const { datos, usuario } = useApp();
  // Con el permiso de su sede solo aparecen las clínicas de esa sede
  const clinicas = clinicasPermitidas(datos, usuario, "retro");
  const todas = alcanceTodas(usuario, "retro");
  const [{ clinicaId, orden }, cambiar] = useParametrosUrl({
    clinicaId: "",
    orden: "",
  });
  const { pathname, search } = useLocation();
  const ids = clinicas
    .filter((c) => !clinicaId || c.id === clinicaId)
    .map((c) => c.id);

  const fichas = datos.fichas.filter((f) => ids.includes(f.clinicaId));
  const idsFichas = new Set(fichas.map((f) => f.id));
  const respuestas = (datos.retros ?? [])
    .filter((r) => idsFichas.has(r.fichaId))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const entregadas = fichas.filter((f) => f.estado === ESTADO_ENTREGADO).length;
  const promedio = notaPromedio(respuestas);
  const conformes = porcentaje(
    respuestas.filter((r) => r.conforme).length,
    respuestas.length,
  );
  const tasa = porcentaje(respuestas.length, entregadas);

  // El número de ficha enlaza al detalle solo si el usuario puede verla
  const idsVisibles = new Set(fichasVisibles(datos, usuario).map((f) => f.id));
  const filas = respuestas.map((r) => {
    const ficha = fichas.find((f) => f.id === r.fichaId);
    const equipo = datos.equipos.find((e) => e.id === ficha.equipoId);
    return {
      respuesta: r,
      numero: ficha.numero,
      equipo: [equipo?.numeroEquipo, equipo?.tipo].filter(Boolean).join(" · "),
      clinica: nombreClinicaEnTabla(
        clinicas.find((c) => c.id === ficha.clinicaId),
      ),
      enlace: idsVisibles.has(ficha.id) ? `/fichas/${ficha.id}` : null,
      volver: pathname + search,
    };
  });

  return (
    <div className="space-y-6">
      <Encabezado
        titulo="Retroalimentación"
        descripcion="Respuestas de la encuesta de satisfacción."
      />

      <BarraFiltros
        compacta
        hayFiltros={Boolean(clinicaId)}
        onLimpiar={() => cambiar({ clinicaId: "" })}
      >
        <Campo
          as="select"
          etiqueta="Filtrar por clínica"
          etiquetaOculta
          value={clinicaId}
          onChange={(e) => cambiar({ clinicaId: e.target.value })}
        >
          <option value="">
            {todas
              ? "Todas las clínicas"
              : `Todas las clínicas de ${usuario.sede || "mi sede"}`}
          </option>
          {clinicas.map((c) => (
            <option key={c.id} value={c.id}>
              {nombreClinica(c)}
            </option>
          ))}
        </Campo>
      </BarraFiltros>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Dato etiqueta="Respuestas" valor={respuestas.length} />
        <Dato
          etiqueta="Nota promedio"
          valor={promedio !== null ? `${promedio} / 5` : "—"}
        />
        <Dato
          etiqueta="Conformes"
          valor={conformes !== null ? `${conformes}%` : "—"}
        />
        <Dato
          etiqueta="Tasa de respuesta"
          valor={tasa !== null ? `${tasa}%` : "—"}
        />
      </div>

      <Seccion titulo="Respuestas" contador={respuestas.length}>
        {respuestas.length === 0 ? (
          <EstadoVacio
            icono={<IconoEstrella className="h-6 w-6" />}
            titulo="Aún no hay respuestas"
            descripcion={
              clinicas.length === 0
                ? motivoSinClinicas(usuario, "retro")
                : "Las respuestas aparecen cuando los propietarios escanean el QR de la encuesta al retirar su equipo."
            }
          />
        ) : (
          <Tabla
            titulo="Respuestas de la encuesta"
            columnas={COLUMNAS}
            filas={ordenarFilas(filas, COLUMNAS, orden)}
            claveFila={(f) => f.respuesta.id}
            orden={orden}
            onOrdenar={(v) => cambiar({ orden: v })}
          />
        )}
      </Seccion>
    </div>
  );
}
