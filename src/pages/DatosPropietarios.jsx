import { useState } from "react";
import { useApp } from "../store.jsx";
import { COMUNAS_BIOBIO } from "../constantes.js";
import { formatearRut, mismoRut, validarRut } from "../lib/rut.js";
import { nombreCompleto } from "../lib/texto.js";
import {
  borrarPropietario,
  equiposDePropietario,
  equiposSinEntregar,
  limpiarContacto,
  tieneAtencionAbierta,
  validarContacto,
} from "../lib/propietarios.js";
import SelectorComuna from "../components/SelectorComuna.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import Seccion from "../components/ui/Seccion.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";

function FormularioContacto({ propietario }) {
  const { actualizar } = useApp();
  const [form, setForm] = useState(() => limpiarContacto(propietario));
  const [error, setError] = useState("");
  const [guardado, setGuardado] = useState(false);

  const limpio = limpiarContacto(form);
  const actual = limpiarContacto(propietario);
  const hayCambios = Object.keys(limpio).some((c) => limpio[c] !== actual[c]);

  const cambiarCampo = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setError("");
    setGuardado(false);
  };
  const cambiar = (campo) => (e) => cambiarCampo(campo, e.target.value);

  const guardar = (e) => {
    e.preventDefault();
    const motivo = validarContacto(limpio);
    if (motivo) return setError(motivo);
    actualizar((d) => ({
      ...d,
      propietarios: d.propietarios.map((p) =>
        p.id === propietario.id ? { ...p, ...limpio } : p,
      ),
    }));
    setForm(limpio);
    setGuardado(true);
  };

  return (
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
          etiqueta="Apellido paterno"
          value={form.apellidoPaterno}
          onChange={cambiar("apellidoPaterno")}
          required
          autoComplete="off"
        />
        <Campo
          etiqueta="Apellido materno"
          value={form.apellidoMaterno}
          onChange={cambiar("apellidoMaterno")}
          required
          autoComplete="off"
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
        <Campo
          etiqueta="Teléfono"
          type="tel"
          value={form.telefono}
          onChange={cambiar("telefono")}
          required
          inputMode="tel"
          autoComplete="off"
          ayuda="Celular chileno de 8 o 9 dígitos."
        />
        <SelectorComuna
          valor={form.comuna}
          onChange={(comuna) => cambiarCampo("comuna", comuna)}
          error={Boolean(error) && !COMUNAS_BIOBIO.includes(form.comuna)}
        />
        <Campo
          etiqueta="Sector (opcional)"
          value={form.sector}
          onChange={cambiar("sector")}
          autoComplete="off"
        />
      </div>

      {error && (
        <Alerta variante="error" role="alert">
          {error}
        </Alerta>
      )}
      {guardado && (
        <Alerta variante="exito" role="status">
          Datos guardados.
        </Alerta>
      )}

      <div className="flex justify-end">
        <Boton type="submit" disabled={!hayCambios}>
          Guardar datos
        </Boton>
      </div>
    </form>
  );
}

function EliminarDatos({ propietario, onEliminado }) {
  const { datos, actualizar } = useApp();
  const [confirmando, setConfirmando] = useState(false);
  const sinEntregar = equiposSinEntregar(datos, propietario.id);

  if (tieneAtencionAbierta(datos, propietario.id))
    return (
      <Alerta variante="aviso" titulo="Aún no se puede eliminar">
        Tiene un equipo en atención y se necesita su contacto para entregarlo.
        Podrás eliminar sus datos cuando la atención termine.
      </Alerta>
    );

  if (!confirmando)
    return (
      <Boton variante="peligro" onClick={() => setConfirmando(true)}>
        Eliminar datos personales
      </Boton>
    );

  return (
    <Alerta
      variante="error"
      role="alert"
      titulo="Eliminar datos personales"
      acciones={
        <>
          <Boton
            variante="peligro"
            tamano="sm"
            onClick={() => {
              actualizar((d) => borrarPropietario(d, propietario.id));
              onEliminado();
            }}
          >
            Sí, eliminar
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
      ¿Eliminar los datos de {nombreCompleto(propietario)} en todas las sedes?
      También se borran sus equipos que nunca se recibieron. Esta acción no se
      puede deshacer.
      {sinEntregar.length > 0 && (
        <strong className="mt-2 block">
          No hay registro de que retirara{" "}
          {sinEntregar.map((e) => e.numeroEquipo).join(", ")}. Si lo eliminas,
          no podrás contactar a la persona para devolvérselo.
        </strong>
      )}
    </Alerta>
  );
}

// Corrige o elimina los datos de un propietario que lo pide. Se llega por el RUT
// completo: no hay una lista, para no mostrar los datos de los demás
export default function DatosPropietarios() {
  const { datos } = useApp();
  const [rut, setRut] = useState("");
  const [error, setError] = useState("");
  const [propietarioId, setPropietarioId] = useState(null);
  const [eliminado, setEliminado] = useState(false);
  const propietario = datos.propietarios.find((p) => p.id === propietarioId);

  const cambiarRut = (e) => {
    setRut(e.target.value);
    setError("");
    setPropietarioId(null);
    setEliminado(false);
  };

  const buscar = (e) => {
    e.preventDefault();
    setEliminado(false);
    if (!validarRut(rut))
      return setError("Ingresa un RUT válido (ej. 12.345.678-5).");
    setRut(formatearRut(rut));
    const encontrado = datos.propietarios.find((p) => mismoRut(p.rut, rut));
    if (!encontrado) return setError("No hay un propietario con ese RUT.");
    setPropietarioId(encontrado.id);
  };

  const nEquipos =
    propietario && equiposDePropietario(datos, propietario.id).length;

  return (
    <div className="space-y-8">
      <Encabezado
        titulo="Datos de propietarios"
        descripcion="Corrige o elimina los datos de una persona cuando ella lo pida. Comprueba antes su cédula."
      />

      <form
        onSubmit={buscar}
        className="flex flex-col gap-3 sm:max-w-lg sm:flex-row sm:items-start"
      >
        <Campo
          etiqueta="RUT del propietario"
          placeholder="12.345.678-5"
          className="flex-1"
          value={rut}
          onChange={cambiarRut}
          error={error}
          required
          autoComplete="off"
          autoCapitalize="characters"
        />
        <Boton type="submit" className="sm:mt-6.5">
          Buscar
        </Boton>
      </form>

      {eliminado && (
        <Alerta variante="exito" role="status">
          Se eliminaron los datos personales. Las fichas de sus equipos se
          conservan sin nombre ni contacto.
        </Alerta>
      )}

      {propietario && (
        <div key={propietario.id} className="space-y-8">
          <Seccion
            titulo={nombreCompleto(propietario)}
            descripcion={`RUT ${propietario.rut} · ${nEquipos} ${nEquipos === 1 ? "equipo inscrito" : "equipos inscritos"}`}
          >
            <Tarjeta className="p-4 sm:p-5">
              <FormularioContacto propietario={propietario} />
            </Tarjeta>
          </Seccion>

          <Seccion
            titulo="Eliminar sus datos"
            descripcion="También retira su autorización. Las fichas de sus equipos se conservan sin nombre ni contacto."
          >
            <EliminarDatos
              propietario={propietario}
              onEliminado={() => {
                setPropietarioId(null);
                setRut("");
                setEliminado(true);
              }}
            />
          </Seccion>
        </div>
      )}
    </div>
  );
}
