import { useEffect, useRef } from "react";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";

// Confirmación antes de dar de baja a un usuario. Al abrirse toma el foco, lo
// que también la trae a la vista si la fila estaba más abajo en la lista; al
// cerrarse, el foco vuelve al botón que la abrió.
export default function ConfirmarBaja({ usuario, onConfirmar, onCancelar }) {
  const ref = useRef(null);

  useEffect(() => {
    const anterior = document.activeElement;
    ref.current?.focus();
    return () => {
      if (anterior?.isConnected) anterior.focus();
    };
  }, []);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="scroll-mt-20 rounded-xl focus:outline-none"
    >
      <Alerta
        variante="aviso"
        role="alert"
        titulo="Dar de baja"
        acciones={
          <>
            <Boton tamano="sm" variante="peligro" onClick={onConfirmar}>
              Sí, dar de baja
            </Boton>
            <Boton variante="secundario" tamano="sm" onClick={onCancelar}>
              Cancelar
            </Boton>
          </>
        }
      >
        ¿Dar de baja a <strong>{usuario.nombre}</strong>? No podrá ingresar al
        sistema. Su historial se conserva y puedes reactivar la cuenta cuando
        quieras.
      </Alerta>
    </div>
  );
}
