import { createPortal } from "react-dom";
import { cx } from "./ui/cx.js";
import { LogoInacap } from "./ui/LogoInacap.jsx";

// Con más columnas que estas la hoja va horizontal, y con muchas más la letra
// se achica
const COLUMNAS_VERTICAL = 6;
const COLUMNAS_LETRA_NORMAL = 10;

// Pueden traer textos largos sin espacios
const CORTABLES = ["correo", "modelo", "numeroSerie"];
// Códigos cortos con guion
const FIJAS = ["ficha", "fecha", "numeroEquipo", "rut"];

const claseCelda = (campo) =>
  CORTABLES.includes(campo)
    ? "es-cortable"
    : FIJAS.includes(campo)
      ? "es-fija"
      : undefined;

function TablaResumen({ titulo, encabezado, filas }) {
  return (
    <section className="hoja-reporte-resumen">
      <h2>{titulo}</h2>
      <table>
        {encabezado && (
          <thead>
            <tr>
              {encabezado.map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {filas.map(([nombre, valor]) => (
            <tr key={nombre}>
              <th scope="row">{nombre}</th>
              <td>{valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// Reporte para guardar como PDF (recibe lo que arma armarReporte). No se ve en
// pantalla: al imprimir reemplaza a la página, igual que HojaQR (ver "Reporte
// en PDF" en index.css)
export default function HojaReporte({ reporte }) {
  const { titulo, encabezado, indicadores, conteos, columnas, detalle } =
    reporte;
  const orientacion =
    columnas.length > COLUMNAS_VERTICAL ? "landscape" : "portrait";

  return createPortal(
    <div className="hoja-reporte" aria-hidden="true">
      <style>{`@page { size: A4 ${orientacion}; margin: 12mm; }`}</style>

      <header className="hoja-reporte-cabecera">
        <LogoInacap iconoClassName="text-inacap" className="hoja-reporte-logo" />
        <h1>{titulo}</h1>
        {encabezado.map(([nombre, valor]) => (
          <p key={nombre}>
            <strong>{nombre}:</strong> {valor}
          </p>
        ))}
      </header>

      {indicadores.length > 0 && (
        <TablaResumen titulo="Indicadores" filas={indicadores} />
      )}
      {conteos.map(({ titulo: dimension, conteo }) => (
        <TablaResumen
          key={dimension}
          titulo={dimension}
          encabezado={["Valor", "Cantidad"]}
          filas={conteo.map(({ valor, cantidad }) => [valor, cantidad])}
        />
      ))}

      {columnas.length > 0 && (
        <section
          className={cx(
            "hoja-reporte-detalle",
            columnas.length > COLUMNAS_LETRA_NORMAL && "es-ancha",
          )}
        >
          <h2>Detalle por ficha</h2>
          <table>
            <thead>
              <tr>
                {columnas.map((c) => (
                  <th key={c.campo}>{c.titulo}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detalle.map((fila, i) => (
                <tr key={i}>
                  {fila.map((valor, j) => (
                    <td
                      key={columnas[j].campo}
                      className={claseCelda(columnas[j].campo)}
                    >
                      {valor}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>,
    document.body,
  );
}
