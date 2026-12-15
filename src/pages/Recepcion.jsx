import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../store.jsx";
import { ESTADO_POR_REASIGNAR } from "../constantes.js";
import { limpiarRut, enmascararRut } from "../lib/rut.js";
import { comunaYSector, normalizar, nombreCompleto } from "../lib/texto.js";
import { estaAbierta, fichasDeEquipo } from "../lib/fichas.js";
import { clinicasDeTrabajo, nombreClinica } from "../lib/clinicas.js";
import { perteneceATodas, sedeDeClinica } from "../lib/sedes.js";
import { useParametrosUrl } from "../lib/useParametrosUrl.js";
import {
  estaAusente,
  marcarAusente,
  restaurarInscripcion,
} from "../lib/inscripciones.js";
import AtencionAnterior from "../components/AtencionAnterior.jsx";
import FormularioFicha from "../components/FormularioFicha.jsx";
import ReasignarFicha from "../components/ReasignarFicha.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Insignia from "../components/ui/Insignia.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import Seccion from "../components/ui/Seccion.jsx";
import BarraFiltros from "../components/ui/BarraFiltros.jsx";
import Chips from "../components/ui/Chips.jsx";
import {
  IconoClinicas,
  IconoFlechaIzquierda,
  IconoInscripcion,
  IconoMonitor,
  IconoUsuarios,
} from "../components/ui/iconos.jsx";

