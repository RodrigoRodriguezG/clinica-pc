import { useState } from "react";
import { useApp } from "../store.jsx";
import {
  activaMasReciente,
  clinicaCerrada,
  nombreClinica,
} from "../lib/clinicas.js";
import {
  MAX_ITEM,
  MAX_NOMBRE_PLANTILLA,
} from "../lib/importacionChecklists.js";
import {
  esPlantillaDeServicio,
  nombreOcupado,
  plantillasOrdenadas,
} from "../lib/checklists.js";
import { clinicasPermitidas, motivoSinClinicas } from "../lib/sedes.js";
import { mover, useArrastreLista } from "../lib/useArrastreLista.js";
import ImportarChecklists from "../components/ImportarChecklists.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Insignia from "../components/ui/Insignia.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import Seccion from "../components/ui/Seccion.jsx";
import PanelCreacion, {
  PieAcciones,
} from "../components/ui/PanelCreacion.jsx";
import {
  IconoArrastrar,
  IconoBasura,
  IconoChecklist,
  IconoDocumento,
  IconoMas,
} from "../components/ui/iconos.jsx";

// Fila editable de un ítem: manija para reordenar, número, texto y botón
// para quitarlo
function FilaItem({
  id,
  indice,
  texto,
  onEditar,
  onQuitar,
  refFila,
  propsManija,
  arrastrable,
  arrastrando,
}) {
  return (
    <li
      ref={refFila}
      className={`flex items-center gap-1 rounded-control py-2 transition-[background-color,box-shadow] duration-150 ${
        arrastrando ? "relative z-10 bg-inacap-tenue shadow-md" : ""
      }`}
    >
      <button
        type="button"
        {...propsManija}
        aria-label={`Reordenar ítem ${indice + 1}. Usa las flechas arriba y abajo para moverlo.`}
        title="Arrastrar para reordenar"
        disabled={!arrastrable}
        className={`flex h-11 w-8 shrink-0 touch-none select-none items-center justify-center rounded-control text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inacap/15 ${
          arrastrando ? "cursor-grabbing" : "cursor-grab"
        } ${arrastrable ? "" : "invisible"}`}
      >
        <IconoArrastrar className="h-5 w-5" />
      </button>
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center text-xs font-semibold tabular-nums text-slate-500"
      >
        {indice + 1}
      </span>
      <label htmlFor={`item-${id}`} className="sr-only">
        Texto del ítem {indice + 1}
      </label>
      <input
        id={`item-${id}`}
        className="block min-h-11 w-full min-w-0 flex-1 rounded-control border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 transition-[border-color,box-shadow] duration-150 hover:border-slate-400 focus:border-inacap focus:outline-none focus:ring-4 focus:ring-inacap/15"
        value={texto}
        maxLength={MAX_ITEM}
        onChange={(e) => onEditar(e.target.value)}
      />
      <button
        type="button"
        onClick={onQuitar}
        aria-label={`Quitar ítem ${indice + 1}`}
        title="Quitar ítem"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-slate-500 transition-colors duration-150 hover:bg-error-tenue hover:text-error"
      >
        <IconoBasura className="h-5 w-5" />
      </button>
    </li>
  );
}

