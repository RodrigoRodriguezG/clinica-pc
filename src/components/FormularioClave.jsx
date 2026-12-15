import { useState } from "react";
import { useApp } from "../store.jsx";
import {
  LARGO_MINIMO_CLAVE,
  validarCambioClave,
  validarNuevaClave,
} from "../lib/usuarios.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";

const CLAVES_VACIAS = { actual: "", nueva: "", confirmacion: "" };

// Cambio de la contraseña propia. Con `obligatorio` no se pide la actual: es la
// temporal con la que la persona acaba de ingresar.
export default function FormularioClave({ obligatorio = false }) {
  const { actualizar, usuario: yo } = useApp();
  const [form, setForm] = useState(CLAVES_VACIAS);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  const completo =
    (obligatorio || form.actual) && form.nueva && form.confirmacion;

  const cambiar = (campo) => (e) => {
    setForm({ ...form, [campo]: e.target.value });
    setExito("");
  };

  const guardar = (e) => {
    e.preventDefault();
    const motivo = (obligatorio ? validarNuevaClave : validarCambioClave)(
      yo,
      form,
    );
    if (motivo) return setError(motivo);

    setError("");
    actualizar((d) => ({
      ...d,
      usuarios: d.usuarios.map((u) =>
        u.id === yo.id
          ? { ...u, clave: form.nueva, debeCambiarClave: false }
          : u,
      ),
    }));
    setForm(CLAVES_VACIAS);
    setExito("Contraseña actualizada. Úsala la próxima vez que ingreses.");
  };

  return (
    <form onSubmit={guardar} className="space-y-4">
      {/* Para que el gestor de contraseñas sepa a qué cuenta corresponde */}
      <input
        type="text"
        value={yo.correo}
        autoComplete="username"
        readOnly
        hidden
      />
      {!obligatorio && (
        <Campo
          etiqueta="Contraseña actual"
          type="password"
          value={form.actual}
          onChange={cambiar("actual")}
          required
          autoComplete="current-password"
          className="sm:max-w-[calc(50%-0.5rem)]"
        />
      )}
      <div className={obligatorio ? "space-y-4" : "grid gap-4 sm:grid-cols-2"}>
        <Campo
          etiqueta="Nueva contraseña"
          type="password"
          value={form.nueva}
          onChange={cambiar("nueva")}
          required
          autoComplete="new-password"
          ayuda={`Mínimo ${LARGO_MINIMO_CLAVE} caracteres.`}
        />
        <Campo
          etiqueta="Repetir nueva contraseña"
          type="password"
          value={form.confirmacion}
          onChange={cambiar("confirmacion")}
          required
          autoComplete="new-password"
        />
      </div>

      {error && (
        <Alerta variante="error" role="alert">
          {error}
        </Alerta>
      )}
      {exito && (
        <Alerta variante="exito" role="status">
          {exito}
        </Alerta>
      )}

      <div className="flex justify-end">
        <Boton
          type="submit"
          disabled={!completo}
          bloque={obligatorio}
          tamano={obligatorio ? "lg" : undefined}
        >
          {obligatorio ? "Guardar y continuar" : "Cambiar contraseña"}
        </Boton>
      </div>
    </form>
  );
}
