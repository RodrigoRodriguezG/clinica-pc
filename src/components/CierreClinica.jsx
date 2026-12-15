import { useState } from "react";
import { useApp } from "../store.jsx";
import {
  asignacionEnOtraClinica,
  cambiarCierre,
  clinicaCerrada,
  clinicaEsActiva,
  nombreClinica,
} from "../lib/clinicas.js";
import { estaAbierta } from "../lib/fichas.js";
import { puedeClinica } from "../lib/sedes.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";

// Cerrar o reabrir una clínica, con confirmación. Lo hace quien puede crear y
// editar clínicas (de todas las sedes o de la suya)
export default function CierreClinica({ clinica }) {
  const { datos, actualizar, usuario } = useApp();
  const [confirmando, setConfirmando] = useState(false);

  const cerrada = clinicaCerrada(clinica);
  // Una clínica programada aún no empieza: no hay nada que cerrar
  if (
    !puedeClinica(usuario, clinica, "clinicas") ||
    (!cerrada && !clinicaEsActiva(clinica))
  )
    return null;

  const pendientes = datos.fichas.filter(
    (f) => f.clinicaId === clinica.id && estaAbierta(datos, f),
  ).length;
  // Nadie trabaja en dos clínicas del mismo año: quien pasó a otra mientras
  // esta estaba cerrada impide reabrirla
  const enOtra = !cerrada
    ? []
    : (clinica.personalIds ?? [])
        .map((id) => ({
          usuario: datos.usuarios.find((u) => u.id === id),
          otra: asignacionEnOtraClinica(datos, clinica, id),
        }))
        .filter((x) => x.usuario && x.otra);

  const aplicar = () => {
    if (enOtra.length > 0) return;
    actualizar((d) => cambiarCierre(d, clinica.id, !cerrada));
    setConfirmando(false);
  };

  const accion = cerrada ? "Reabrir clínica" : "Cerrar clínica";

  return (
    <div className="mt-5 border-t border-slate-100 pt-5">
      {!confirmando ? (
        <Boton variante="secundario" onClick={() => setConfirmando(true)}>
          {accion}
        </Boton>
      ) : enOtra.length > 0 ? (
        <Alerta
          variante="aviso"
          role="alert"
          titulo="No se puede reabrir todavía"
          acciones={
            <Boton
              variante="secundario"
              tamano="sm"
              onClick={() => setConfirmando(false)}
            >
              Entendido
            </Boton>
          }
        >
          <p>
            Cada persona trabaja en una sola clínica por año. Para reabrir esta,
            primero quita de la otra a:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {enOtra.map(({ usuario: u, otra }) => (
              <li key={u.id}>
                {u.nombre}, asignado a {nombreClinica(otra)}
              </li>
            ))}
          </ul>
        </Alerta>
      ) : (
        <Alerta
          variante="aviso"
          role="alert"
          titulo={accion}
          acciones={
            <>
              <Boton
                tamano="sm"
                variante={cerrada ? undefined : "peligro"}
                onClick={aplicar}
              >
                {cerrada ? "Sí, reabrir" : "Sí, cerrar"}
              </Boton>
              <Boton
                variante="secundario"
                tamano="sm"
                onClick={() => setConfirmando(false)}
              >
                Cancelar
              </Boton>
            </>
          }
        >
          {cerrada ? (
            <p>
              Se podrán modificar otra vez su personal, sus checklists y sus
              fichas pendientes.
            </p>
          ) : (
            <>
              <p>
                No se podrán recibir equipos ni modificar su personal, sus
                checklists o sus fichas, y su QR de inscripción dejará de
                funcionar. Puedes reabrirla cuando quieras.
              </p>
              {pendientes > 0 && (
                <p className="mt-2 font-semibold">
                  {pendientes === 1
                    ? "Queda 1 ficha pendiente: no se podrá terminar mientras la clínica esté cerrada."
                    : `Quedan ${pendientes} fichas pendientes: no se podrán terminar mientras la clínica esté cerrada.`}
                </p>
              )}
            </>
          )}
        </Alerta>
      )}
    </div>
  );
}
