import { useEffect, useRef } from "react";
import { useApp } from "../store.jsx";
import { clinicaActivaDe } from "../lib/clinicas.js";
import { fichasEnCursoDe } from "../lib/fichas.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";

const MAX_NOMBRES = 10;

const listaNombres = (usuarios) => {
  const nombres = usuarios.slice(0, MAX_NOMBRES).map((u) => u.nombre);
  const resto = usuarios.length - nombres.length;
  return nombres.join(", ") + (resto > 0 ? ` y ${resto} más` : "");
};

// Confirmación antes de dar de baja a uno o varios usuarios. Advierte quiénes
// siguen trabajando, para no dejar fuera por error al equipo actual.
// Al abrirse toma el foco, lo que también la trae a la vista si la fila estaba
// más abajo en la lista; al cerrarse, el foco vuelve al botón que la abrió.
export default function ConfirmarBaja({ usuarios, onConfirmar, onCancelar }) {
  const { datos } = useApp();
  const ref = useRef(null);

  useEffect(() => {
    const anterior = document.activeElement;
    ref.current?.focus();
    return () => {
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  const uno = usuarios.length === 1;
  const advertencias = [
    {
      texto: "En una clínica de este año",
      afectados: usuarios.filter((u) => clinicaActivaDe(datos, u)),
    },
    {
      texto: "Con equipos en trabajo",
      afectados: usuarios.filter(
        (u) => fichasEnCursoDe(datos, u.id).length > 0,
      ),
    },
  ].filter((a) => a.afectados.length > 0);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="scroll-mt-20 rounded-xl focus:outline-none"
    >
      <Alerta
        variante="aviso"
        role="alert"
        titulo={uno ? "Dar de baja" : `Dar de baja a ${usuarios.length} usuarios`}
        acciones={
          <>
            <Boton tamano="sm" variante="peligro" onClick={onConfirmar}>
              {uno ? "Sí, dar de baja" : `Sí, dar de baja a ${usuarios.length}`}
            </Boton>
            <Boton variante="secundario" tamano="sm" onClick={onCancelar}>
              Cancelar
            </Boton>
          </>
        }
      >
        {uno ? (
          <p>
            ¿Dar de baja a <strong>{usuarios[0].nombre}</strong>? No podrá
            ingresar al sistema. Su historial se conserva y puedes reactivar la
            cuenta cuando quieras.
          </p>
        ) : (
          <p>
            No podrán ingresar al sistema. Su historial se conserva y puedes
            reactivar las cuentas cuando quieras.
          </p>
        )}
        {advertencias.length > 0 && (
          <div className="mt-2">
            <p className="font-semibold">
              Atención: {uno ? "sigue trabajando" : "hay personas que siguen trabajando"}
            </p>
            <ul className="list-disc pl-5">
              {advertencias.map(({ texto, afectados }) => (
                <li key={texto}>
                  {texto}
                  {!uno && ` (${afectados.length}): ${listaNombres(afectados)}`}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Alerta>
    </div>
  );
}