// Lista de ítems editables que se pueden reordenar arrastrándolos
function ListaItems({ items, onEditar, onQuitar, onReordenar, className = "" }) {
  const { arrastrandoId, anuncio, propsManija, refFila } = useArrastreLista({
    items,
    onReordenar,
  });
  return (
    <>
      <ol className={`divide-y divide-slate-100 ${className}`}>
        {items.map((item, indice) => (
          <FilaItem
            key={item.id}
            id={item.id}
            indice={indice}
            texto={item.texto}
            onEditar={(texto) => onEditar(item.id, texto)}
            onQuitar={() => onQuitar(item.id)}
            refFila={refFila(item.id)}
            propsManija={propsManija(item.id, indice)}
            arrastrable={items.length > 1}
            arrastrando={arrastrandoId === item.id}
          />
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </>
  );
}

// soloLectura: la clínica está cerrada; se ven los ítems, sin controles
function Plantilla({
  plantilla,
  deServicio,
  soloLectura,
  onCambiar,
  onDuplicar,
  onEliminar,
}) {
  const [nuevoItem, setNuevoItem] = useState("");

  const agregarItem = (e) => {
    e.preventDefault();
    const texto = nuevoItem.trim();
    if (!texto) return;
    onCambiar((p) => ({
      ...p,
      items: [...p.items, { id: crypto.randomUUID(), texto }],
    }));
    setNuevoItem("");
  };

  const editarItem = (itemId, texto) =>
    onCambiar((p) => ({
      ...p,
      items: p.items.map((i) => (i.id === itemId ? { ...i, texto } : i)),
    }));

  const quitarItem = (itemId) =>
    onCambiar((p) => ({ ...p, items: p.items.filter((i) => i.id !== itemId) }));

  const reordenarItem = (itemId, hasta) =>
    onCambiar((p) => ({ ...p, items: mover(p.items, itemId, hasta) }));

  return (
    <Tarjeta as="article">
      <header className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-inacap-tenue text-inacap-oscuro sm:flex"
          >
            <IconoChecklist className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="text-base font-semibold text-slate-900">
              {plantilla.nombre}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <Insignia tono="neutral" punto={false}>
                {plantilla.items.length} ítems
              </Insignia>
              <Insignia tono={deServicio ? "inacap" : "blanco"} punto={false}>
                {deServicio ? "Servicio base" : "Checklist adicional"}
              </Insignia>
            </div>
          </div>
        </div>
        {!soloLectura && (
          <div className="flex flex-wrap items-center gap-2">
            <Boton variante="secundario" tamano="sm" onClick={onDuplicar}>
              Duplicar
            </Boton>
            <Boton
              variante="peligro-enlace"
              onClick={onEliminar}
              disabled={deServicio}
              title={
                deServicio
                  ? "No se puede eliminar: es el checklist de un servicio que el propietario puede elegir al inscribirse"
                  : ""
              }
            >
              Eliminar
            </Boton>
          </div>
        )}
      </header>

      {soloLectura ? (
        <div className="p-4 sm:px-5">
          {plantilla.items.length === 0 ? (
            <p className="text-sm text-slate-600">
              Esta plantilla no tiene ítems.
            </p>
          ) : (
            <ol className="list-decimal space-y-2 pl-6 text-sm text-slate-800 marker:text-slate-500">
              {plantilla.items.map((i) => (
                <li key={i.id} className="pl-1 wrap-anywhere">
                  {i.texto}
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : (
        <>
        <div className="p-4 sm:px-5">
          <p className="mb-3 text-sm text-slate-600">
            Ítems que verán los técnicos al revisar cada equipo, en este orden.
            Arrástralos para reordenarlos.
          </p>

          <ListaItems
            items={plantilla.items}
            onEditar={editarItem}
            onQuitar={quitarItem}
            onReordenar={reordenarItem}
          />
          {plantilla.items.length === 0 && (
            <Alerta variante="info">
              Esta plantilla no tiene ítems. Agrega el primero abajo.
            </Alerta>
          )}
        </div>

        <form
          onSubmit={agregarItem}
          className="flex flex-col gap-3 rounded-b-tarjeta border-t border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-end sm:px-5"
        >
          <Campo
            etiqueta="Nuevo ítem"
            className="flex-1"
            placeholder="Por ejemplo: Ventilador sin ruido"
            value={nuevoItem}
            maxLength={MAX_ITEM}
            onChange={(e) => setNuevoItem(e.target.value)}
            aria-label="Nuevo ítem de la plantilla"
          />
          <Boton type="submit" variante="secundario" className="pl-4.5">
            <IconoMas className="h-4 w-4" />
            Agregar ítem
          </Boton>
        </form>
        </>
      )}
    </Tarjeta>
  );
}

export default function Checklists() {
  const { datos, actualizar, usuario } = useApp();
  // Cada checklist pertenece a una clínica: se trabaja sobre una a la vez
  const clinicas = clinicasPermitidas(datos, usuario, "checklists");
  const [clinicaElegida, setClinicaElegida] = useState("");
  const clinica =
    clinicas.find((c) => c.id === clinicaElegida) ??
    activaMasReciente(clinicas) ??
    clinicas[0] ??
    null;
  const cerrada = clinicaCerrada(clinica);
  const plantillas = clinica ? plantillasOrdenadas(datos, clinica.id) : [];
  const [nombre, setNombre] = useState("");
  const [borrador, setBorrador] = useState([]); // ítems de la plantilla nueva
  const [nuevoItem, setNuevoItem] = useState("");
  const [error, setError] = useState("");
  // Solo visual: panel desplegado ("crear", "importar" o ninguno)
  const [panel, setPanel] = useState(null);

  const limpiarFormulario = () => {
    setNombre("");
    setBorrador([]);
    setNuevoItem("");
    setError("");
  };

  const agregarAlBorrador = () => {
    const texto = nuevoItem.trim();
    if (!texto) return;
    setBorrador((b) => [...b, { id: crypto.randomUUID(), texto }]);
    setNuevoItem("");
  };

  const crear = (e) => {
    e.preventDefault();
    if (clinicaCerrada(clinica))
      return setError("La clínica está cerrada: ya no se puede modificar.");
    const limpio = nombre.trim();
    if (!limpio) return setError("Escribe un nombre para la plantilla.");
    if (nombreOcupado(datos, clinica.id, limpio))
      return setError("Esta clínica ya tiene una plantilla con ese nombre.");
    // Lo que quedó escrito en "Nuevo ítem" también se incluye
    const pendiente = nuevoItem.trim()
      ? [{ id: crypto.randomUUID(), texto: nuevoItem.trim() }]
      : [];
    const items = [...borrador, ...pendiente]
      .map((i) => ({ ...i, texto: i.texto.trim() }))
      .filter((i) => i.texto);
    actualizar((d) => ({
      ...d,
      plantillas: [
        ...d.plantillas,
        { id: crypto.randomUUID(), nombre: limpio, clinicaId: clinica.id, items },
      ],
    }));
    limpiarFormulario();
    setPanel(null);
  };

  // Todo cambio a las plantillas existentes pasa por aquí: se vuelve a comprobar
  // la clínica por si se cerró con la página abierta
  const modificar = (fn) => {
    if (!clinicaCerrada(clinica)) actualizar(fn);
  };

  // Aplica una función de cambio a una sola plantilla
  const cambiar = (id, fn) =>
    modificar((d) => ({
      ...d,
      plantillas: d.plantillas.map((p) => (p.id === id ? fn(p) : p)),
    }));

  const duplicar = (p) =>
    modificar((d) => ({
      ...d,
      plantillas: [
        ...d.plantillas,
        {
          id: crypto.randomUUID(),
          nombre: `${p.nombre} (copia)`,
          clinicaId: p.clinicaId,
          // ids nuevos para que los ítems de la copia sean independientes
          items: p.items.map((i) => ({ ...i, id: crypto.randomUUID() })),
        },
      ],
    }));

  const eliminar = (id) =>
    modificar((d) => ({
      ...d,
      plantillas: d.plantillas.filter((p) => p.id !== id),
    }));

  const cerrarPanel = () => {
    setPanel(null);
    limpiarFormulario();
  };

  const botonNueva = (
    <Boton
      onClick={() => setPanel("crear")}
      aria-pressed={panel === "crear"}
      className="pl-4.5"
    >
      <IconoMas className="h-4 w-4" />
      Nueva plantilla
    </Boton>
  );

  return (
    <div className="space-y-8">
      <Encabezado
        titulo="Plantillas de checklist"
        descripcion="Ítems que revisan los técnicos según el servicio, para cada clínica."
        acciones={
          clinica && !cerrada && (
          <>
            <Boton
              variante="contorno"
              onClick={() => {
                setPanel("importar");
                limpiarFormulario();
              }}
              aria-pressed={panel === "importar"}
              className="pl-4.5"
            >
              <IconoDocumento className="h-4 w-4" />
              Importar desde Excel
            </Boton>
            {botonNueva}
          </>
          )
        }
      />

      {!clinica ? (
        <EstadoVacio
          icono={<IconoChecklist className="h-6 w-6" />}
          titulo="No hay clínicas para mostrar"
          descripcion={motivoSinClinicas(usuario, "checklists")}
        />
      ) : (
        <>
      <Campo
        as="select"
        etiqueta="Clínica"
        className="sm:max-w-md"
        value={clinica.id}
        onChange={(e) => {
          setClinicaElegida(e.target.value);
          cerrarPanel();
        }}
      >
        {clinicas.map((c) => (
          <option key={c.id} value={c.id}>
            {nombreClinica(c)}
            {clinicaCerrada(c) && " (cerrada)"}
          </option>
        ))}
      </Campo>

      {cerrada && (
        <Alerta variante="info" titulo="Clínica cerrada">
          Puedes consultar sus plantillas, pero ya no se pueden modificar.
        </Alerta>
      )}

      {panel === "crear" && !cerrada && (
        <PanelCreacion
          titulo="Nueva plantilla"
          descripcion="Ponle un nombre y agrega sus ítems. Podrás editarlos después."
          icono={<IconoChecklist className="h-5 w-5" />}
          onCerrar={cerrarPanel}
        >
          <form onSubmit={crear} className="space-y-5">
            <Campo
              etiqueta="Nombre de la plantilla"
              className="sm:max-w-md"
              placeholder="Ej. Revisión de notebooks"
              value={nombre}
              maxLength={MAX_NOMBRE_PLANTILLA}
              onChange={(e) => setNombre(e.target.value)}
            />

            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Ítems{" "}
                <span className="font-normal text-slate-500">
                  ({borrador.length})
                </span>
              </h4>
              {borrador.length > 0 ? (
                <ListaItems
                  className="mt-1"
                  items={borrador}
                  onEditar={(itemId, texto) =>
                    setBorrador((b) =>
                      b.map((i) => (i.id === itemId ? { ...i, texto } : i)),
                    )
                  }
                  onQuitar={(itemId) =>
                    setBorrador((b) => b.filter((i) => i.id !== itemId))
                  }
                  onReordenar={(itemId, hasta) =>
                    setBorrador((b) => mover(b, itemId, hasta))
                  }
                />
              ) : (
                <p className="mt-1 text-sm text-slate-500">
                  Aún no agregas ítems. Puedes crearla vacía y agregarlos
                  después.
                </p>
              )}

              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                <Campo
                  etiqueta="Nuevo ítem"
                  className="flex-1"
                  placeholder="Por ejemplo: Ventilador sin ruido"
                  value={nuevoItem}
                  maxLength={MAX_ITEM}
                  onChange={(e) => setNuevoItem(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter agrega el ítem en vez de crear la plantilla
                    if (e.key === "Enter") {
                      e.preventDefault();
                      agregarAlBorrador();
                    }
                  }}
                />
                <Boton
                  type="button"
                  variante="secundario"
                  onClick={agregarAlBorrador}
                  className="pl-4.5"
                >
                  <IconoMas className="h-4 w-4" />
                  Agregar ítem
                </Boton>
              </div>
            </div>

            {error && (
              <Alerta variante="error" role="alert">
                {error}
              </Alerta>
            )}

            <PieAcciones>
              <Boton variante="secundario" onClick={cerrarPanel}>
                Cancelar
              </Boton>
              <Boton type="submit">Crear plantilla</Boton>
            </PieAcciones>
          </form>
        </PanelCreacion>
      )}

      {panel === "importar" && !cerrada && (
        <ImportarChecklists clinica={clinica} onCerrar={cerrarPanel} />
      )}

      <Seccion
        titulo={`Plantillas de ${nombreClinica(clinica)}`}
        contador={plantillas.length}
      >
        {plantillas.length === 0 ? (
          <EstadoVacio
            icono={<IconoChecklist className="h-6 w-6" />}
            titulo="Aún no hay plantillas"
            descripcion={
              cerrada
                ? "Esta clínica se cerró sin plantillas."
                : "Crea la primera plantilla o impórtalas desde Excel para que los técnicos puedan revisar equipos."
            }
            accion={!panel && !cerrada && botonNueva}
          />
        ) : (
          <div className="space-y-4">
            {plantillas.map((p) => (
              <Plantilla
                key={p.id}
                plantilla={p}
                deServicio={esPlantillaDeServicio(p)}
                soloLectura={cerrada}
                onCambiar={(fn) => cambiar(p.id, fn)}
                onDuplicar={() => duplicar(p)}
                onEliminar={() => eliminar(p.id)}
              />
            ))}
          </div>
        )}
      </Seccion>
        </>
      )}
    </div>
  );
}
