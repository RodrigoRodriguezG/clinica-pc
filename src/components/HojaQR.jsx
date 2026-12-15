import { createPortal } from "react-dom";
import { LogoInacap } from "./ui/LogoInacap.jsx";

// Hoja A4 para imprimir y pegar, con el formato de la hoja del QR de
// actas-inacap. No se ve en pantalla: al imprimir reemplaza a la página (ver
// "Hoja del QR" en index.css). Va fuera de #root para poder ocultarlo entero.
// A propósito no muestra el enlace: el propietario solo necesita escanear
export default function HojaQR({ imagen, titulo, instruccion, datos }) {
  return createPortal(
    <div className="hoja-qr" aria-hidden="true">
      {/* Solo mientras la hoja está montada, para no afectar otras páginas.
          Sin margen, el navegador no agrega su fecha ni la URL */}
      <style>{"@page { size: A4 portrait; margin: 0; }"}</style>

      <div className="hoja-qr-cabecera">
        <LogoInacap iconoClassName="text-inacap" className="hoja-qr-logo" />
      </div>
      <p className="hoja-qr-titulo">{titulo}</p>
      <div className="hoja-qr-codigo">
        {imagen && <img src={imagen} alt="" />}
      </div>
      <p className="hoja-qr-instruccion">{instruccion}</p>
      <div className="hoja-qr-datos">
        {datos.map((dato) => (
          <p key={dato}>{dato}</p>
        ))}
      </div>

      <p className="hoja-qr-sitio">www.inacap.cl</p>
      <div className="hoja-qr-franja" />
    </div>,
    document.body,
  );
}
