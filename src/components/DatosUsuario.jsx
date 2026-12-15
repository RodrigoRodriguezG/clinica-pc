import { useState } from "react";
import { useApp } from "../store.jsx";
import { formatearRut } from "../lib/rut.js";
import { limpiarDatosUsuario, validarDatosUsuario } from "../lib/usuarios.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import Campo from "./ui/Campo.jsx";
import Seccion from "./ui/Seccion.jsx";
import Tarjeta from "./ui/Tarjeta.jsx";

// Nombre, RUT y correo de un usuario. Solo los edita quien gestiona usuarios.
export default function DatosUsuario({ u, modificar }) {
  const { datos } = useApp();
  const [form, setForm] = useState({
    nombre: u.nombre,
    rut: u.rut,
    correo: u.correo,
  });
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  const limpios = limpiarDatosUsuario(form);
  const cambiaCorreo = limpios.correo !== u.correo;
  const hayCambios =
    cambiaCorreo || limpios.nombre !== u.nombre || limpios.rut !== u.rut;

  const cambiar = (campo) => (e) => {
    setForm({ ...form, [campo]: e.target.value });
    setError("");
    setExito("");
  };

  const guardar = (e) => {
    e.preventDefault();
    const motivo = validarDatosUsuario(datos, form, u.id);
    if (motivo) return setError(motivo);

    modificar((x) => ({ ...x, ...limpios }));
    setForm(limpios);
    setExito(
      cambiaCorreo
        ? "Datos guardados. Desde ahora se ingresa con el nuevo correo."
        : "Datos guardados.",
    );
  };

  return (
    <Seccion
      titulo="Datos personales"
      descripcion="El correo es con el que la persona ingresa al sistema."
    >
      <Tarjeta className="p-4 sm:p-5">
        <form onSubmit={guardar} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Nombre"
              value={form.nombre}
              onChange={cambiar("nombre")}
              required
              autoComplete="off"
            />
            <Campo
              etiqueta="RUT"
              placeholder="12.345.678-5"
              value={form.rut}
              onChange={cambiar("rut")}
              onBlur={() =>
                setForm((prev) => ({ ...prev, rut: formatearRut(prev.rut) }))
              }
              required
              autoComplete="off"
              autoCapitalize="characters"
              ayuda={u.rut ? undefined : "Sin RUT: falta completarlo."}
            />
            <Campo
              etiqueta="Correo"
              type="email"
              value={form.correo}
              onChange={cambiar("correo")}
              required
              inputMode="email"
              autoComplete="off"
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
            <Boton type="submit" disabled={!hayCambios}>
              Guardar datos
            </Boton>
          </div>
        </form>
      </Tarjeta>
    </Seccion>
  );
}
