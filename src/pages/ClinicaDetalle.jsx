import { Link, useParams } from "react-router-dom";
import { useApp } from "../store.jsx";
import { puedeClinica } from "../lib/sedes.js";
import { formatearFecha } from "../lib/fechas.js";
import { nombreClinica, resumenClinica } from "../lib/clinicas.js";
import AjustesClinica from "../components/AjustesClinica.jsx";
import CierreClinica from "../components/CierreClinica.jsx";
import InsigniaClinica from "../components/InsigniaClinica.jsx";
import Boton from "../components/ui/Boton.jsx";
import EnlaceVolver from "../components/ui/EnlaceVolver.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import {
  IconoCalendario,
  IconoChecklist,
  IconoChevronDerecha,
  IconoClinicas,
} from "../components/ui/iconos.jsx";

export default function ClinicaDetalle() {
  const { clinicaId } = useParams();
  const { datos, usuario } = useApp();

  // Una clínica de otra sede (sin el permiso de todas las sedes) se trata
  // como no encontrada
  const encontrada = datos.clinicas.find((c) => c.id === clinicaId);
  const clinica = puedeClinica(usuario, encontrada, "clinicas")
    ? encontrada
    : null;

  if (!clinica) {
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

  const { fichas, participantes, propietarios, equipos } = resumenClinica(
    datos,
    clinica,
  );
  const serviciosAtendidos = [
    ...new Set(fichas.flatMap((f) => f.servicios)),
  ];

  // Cada recuadro lleva a su listado en tabla (ClinicaListado)
  const recuadros = [
    { listado: "fichas", etiqueta: "Fichas", valor: fichas.length },
    {
      listado: "participantes",
      etiqueta: "Participantes",
      valor: participantes.length,
    },
    {
      listado: "propietarios",
      etiqueta: "Propietarios",
      valor: propietarios.length,
    },
    { listado: "equipos", etiqueta: "Equipos", valor: equipos.length },
  ];

  return (
    <div className="space-y-6">
      <EnlaceVolver a="/clinicas">Volver a clínicas</EnlaceVolver>

      {/* Encabezado de la clínica: tarjeta protagonista con acento rojo */}
      <Tarjeta acento className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-inacap">
              {clinica.sede}
            </p>
            <h1 className="mt-1 text-2xl font-bold leading-tight tracking-tight text-slate-900">
              {nombreClinica(clinica)}
            </h1>
          </div>
          <InsigniaClinica clinica={clinica} />
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <IconoChecklist className="h-3.5 w-3.5" />
              Servicios atendidos
            </dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {serviciosAtendidos.length > 0
                ? serviciosAtendidos.join(", ")
                : "Aún sin servicios definidos"}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <IconoCalendario className="h-3.5 w-3.5" />
              Días de atención
            </dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {clinica.dias.length > 0
                ? clinica.dias.map(formatearFecha).join(" · ")
                : "Sin días definidos"}
            </dd>
          </div>
        </dl>

        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {recuadros.map(({ listado, etiqueta, valor }) => (
            <li key={listado}>
              <Link
                to={`/clinicas/${clinica.id}/${listado}`}
                className="group flex h-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-colors duration-150 hover:border-inacap/40 hover:bg-white"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-slate-600 transition-colors duration-150 group-hover:text-inacap-oscuro">
                    {etiqueta}
                  </span>{" "}
                  <span className="mt-0.5 block text-xl font-bold tabular-nums text-slate-900">
                    {valor}
                  </span>
                </span>
                <IconoChevronDerecha className="h-5 w-5 shrink-0 text-slate-400 transition-colors duration-150 group-hover:text-inacap" />
              </Link>
            </li>
          ))}
        </ul>

        <CierreClinica key={clinica.id} clinica={clinica} />
      </Tarjeta>

      <Tarjeta className="p-5 sm:p-6">
        <AjustesClinica clinica={clinica} />
      </Tarjeta>
    </div>
  );
}
