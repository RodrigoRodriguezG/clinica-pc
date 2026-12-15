import { useEffect, useState } from "react";
import { useApp } from "../store.jsx";
import { ESTADOS_FICHA, SEDES } from "../constantes.js";
import { anioDeClinica, nombreClinica } from "../lib/clinicas.js";
import { formatearFecha } from "../lib/fechas.js";
import { useParametrosUrl } from "../lib/useParametrosUrl.js";
import {
  alcanceTodas,
  clinicasPermitidas,
  motivoSinClinicas,
} from "../lib/sedes.js";
import {
  DIMENSIONES,
  armarReporte,
  contarPor,
  exportarExcel,
  filasReporte,
  nombreArchivoReporte,
  puedeExportarPersonales,
  resumen,
} from "../lib/reportes.js";
import HojaReporte from "../components/HojaReporte.jsx";
import OpcionesExportar from "../components/OpcionesExportar.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import BarraFiltros from "../components/ui/BarraFiltros.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import { IconoDescargar, IconoGrafico } from "../components/ui/iconos.jsx";


// Indicador: número grande con su etiqueta (y un detalle opcional)
function Indicador({ etiqueta, valor, detalle }) {
  return (
    <Tarjeta className="p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {etiqueta}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-tinta">{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-slate-600">{detalle}</p>}
    </Tarjeta>
  );
}

// Tabla de conteo con una barra horizontal proporcional (un solo color: es una
// sola medida). El número siempre está escrito, la barra solo lo acompaña.
function TablaConteo({ titulo, conteo, total }) {
  const maximo = Math.max(...conteo.map((c) => c.cantidad), 1);
  return (
    <Tarjeta className="p-4 sm:p-5">
      <h2 className="mb-3 text-base font-semibold text-slate-900">{titulo}</h2>
      <table className="w-full text-sm">
        <caption className="sr-only">{titulo}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Valor</th>
            <th scope="col">Proporción</th>
            <th scope="col">Cantidad</th>
          </tr>
        </thead>
        <tbody>
          {conteo.map(({ valor, cantidad }) => (
            <tr key={valor} title={`${valor}: ${cantidad} de ${total}`}>
              <th
                scope="row"
                className="w-2/5 py-1.5 pr-3 text-left font-medium text-slate-700"
              >
                <span className="line-clamp-2 break-words">{valor}</span>
              </th>
              <td className="py-1.5" aria-hidden="true">
                <div className="h-2.5 w-full rounded-r bg-slate-100">
                  <div
                    className="h-full rounded-r bg-tinta-suave"
                    style={{ width: `${(cantidad / maximo) * 100}%` }}
                  />
                </div>
              </td>
              <td className="w-16 py-1.5 pl-3 text-right tabular-nums text-slate-800">
                {cantidad}
                <span className="ml-1 text-xs text-slate-500">
                  {Math.round((cantidad / total) * 100)}%
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Tarjeta>
  );
}

const FILTROS_INICIALES = {
  sede: "",
  anio: "",
  clinicaId: "",
  estado: "",
  desde: "",
  hasta: "",
};

export default function Reportes() {
  const { datos, usuario } = useApp();
  // Con el permiso de su sede solo aparecen las clínicas de esa sede
  const clinicas = clinicasPermitidas(datos, usuario, "reportes");
  const todas = alcanceTodas(usuario, "reportes");
  const [filtros, filtrar] = useParametrosUrl(FILTROS_INICIALES);
  const [error, setError] = useState("");
  const [exportando, setExportando] = useState(false);
  const [mostrarOpciones, setMostrarOpciones] = useState(false);
  // Reporte que se está imprimiendo (null si ninguno)
  const [impresion, setImpresion] = useState(null);

  // El PDF lo genera el navegador al imprimir la hoja, que ya está montada
  // cuando corre este efecto. El título de la página es el nombre sugerido
  useEffect(() => {
    if (!impresion) return undefined;
    const tituloAnterior = document.title;
    const terminar = () => setImpresion(null);
    window.addEventListener("afterprint", terminar);
    document.title = nombreArchivoReporte();
    window.print();
    return () => {
      window.removeEventListener("afterprint", terminar);
      document.title = tituloAnterior;
    };
  }, [impresion]);

  const anios = [...new Set(clinicas.map(anioDeClinica))]
    .filter(Boolean)
    .sort((a, b) => b - a);

  // Clínicas de la sede y el año elegidos (quien solo ve su sede no la elige)
  const clinicasDe = ({ sede, anio }) =>
    clinicas.filter(
      (c) =>
        (!todas || !sede || c.sede === sede) &&
        (!anio || String(anioDeClinica(c)) === anio),
    );
  const opcionesClinica = clinicasDe(filtros);
  const clinica = opcionesClinica.find((c) => c.id === filtros.clinicaId);
  const elegidas = clinica ? [clinica] : opcionesClinica;

  // Al cambiar la sede o el año, la clínica elegida puede dejar de corresponder
  const filtrarClinicas = (cambios) => {
    const sigue = clinicasDe({ ...filtros, ...cambios }).some(
      (c) => c.id === filtros.clinicaId,
    );
    filtrar(sigue ? cambios : { ...cambios, clinicaId: "" });
  };

  const filas = filasReporte(
    datos,
    elegidas.map((c) => c.id),
    usuario,
    filtros,
  );
  const r = resumen(filas);
  const textoTodas = todas
    ? "Todas las clínicas"
    : `Todas las clínicas de ${usuario.sede || "mi sede"}`;

  const hayFiltros = Object.values(filtros).some(Boolean);
  const limpiarFiltros = () => filtrar(FILTROS_INICIALES);
  const fechasInvertidas = Boolean(
    filtros.desde && filtros.hasta && filtros.desde > filtros.hasta,
  );

  const exportar = async ({ formato, secciones, columnas }) => {
    setError("");
    // Los filtros aplicados quedan escritos en el reporte
    const reporte = armarReporte(filas, {
      secciones,
      columnas,
      filtros: [
        ["Clínica", clinica ? nombreClinica(clinica) : textoTodas],
        ["Sede", todas && filtros.sede],
        ["Año", filtros.anio],
        ["Estado", filtros.estado],
        ["Desde", filtros.desde && formatearFecha(filtros.desde)],
        ["Hasta", filtros.hasta && formatearFecha(filtros.hasta)],
      ].filter(([, valor]) => valor),
    });
    if (formato === "pdf") return setImpresion(reporte);

    setExportando(true);
    try {
      await exportarExcel(reporte);
    } catch {
      setError("No se pudo generar el archivo Excel. Inténtalo de nuevo.");
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="space-y-6">
      <Encabezado
        titulo="Reportes"
        descripcion="Resumen de los equipos atendidos, exportable a Excel o PDF."
        acciones={
          !mostrarOpciones && (
            <Boton
              onClick={() => setMostrarOpciones(true)}
              disabled={filas.length === 0}
            >
              <IconoDescargar className="h-4 w-4" />
              Exportar
            </Boton>
          )
        }
      />

      <BarraFiltros hayFiltros={hayFiltros} onLimpiar={limpiarFiltros}>
        {todas && (
          <Campo
            as="select"
            etiqueta="Sede"
            value={filtros.sede}
            onChange={(e) => filtrarClinicas({ sede: e.target.value })}
          >
            <option value="">Todas las sedes</option>
            {SEDES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Campo>
        )}
        <Campo
          as="select"
          etiqueta="Año"
          value={filtros.anio}
          onChange={(e) => filtrarClinicas({ anio: e.target.value })}
        >
          <option value="">Todos los años</option>
          {anios.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Campo>
        <Campo
          as="select"
          etiqueta="Clínica"
          value={clinica?.id ?? ""}
          onChange={(e) => filtrar({ clinicaId: e.target.value })}
        >
          <option value="">{textoTodas}</option>
          {opcionesClinica.map((c) => (
            <option key={c.id} value={c.id}>
              {nombreClinica(c)}
            </option>
          ))}
        </Campo>
        <Campo
          as="select"
          etiqueta="Estado"
          value={filtros.estado}
          onChange={(e) => filtrar({ estado: e.target.value })}
        >
          <option value="">Todos los estados</option>
          {ESTADOS_FICHA.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </Campo>
        <Campo
          etiqueta="Recibidos desde"
          type="date"
          max={filtros.hasta || undefined}
          value={filtros.desde}
          onChange={(e) => filtrar({ desde: e.target.value })}
        />
        <Campo
          etiqueta="Recibidos hasta"
          type="date"
          min={filtros.desde || undefined}
          value={filtros.hasta}
          onChange={(e) => filtrar({ hasta: e.target.value })}
        />
      </BarraFiltros>

      {fechasInvertidas && (
        <Alerta variante="error" role="alert">
          La fecha "desde" no puede ser posterior a la fecha "hasta".
        </Alerta>
      )}

      {mostrarOpciones && (
        <OpcionesExportar
          cantidad={filas.length}
          conPersonales={elegidas.some((c) =>
            puedeExportarPersonales(usuario, c),
          )}
          exportando={exportando}
          onExportar={exportar}
          onCerrar={() => setMostrarOpciones(false)}
        />
      )}

      {error && (
        <Alerta variante="error" role="alert">
          {error}
        </Alerta>
      )}

      {filas.length === 0 ? (
        <EstadoVacio
          icono={<IconoGrafico className="h-6 w-6" />}
          titulo="Sin fichas para reportar"
          descripcion={
            clinicas.length === 0
              ? motivoSinClinicas(usuario, "reportes")
              : hayFiltros
                ? "Ninguna ficha coincide con los filtros elegidos."
                : "Todavía no hay equipos recepcionados."
          }
          accion={
            hayFiltros && (
              <Boton variante="secundario" onClick={limpiarFiltros}>
                Limpiar filtros
              </Boton>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Indicador etiqueta="Fichas" valor={r.total} />
            <Indicador
              etiqueta="Entregadas"
              valor={r.entregadas}
              detalle={
                r.cierreAnticipado
                  ? `${r.cierreAnticipado} con cierre anticipado`
                  : undefined
              }
            />
            <Indicador
              etiqueta="Encuestas"
              valor={r.respuestas}
              detalle={
                r.tasaRespuesta !== null
                  ? `${r.tasaRespuesta}% de las entregadas`
                  : "Sin entregas aún"
              }
            />
            <Indicador
              etiqueta="Nota promedio"
              valor={r.notaPromedio !== null ? `${r.notaPromedio} / 5` : "—"}
              detalle={
                r.conformes !== null ? `${r.conformes}% conformes` : undefined
              }
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {DIMENSIONES.map(({ campo, titulo }) => (
              <TablaConteo
                key={campo}
                titulo={titulo}
                conteo={contarPor(filas, campo)}
                total={filas.length}
              />
            ))}
          </div>
        </>
      )}

      {impresion && <HojaReporte reporte={impresion} />}
    </div>
  );
}
