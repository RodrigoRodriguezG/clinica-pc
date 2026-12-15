import { useId, useState } from "react";
import {
  COLUMNAS_DETALLE,
  COLUMNAS_PERSONALES,
  SECCIONES_RESUMEN,
} from "../lib/reportes.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Chips from "./ui/Chips.jsx";
import PanelCreacion, { PieAcciones } from "./ui/PanelCreacion.jsx";
import { IconoDescargar } from "./ui/iconos.jsx";

const campos = (opciones) => opciones.map((o) => o.campo);

// Casillas de un grupo, con un botón para marcarlas o quitarlas todas
function GrupoCasillas({ titulo, ayuda, opciones, marcados, onCambiar }) {
  const id = useId();
  const todos = marcados.length === opciones.length;

  const alternar = (campo) =>
    onCambiar(
      marcados.includes(campo)
        ? marcados.filter((c) => c !== campo)
        : [...marcados, campo],
    );

  return (
    <div role="group" aria-labelledby={id} className="py-4">
      <div className="flex items-center justify-between gap-3 px-2">
        <div className="min-w-0">
          <p id={id} className="text-sm font-semibold text-slate-900">
            {titulo}
            <span className="ml-2 text-xs font-normal tabular-nums text-slate-500">
              {marcados.length} de {opciones.length}
            </span>
          </p>
          {ayuda && <p className="text-xs text-slate-600">{ayuda}</p>}
        </div>
        <Boton
          variante="enlace"
          className="shrink-0"
          onClick={() => onCambiar(todos ? [] : campos(opciones))}
          aria-label={`${todos ? "Quitar todo" : "Marcar todo"}: ${titulo}`}
        >
          {todos ? "Quitar todo" : "Marcar todo"}
        </Boton>
      </div>
      <div className="grid gap-x-1 sm:grid-cols-2 lg:grid-cols-3">
        {opciones.map(({ campo, titulo: texto }) => (
          <label
            key={campo}
            className="flex min-h-8 cursor-pointer items-center gap-3 rounded-md px-2 py-1 text-sm transition-colors duration-150 hover:bg-slate-50 pointer-coarse:min-h-11"
          >
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0"
              checked={marcados.includes(campo)}
              onChange={() => alternar(campo)}
            />
            {texto}
          </label>
        ))}
      </div>
    </div>
  );
}

// Panel para elegir qué lleva el reporte y en qué formato. Parte con todo
// marcado menos los datos personales, que hay que pedir cada vez
export default function OpcionesExportar({
  cantidad,
  conPersonales,
  exportando,
  onExportar,
  onCerrar,
}) {
  const [formato, setFormato] = useState("excel");
  const [secciones, setSecciones] = useState(() => campos(SECCIONES_RESUMEN));
  const [columnas, setColumnas] = useState(() => campos(COLUMNAS_DETALLE));
  const [marcadosPersonales, setPersonales] = useState([]);
  // Al cambiar los filtros puede dejar de tener acceso a estos datos
  const personales = conPersonales ? marcadosPersonales : [];

  const nadaMarcado =
    secciones.length + columnas.length + personales.length === 0;

  const enviar = (e) => {
    e.preventDefault();
    onExportar({
      formato,
      secciones,
      columnas: [...columnas, ...personales],
    });
  };

  return (
    <PanelCreacion
      titulo="Exportar reporte"
      descripcion={`Elige qué incluir. Con los filtros actuales: ${cantidad} ficha(s).`}
      icono={<IconoDescargar className="h-5 w-5" />}
      onCerrar={onCerrar}
    >
      <form onSubmit={enviar}>
        <div className="space-y-2 px-2 pb-4">
          <p className="text-sm font-semibold text-slate-900">Formato</p>
          <Chips
            etiqueta="Formato"
            valor={formato}
            onChange={setFormato}
            opciones={[
              { valor: "excel", texto: "Excel" },
              { valor: "pdf", texto: "PDF" },
            ]}
          />
          {formato === "pdf" && (
            <p className="text-xs text-slate-600">
              Se abrirá la ventana de impresión: elige "Guardar como PDF" como
              destino.
            </p>
          )}
        </div>

        <div className="divide-y divide-slate-200 border-t border-slate-200">
          <GrupoCasillas
            titulo="Resumen"
            ayuda="Totales y conteos."
            opciones={SECCIONES_RESUMEN}
            marcados={secciones}
            onCambiar={setSecciones}
          />
          <GrupoCasillas
            titulo="Detalle por ficha"
            ayuda="Una fila por ficha, con las columnas marcadas."
            opciones={COLUMNAS_DETALLE}
            marcados={columnas}
            onCambiar={setColumnas}
          />
          {conPersonales && (
            <GrupoCasillas
              titulo="Datos personales del propietario"
              ayuda="Se agregan como columnas del detalle."
              opciones={COLUMNAS_PERSONALES}
              marcados={personales}
              onCambiar={setPersonales}
            />
          )}
        </div>

        {personales.length > 0 && (
          <Alerta
            variante="aviso"
            titulo="El archivo tendrá datos personales"
            role="status"
          >
            Los propietarios autorizaron su uso únicamente para la gestión de la
            Clínica del PC (Ley 19.628). No lo compartas con otros fines. Solo
            se incluyen los de las clínicas cuyas fichas puedes ver.
          </Alerta>
        )}

        <PieAcciones>
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton
            type="submit"
            disabled={nadaMarcado || cantidad === 0 || exportando}
          >
            <IconoDescargar className="h-4 w-4" />
            {exportando
              ? "Generando…"
              : formato === "pdf"
                ? "Exportar PDF"
                : "Exportar Excel"}
          </Boton>
        </PieAcciones>
      </form>
    </PanelCreacion>
  );
}
