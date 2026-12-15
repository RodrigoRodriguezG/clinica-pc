import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useApp } from "../store.jsx";
import { ETIQUETA_PERMISO } from "../constantes.js";
import {
  alternarPermiso,
  buscarRol,
  eliminarRol,
  guardarRol,
  motivoBloqueoEliminar,
  permisoFijo,
  puedeCambiarSusPermisos,
  usuariosConRol,
  validarNombreRol,
} from "../lib/roles.js";
import CasillasPermisos from "../components/CasillasPermisos.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EnlaceVolver from "../components/ui/EnlaceVolver.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Seccion from "../components/ui/Seccion.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import { IconoBasura, IconoEscudo } from "../components/ui/iconos.jsx";

const TOTAL_PERMISOS = Object.keys(ETIQUETA_PERMISO).length;

const mismosPermisos = (a, b) =>
  a.length === b.length && a.every((p) => b.includes(p));

export default function RolDetalle() {
  const { rolId } = useParams();
  const { datos } = useApp();
  const rol = buscarRol(datos, rolId);

  if (!rol) {
    return (
      <div className="mx-auto max-w-xl">
        <EstadoVacio
          icono={<IconoEscudo className="h-6 w-6" />}
          titulo="Rol no encontrado"
          descripcion="Puede que el enlace sea incorrecto o que el rol ya no exista."
          accion={
            <Boton as={Link} to="/roles">
              Volver a roles
            </Boton>
          }
        />
      </div>
    );
  }
  return <EditarRol key={rol.id} rol={rol} />;
}

function EditarRol({ rol }) {
  const { datos, actualizar, usuario: yo } = useApp();
  const navegar = useNavigate();
  const { state } = useLocation();
  // Cambios sin guardar; null = igual a lo guardado
  const [borrador, setBorrador] = useState(null);
  const nombre = borrador?.nombre ?? rol.nombre;
  const permisos = borrador?.permisos ?? rol.permisos;
  const [aplicar, setAplicar] = useState(true);
  const [error, setError] = useState("");
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);

  const usuarios = usuariosConRol(datos, rol.id);
  const bloqueoBorrar = motivoBloqueoEliminar(datos, rol);
  const hayCambios =
    nombre.trim() !== rol.nombre || !mismosPermisos(permisos, rol.permisos);

  const descartar = () => {
    setBorrador(null);
    setAplicar(true);
    setError("");
  };

  const guardar = () => {
    const motivo = validarNombreRol(datos, nombre, rol.id);
    if (motivo) return setError(motivo);
    actualizar((d) =>
      guardarRol(d, rol.id, { nombre, permisos }, aplicar, yo.id),
    );
    descartar();
  };

  const borrar = () => {
    if (bloqueoBorrar) return setConfirmarBorrar(false);
    actualizar((d) => eliminarRol(d, rol.id));
    navegar(state?.volver ?? "/roles", { replace: true });
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <EnlaceVolver a="/roles">Volver a roles</EnlaceVolver>
        <Encabezado
          titulo={rol.nombre}
          descripcion={`${usuarios.length} ${usuarios.length === 1 ? "usuario" : "usuarios"} con este rol.`}
          acciones={
            <Boton
              variante="peligro-enlace"
              onClick={() => setConfirmarBorrar(true)}
              disabled={Boolean(bloqueoBorrar)}
            >
              <IconoBasura className="h-4 w-4" />
              Eliminar
            </Boton>
          }
        />
        {bloqueoBorrar && (
          <p className="text-xs text-slate-500">
            No se puede eliminar: {bloqueoBorrar}
          </p>
        )}
        {confirmarBorrar && (
          <Alerta
            variante="aviso"
            role="alert"
            titulo="Eliminar rol"
            acciones={
              <>
                <Boton tamano="sm" variante="peligro" onClick={borrar}>
                  Sí, eliminar
                </Boton>
                <Boton
                  variante="secundario"
                  tamano="sm"
                  onClick={() => setConfirmarBorrar(false)}
                >
                  Cancelar
                </Boton>
              </>
            }
          >
            ¿Eliminar el rol <strong>{rol.nombre}</strong>? Esta acción no se
            puede deshacer.
          </Alerta>
        )}
      </div>

      <Seccion titulo="Nombre">
        <Tarjeta className="p-4 sm:p-5">
          <Campo
            etiqueta="Nombre del rol"
            value={nombre}
            onChange={(e) => setBorrador({ nombre: e.target.value, permisos })}
            autoComplete="off"
            className="sm:max-w-sm"
          />
        </Tarjeta>
      </Seccion>

      <Seccion
        titulo="Permisos"
        contador={`${permisos.length} de ${TOTAL_PERMISOS}`}
      >
        <Tarjeta className="p-2 sm:p-3">
          <CasillasPermisos
            permisos={permisos}
            contexto={`en ${rol.nombre}`}
            bloqueado={(p) => permisoFijo(rol.id, p)}
            motivoBloqueo="El administrador siempre conserva este permiso"
            onAlternar={(p) =>
              setBorrador({ nombre, permisos: alternarPermiso(permisos, p) })
            }
          />
        </Tarjeta>
      </Seccion>

      {/* Fijo al pie para que se vea al cambiar cualquier permiso */}
      {(hayCambios || error) && (
        <div className="sticky bottom-4 z-10 space-y-2">
          {error && (
            <Alerta variante="error" role="alert">
              {error}
            </Alerta>
          )}
          <Alerta
            variante="info"
            titulo="Cambios sin guardar"
            className="shadow-elevada"
            acciones={
              <>
                <Boton tamano="sm" onClick={guardar}>
                  Guardar cambios
                </Boton>
                <Boton variante="secundario" tamano="sm" onClick={descartar}>
                  Descartar
                </Boton>
              </>
            }
          >
            {usuarios.length > 0 ? (
              <label className="mt-1 flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0"
                  checked={aplicar}
                  onChange={(e) => setAplicar(e.target.checked)}
                />
                <span>
                  Aplicar también a{" "}
                  {usuarios.length === 1
                    ? "el usuario"
                    : `los ${usuarios.length} usuarios`}{" "}
                  con este rol. Si lo desmarcas, solo cambia para las próximas
                  asignaciones.
                  {rol.id === yo.rol &&
                    !puedeCambiarSusPermisos(yo) &&
                    " Tus propios permisos no cambian."}
                </span>
              </label>
            ) : (
              "Nadie tiene este rol todavía; los cambios aplican a las próximas asignaciones."
            )}
          </Alerta>
        </div>
      )}
    </div>
  );
}