export default function Recepcion() {
  const { datos, actualizar, usuario } = useApp();
  // El administrador pertenece a todas: elige en cuál recibir. Si hay varias no
  // se propone ninguna, para no recibir equipos en la clínica equivocada. El
  // resto trabaja en la que tiene asignada
  const eligeClinica = perteneceATodas(usuario);
  const clinicas = clinicasDeTrabajo(datos, usuario);
  const [{ clinicaId }, cambiarUrl] = useParametrosUrl({ clinicaId: "" });
  const clinica =
    clinicas.length === 1
      ? clinicas[0]
      : (clinicas.find((c) => c.id === clinicaId) ?? null);
  // Inscribir parte con la clínica elegida
  const enlaceInscribir =
    eligeClinica && clinica
      ? `/inscripcion?clinicaId=${clinica.id}`
      : "/inscripcion";
  const abiertaAhora = (f) => estaAbierta(datos, f);

  const [busqueda, setBusqueda] = useState("");
  // 'por-recibir', 'recibidos' o 'todos'
  const [filtro, setFiltro] = useState("por-recibir");
  const [verAusentes, setVerAusentes] = useState(false);
  const [verPorReasignar, setVerPorReasignar] = useState(false);
  const [propietarioId, setPropietarioId] = useState(null);
  const [equipoElegido, setEquipoElegido] = useState(null);
  const [verAnterior, setVerAnterior] = useState(null);
  const [creada, setCreada] = useState(null);
  // Confirmaciones: 'a:<id>' no se presentó, 'd:<id>' eliminar definitivo, 'e:<id>' quitar equipo
  const [confirmar, setConfirmar] = useState(null);

  const propietario = datos.propietarios.find((p) => p.id === propietarioId);
  // Cada equipo inscrito pertenece a una sede: aquí solo los de esta sede
  const equiposDe = (id) =>
    datos.equipos.filter(
      (e) => e.propietarioId === id && clinica && e.sede === clinica.sede,
    );
  const fichasDe = (id) => {
    const ids = new Set(equiposDe(id).map((e) => e.id));
    return datos.fichas.filter((f) => ids.has(f.equipoId));
  };
  // Por recibir: sin ficha abierta y sin atención en la clínica activa.
  // Un reingreso (atendido solo en clínicas anteriores) también cuenta
  const porRecibir = (equipoId) => {
    const fichas = datos.fichas.filter((f) => f.equipoId === equipoId);
    return (
      !fichas.some(abiertaAhora) &&
      !fichas.some((f) => clinica && f.clinicaId === clinica.id)
    );
  };
  const pendientesDe = (id) =>
    equiposDe(id).filter((e) => porRecibir(e.id)).length;
  // Con algún equipo recibido en la clínica activa, aunque le falten otros
  const tieneRecibidos = (id) =>
    fichasDe(id).some((f) => f.clinicaId === clinica.id);

  const reiniciar = () => {
    setPropietarioId(null);
    setEquipoElegido(null);
    setVerAnterior(null);
    setCreada(null);
    setConfirmar(null);
  };

  const elegirClinica = (id) => {
    cambiarUrl({ clinicaId: id });
    reiniciar();
  };

  // "No se presentó": se guarda por clínica y no borra nada
  const marcarNoSePresento = (id) => {
    if (!clinica || fichasDe(id).some(abiertaAhora)) return;
    actualizar((d) => ({
      ...d,
      propietarios: d.propietarios.map((p) =>
        p.id === id ? marcarAusente(p, clinica.id) : p,
      ),
    }));
    setConfirmar(null);
  };

  const restaurar = (id) => {
    if (!clinica) return;
    actualizar((d) => ({
      ...d,
      propietarios: d.propietarios.map((p) =>
        p.id === id ? restaurarInscripcion(p, clinica.id) : p,
      ),
    }));
  };

  // Solo para inscripciones que nunca tuvieron atenciones (por ejemplo,
  // duplicadas). Quita los equipos de esta sede; el propietario se borra solo
  // si no le quedan equipos inscritos en otra sede
  const eliminarDefinitivo = (id) => {
    if (fichasDe(id).length > 0) return;
    const deEstaSede = new Set(equiposDe(id).map((e) => e.id));
    actualizar((d) => {
      const equipos = d.equipos.filter((e) => !deEstaSede.has(e.id));
      const quedan = equipos.some((e) => e.propietarioId === id);
      return {
        ...d,
        equipos,
        propietarios: quedan
          ? d.propietarios
          : d.propietarios.filter((p) => p.id !== id),
      };
    });
    if (propietarioId === id) reiniciar();
    setConfirmar(null);
  };

  const eliminarEquipo = (id) => {
    actualizar((d) => ({
      ...d,
      equipos: d.equipos.filter((e) => e.id !== id),
    }));
    setConfirmar(null);
  };

  // Los propietarios no tienen sede: aparecen aquí si tienen algún equipo
  // inscrito en la sede de la clínica activa
  const propietariosSede = datos.propietarios.filter(
    (p) => equiposDe(p.id).length > 0,
  );
  const ausentes = propietariosSede.filter((p) =>
    estaAusente(p, clinica?.id),
  );
  const porReasignar = clinica
    ? datos.fichas.filter(
        (f) => f.estado === ESTADO_POR_REASIGNAR && f.clinicaId === clinica.id,
      )
    : [];

  const q = normalizar(busqueda.trim());
  const qRut = limpiarRut(busqueda);
  const lista = propietariosSede
    .filter((p) => {
      if (estaAusente(p, clinica?.id) && !verAusentes) return false;
      if (filtro === "por-recibir" && pendientesDe(p.id) === 0) return false;
      if (filtro === "recibidos" && !tieneRecibidos(p.id)) return false;
      if (!q) return true;
      const porNombre = normalizar(nombreCompleto(p)).includes(q);
      const porRut = qRut.length >= 3 && limpiarRut(p.rut).includes(qRut);
      const porEquipo = equiposDe(p.id).some((e) =>
        normalizar(e.numeroEquipo).includes(q),
      );
      return porNombre || porRut || porEquipo;
    })
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  // Textos de la lista vacía: si hay un filtro puesto, la persona puede estar
  // inscrita y solo oculta, así que se sugiere "Todos" antes de inscribirla
  let vacio = {
    titulo: "No hay propietarios que coincidan",
    descripcion:
      "Prueba con otro nombre, RUT o número de equipo, o inscribe a la persona en el sistema.",
  };
  if (filtro !== "todos") {
    if (q)
      vacio = {
        titulo: "No hay propietarios que coincidan",
        descripcion:
          "Busca en “Todos” o prueba con otro nombre, RUT o número de equipo. Si no aparece, inscribe a la persona en el sistema.",
      };
    else if (filtro === "por-recibir")
      vacio = {
        titulo: "No hay equipos por recibir",
        descripcion:
          "Revisa “Todos” para ver a los propietarios inscritos, o inscribe a una persona nueva.",
      };
    else
      vacio = {
        titulo: "Aún no hay equipos recibidos",
        descripcion:
          "Aquí aparecerán los propietarios con equipos recibidos en la clínica activa.",
      };
  }

  // Confirmación tras crear la ficha
  if (creada) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Encabezado
          titulo={`Ficha ${creada.numero} creada`}
          descripcion="El equipo quedó recibido y con técnicos asignados."
        />

        <Tarjeta className="space-y-5 p-5 sm:p-6">
          <Alerta variante="exito" titulo="Recepción completada">
            El equipo quedó en estado <strong>{creada.estado}</strong> y
            asignado a{" "}
            {creada.tecnicosIds.length === 1
              ? "un técnico"
              : "una pareja de técnicos"}
            , que registrará el problema, los accesorios y los datos técnicos.
          </Alerta>

          <dl className="grid gap-3 rounded-control bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">N° de ficha</dt>
              <dd className="font-semibold text-slate-900">{creada.numero}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Estado inicial</dt>
              <dd className="mt-1">
                <Insignia estado={creada.estado} />
              </dd>
            </div>
          </dl>

          <Boton onClick={reiniciar} bloque className="sm:w-auto">
            Volver a la lista
          </Boton>
        </Tarjeta>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Encabezado
        titulo="Recepción de equipos"
        descripcion="Recibe los equipos inscritos y crea sus fichas."
        eyebrow={clinica ? `Clínica activa · ${nombreClinica(clinica)}` : undefined}
        acciones={
          <Boton
            as={Link}
            to={enlaceInscribir}
            variante="contorno"
            className="pl-4.5"
          >
            <IconoInscripcion className="h-4 w-4" />
            Inscribir propietario
          </Boton>
        }
      />

      {eligeClinica && clinicas.length > 0 && (
        <Campo
          as="select"
          etiqueta="Clínica"
          className="sm:max-w-sm"
          value={clinica?.id ?? ""}
          onChange={(e) => elegirClinica(e.target.value)}
          disabled={clinicas.length === 1}
          ayuda={
            clinicas.length === 1
              ? "Es la única clínica activa."
              : "Los equipos se reciben en la clínica elegida."
          }
        >
          {!clinica && <option value="">Elige una clínica</option>}
          {clinicas.map((c) => (
            <option key={c.id} value={c.id}>
              {nombreClinica(c)}
            </option>
          ))}
        </Campo>
      )}

      {eligeClinica && !clinica && (
        <EstadoVacio
          icono={<IconoClinicas className="h-6 w-6" />}
          titulo={
            clinicas.length > 0 ? "Elige una clínica" : "No hay clínicas activas"
          }
          descripcion={
            clinicas.length > 0
              ? "Verás a los propietarios inscritos en su sede y podrás recibir sus equipos."
              : "Crea o reabre una clínica para recibir equipos."
          }
        />
      )}

      {!clinica && !eligeClinica && (
        <Alerta
          variante="aviso"
          role="alert"
          titulo="Sin clínica asignada"
        >
          No estás asignado a una clínica activa. Pídele al encargado que te
          asigne a una.
        </Alerta>
      )}

      {!propietario && porReasignar.length > 0 && (
        <Seccion
          titulo="Fichas por reasignar"
          contador={porReasignar.length}
          centrada
          className="rounded-xl border border-amber-200 bg-aviso-tenue/60 px-4 py-2"
          acciones={
            <Boton
              variante="secundario"
              tamano="sm"
              aria-expanded={verPorReasignar}
              onClick={() => setVerPorReasignar(!verPorReasignar)}
            >
              {verPorReasignar ? "Ocultar" : "Ver fichas"}
            </Boton>
          }
        >
          {verPorReasignar && (
            <ul className="mb-2 divide-y divide-slate-100 rounded-control border border-slate-200 bg-white">
              {porReasignar.map((f) => (
                <ReasignarFicha key={f.id} ficha={f} clinica={clinica} />
              ))}
            </ul>
          )}
        </Seccion>
      )}

      {!propietario && (clinica || !eligeClinica) && (
        <Seccion titulo="Propietarios inscritos" contador={lista.length}>
          <BarraFiltros
            chips={
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <Chips
                  etiqueta="Filtrar propietarios"
                  valor={filtro}
                  onChange={setFiltro}
                  opciones={[
                    { valor: "por-recibir", texto: "Por recibir" },
                    { valor: "recibidos", texto: "Recibidos" },
                    { valor: "todos", texto: "Todos" },
                  ]}
                />
                {ausentes.length > 0 && (
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0"
                      checked={verAusentes}
                      onChange={(e) => setVerAusentes(e.target.checked)}
                    />
                    Mostrar quienes no se presentaron ({ausentes.length})
                  </label>
                )}
              </div>
            }
          >
            <Campo
              etiqueta="Buscar propietario"
              type="search"
              placeholder="Nombre, RUT o N° de equipo"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              aria-label="Buscar propietario"
              autoComplete="off"
            />
          </BarraFiltros>

          {lista.length === 0 ? (
            <EstadoVacio
              icono={<IconoUsuarios className="h-6 w-6" />}
              titulo={vacio.titulo}
              descripcion={vacio.descripcion}
              accion={
                <Boton as={Link} to={enlaceInscribir} variante="secundario">
                  Inscribir a una persona presencialmente
                </Boton>
              }
            />
          ) : (
            <ul className="space-y-3">
              {lista.map((p) => {
                const pendientes = pendientesDe(p.id);
                const ausente = estaAusente(p, clinica?.id);
                const abierta = fichasDe(p.id).some(abiertaAhora);
                const sinFichas = fichasDe(p.id).length === 0;
                return (
                  <Tarjeta
                    as="li"
                    key={p.id}
                    className={`p-4 sm:p-5 ${ausente ? "opacity-80" : ""}`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900">
                            {nombreCompleto(p)}
                          </p>
                          {ausente ? (
                            <Insignia tono="neutral">No se presentó</Insignia>
                          ) : pendientes > 0 ? (
                            <Insignia tono="aviso">
                              {pendientes} por recibir
                            </Insignia>
                          ) : (
                            <Insignia tono="neutral">Sin pendientes</Insignia>
                          )}
                        </div>
                        <p className="text-sm leading-relaxed text-slate-600">
                          RUT {enmascararRut(p.rut)} · {comunaYSector(p)} ·{" "}
                          {equiposDe(p.id).length}{" "}
                          {equiposDe(p.id).length === 1 ? "equipo" : "equipos"}
                        </p>
                      </div>

                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                        {ausente ? (
                          <>
                            {sinFichas && (
                              <Boton
                                variante="peligro-enlace"
                                onClick={() => setConfirmar(`d:${p.id}`)}
                              >
                                Eliminar definitivamente
                              </Boton>
                            )}
                            <Boton
                              variante="secundario"
                              onClick={() => restaurar(p.id)}
                            >
                              Restaurar inscripción
                            </Boton>
                          </>
                        ) : (
                          <>
                            <Boton
                              variante="peligro-enlace"
                              onClick={() => setConfirmar(`a:${p.id}`)}
                              disabled={!clinica || abierta}
                              title={
                                abierta
                                  ? "Tiene un equipo con ficha abierta"
                                  : !clinica
                                    ? "Necesitas una clínica activa"
                                    : ""
                              }
                            >
                              No se presentó
                            </Boton>
                            <Boton onClick={() => setPropietarioId(p.id)}>
                              Seleccionar
                            </Boton>
                          </>
                        )}
                      </div>
                    </div>

                    {confirmar === `a:${p.id}` && (
                      <Alerta
                        variante="aviso"
                        role="alert"
                        titulo="Marcar como ausente"
                        className="mt-4"
                        acciones={
                          <>
                            <Boton
                              variante="peligro"
                              tamano="sm"
                              onClick={() => marcarNoSePresento(p.id)}
                            >
                              Sí, no se presentó
                            </Boton>
                            <Boton
                              variante="secundario"
                              tamano="sm"
                              onClick={() => setConfirmar(null)}
                            >
                              Cancelar
                            </Boton>
                          </>
                        }
                      >
                        ¿Marcar a {nombreCompleto(p)} como que no se presentó a{" "}
                        {nombreClinica(clinica)}? Dejará de aparecer en esta lista,
                        pero sus datos y su historial se conservan. Puedes
                        restaurarla cuando quieras.
                      </Alerta>
                    )}

                    {confirmar === `d:${p.id}` && (
                      <Alerta
                        variante="error"
                        role="alert"
                        titulo="Eliminar definitivamente"
                        className="mt-4"
                        acciones={
                          <>
                            <Boton
                              variante="peligro"
                              tamano="sm"
                              onClick={() => eliminarDefinitivo(p.id)}
                            >
                              Sí, eliminar
                            </Boton>
                            <Boton
                              variante="secundario"
                              tamano="sm"
                              onClick={() => setConfirmar(null)}
                            >
                              Cancelar
                            </Boton>
                          </>
                        }
                      >
                        ¿Eliminar la inscripción de {nombreCompleto(p)} y sus{" "}
                        {equiposDe(p.id).length}{" "}
                        {equiposDe(p.id).length === 1 ? "equipo" : "equipos"}?
                        Nunca tuvo atenciones en esta sede. Esta acción no se puede
                        deshacer.
                      </Alerta>
                    )}
                  </Tarjeta>
                );
              })}
            </ul>
          )}
        </Seccion>
      )}

      {propietario && (
        <section className="space-y-5">
          <Tarjeta className="p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-inacap-tenue text-inacap-oscuro"
                >
                  <IconoUsuarios className="h-5 w-5" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {nombreCompleto(propietario)}
                  </h2>
                  <p className="text-sm text-slate-600">
                    RUT {enmascararRut(propietario.rut)} ·{" "}
                    {comunaYSector(propietario)}
                  </p>
                </div>
              </div>
              <Boton
                variante="secundario"
                onClick={reiniciar}
                className="pl-4.5"
              >
                <IconoFlechaIzquierda className="h-4 w-4" />
                Volver a la lista
              </Boton>
            </div>
          </Tarjeta>

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">
              {equiposDe(propietario.id).length > 1
                ? "Selecciona el equipo que trae"
                : "Equipo inscrito"}
            </h2>

            {equiposDe(propietario.id).length === 0 ? (
              <EstadoVacio
                icono={<IconoMonitor className="h-6 w-6" />}
                titulo="Este propietario no tiene equipos inscritos"
                descripcion="Puedes volver a la lista o inscribir un equipo nuevo para esta persona."
                accion={
                  <Boton as={Link} to={enlaceInscribir} variante="secundario">
                    Inscribir equipo
                  </Boton>
                }
              />
            ) : (
              <ul className="space-y-3">
                {equiposDe(propietario.id).map((e) => {
                  // Una ficha abierta en otra sede también impide recibirlo,
                  // pero el historial solo muestra atenciones de esta sede
                  const todas = fichasDeEquipo(datos, e.id);
                  const fichas = todas.filter(
                    (f) => sedeDeClinica(datos, f.clinicaId) === clinica?.sede,
                  );
                  const abierta = todas.find(abiertaAhora);
                  // De una ficha abierta en otra sede no se muestran detalles
                  const abiertaAqui = abierta && fichas.includes(abierta);
                  const anterior = fichas.find((f) => !abiertaAhora(f));
                  // Ya atendido (y cerrado) en la clínica activa: no se vuelve a recibir
                  const atendidaAqui =
                    !abierta &&
                    fichas.find((f) => clinica && f.clinicaId === clinica.id);
                  return (
                    <Tarjeta as="li" key={e.id} className="p-4 sm:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-900">
                              {e.numeroEquipo} · {e.tipo}
                            </p>
                            {abiertaAqui && <Insignia estado={abierta.estado} />}
                            {fichas.length > 0 && (
                              <Insignia tono="neutral">
                                Reingreso · {fichas.length}{" "}
                                {fichas.length === 1
                                  ? "atención"
                                  : "atenciones"}
                              </Insignia>
                            )}
                          </div>
                          <p className="text-sm leading-relaxed text-slate-600">
                            {e.marca
                              ? `${e.marca} ${e.modelo}`
                              : "Datos técnicos pendientes"}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
                          {anterior && (
                            <Boton
                              variante="enlace"
                              onClick={() =>
                                setVerAnterior(
                                  verAnterior === e.id ? null : e.id,
                                )
                              }
                            >
                              {verAnterior === e.id
                                ? "Ocultar atención anterior"
                                : "Ver atención anterior"}
                            </Boton>
                          )}
                          {todas.length === 0 && (
                            <Boton
                              variante="peligro-enlace"
                              onClick={() => setConfirmar(`e:${e.id}`)}
                            >
                              Quitar equipo
                            </Boton>
                          )}
                          {porRecibir(e.id) && (
                            <Boton
                              onClick={() => setEquipoElegido(e.id)}
                              disabled={!clinica}
                              title={
                                !clinica ? "Necesitas una clínica activa" : ""
                              }
                            >
                              Recibir
                            </Boton>
                          )}
                        </div>
                      </div>

                      {confirmar === `e:${e.id}` && (
                        <Alerta
                          variante="error"
                          role="alert"
                          titulo="Quitar equipo de la inscripción"
                          className="mt-4"
                          acciones={
                            <>
                              <Boton
                                variante="peligro"
                                tamano="sm"
                                onClick={() => eliminarEquipo(e.id)}
                              >
                                Sí, quitar
                              </Boton>
                              <Boton
                                variante="secundario"
                                tamano="sm"
                                onClick={() => setConfirmar(null)}
                              >
                                Cancelar
                              </Boton>
                            </>
                          }
                        >
                          ¿Quitar {e.numeroEquipo} ({e.tipo}) de la inscripción?
                          El propietario no lo trajo.
                        </Alerta>
                      )}

                      {abierta && (
                        <Alerta variante="aviso" className="mt-4">
                          {abiertaAqui
                            ? `Ya tiene una ficha abierta: ${abierta.numero} (${abierta.estado}).`
                            : "Tiene una atención abierta en otra sede. Se podrá recibir cuando esa atención termine."}
                        </Alerta>
                      )}

                      {atendidaAqui && (
                        <Alerta variante="info" className="mt-4">
                          Ya se atendió en esta clínica: {atendidaAqui.numero}{" "}
                          ({atendidaAqui.estado}).
                        </Alerta>
                      )}

                      {verAnterior === e.id && anterior && (
                        <AtencionAnterior
                          ficha={anterior}
                          onCerrar={() => setVerAnterior(null)}
                        />
                      )}

                      {equipoElegido === e.id && clinica && (
                        <FormularioFicha
                          equipo={e}
                          clinica={clinica}
                          onCancelar={() => setEquipoElegido(null)}
                          onCreada={setCreada}
                        />
                      )}
                    </Tarjeta>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
