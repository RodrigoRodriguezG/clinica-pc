import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { generarClaveTemporal } from "../lib/usuarios.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Seccion from "./ui/Seccion.jsx";
import Tarjeta from "./ui/Tarjeta.jsx";

// Restablece la contraseña de alguien que la olvidó: se genera una temporal, que
// se muestra una sola vez y que la persona debe cambiar al ingresar.
export default function ClaveUsuario({ u, esYo, modificar }) {
  const [confirmar, setConfirmar] = useState(false);
  const [temporal, setTemporal] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [errorCopia, setErrorCopia] = useState("");

  useEffect(() => {
    if (!copiado) return undefined;
    const t = setTimeout(() => setCopiado(false), 2000);
    return () => clearTimeout(t);
  }, [copiado]);

  const restablecer = () => {
    const clave = generarClaveTemporal();
    modificar((x) => ({ ...x, clave, debeCambiarClave: true }));
    setTemporal(clave);
    setConfirmar(false);
    setCopiado(false);
    setErrorCopia("");
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(temporal);
      setCopiado(true);
      setErrorCopia("");
    } catch {
      setErrorCopia("No se pudo copiar. Cópiala manualmente.");
    }
  };

  return (
    <Seccion titulo="Contraseña">
      <Tarjeta className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {esYo
              ? "Cambia tu propia contraseña desde Mi cuenta."
              : u.debeCambiarClave
                ? "Tiene una contraseña temporal: deberá cambiarla al ingresar."
                : "Si la persona olvidó su contraseña, genera una temporal."}
          </p>
          {esYo ? (
            <Boton as={Link} to="/cuenta" variante="secundario">
              Ir a Mi cuenta
            </Boton>
          ) : (
            <Boton
              variante="secundario"
              onClick={() => setConfirmar(true)}
              disabled={confirmar}
            >
              Restablecer contraseña
            </Boton>
          )}
        </div>

        {confirmar && (
          <Alerta
            variante="aviso"
            role="alert"
            titulo="Restablecer contraseña"
            acciones={
              <>
                <Boton tamano="sm" onClick={restablecer}>
                  Sí, restablecer
                </Boton>
                <Boton
                  variante="secundario"
                  tamano="sm"
                  onClick={() => setConfirmar(false)}
                >
                  Cancelar
                </Boton>
              </>
            }
          >
            ¿Restablecer la contraseña de <strong>{u.nombre}</strong>? La actual
            dejará de funcionar.
          </Alerta>
        )}

        {temporal && !confirmar && (
          <Alerta
            variante="exito"
            role="status"
            titulo="Contraseña temporal"
            acciones={
              <Boton variante="secundario" tamano="sm" onClick={copiar}>
                {copiado ? "Contraseña copiada" : "Copiar contraseña"}
              </Boton>
            }
          >
            <p className="my-1 font-mono text-lg font-semibold tracking-wider select-all">
              {temporal}
            </p>
            <p>
              Entrégasela a {u.nombre}. No se volverá a mostrar al salir de esta
              página.
            </p>
            {errorCopia && <p className="font-semibold">{errorCopia}</p>}
          </Alerta>
        )}
      </Tarjeta>
    </Seccion>
  );
}
