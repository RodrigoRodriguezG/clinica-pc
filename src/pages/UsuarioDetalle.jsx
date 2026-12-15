import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApp } from "../store.jsx";
import { ETIQUETA_PERMISO } from "../constantes.js";
import {
  alternarPermiso,
  nombreRol,
  permisoFijo,
  puedeCambiarSusPermisos,
} from "../lib/roles.js";
import {
  aplicarRol,
  cambiarActivo,
  motivoBloqueoCambioRol,
} from "../lib/usuarios.js";
import { perteneceATodas } from "../lib/sedes.js";
import ClaveUsuario from "../components/ClaveUsuario.jsx";
import DatosUsuario from "../components/DatosUsuario.jsx";
import CasillasPermisos from "../components/CasillasPermisos.jsx";
import ConfirmarBaja from "../components/ConfirmarBaja.jsx";
import OpcionesSede from "../components/OpcionesSede.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EnlaceVolver from "../components/ui/EnlaceVolver.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Insignia from "../components/ui/Insignia.jsx";
import Seccion from "../components/ui/Seccion.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import { IconoUsuarios } from "../components/ui/iconos.jsx";

const TOTAL_PERMISOS = Object.keys(ETIQUETA_PERMISO).length;

export default function UsuarioDetalle() {
  const { usuarioId } = useParams();
  const { datos } = useApp();
  const u = datos.usuarios.find((x) => x.id === usuarioId);

  if (!u) {
    return (
      <div className="mx-auto max-w-xl">
        <EstadoVacio
          icono={<IconoUsuarios className="h-6 w-6" />}
          titulo="Usuario no encontrado"
          descripcion="Puede que el enlace sea incorrecto o que la cuenta ya no exista."
          accion={
            <Boton as={Link} to="/usuarios">
              Volver a usuarios
            </Boton>
          }
        />
      </div>
    );
  }
  return <EditarUsuario key={u.id} u={u} />;
}

function EditarUsuario({ u }) {
  const { datos, actualizar, usuario: yo } = useApp();
  const [rolPendiente, setRolPendiente] = useState(null); // por confirmar

  const [confirmarBaja, setConfirmarBaja] = useState(false);

  const esYo = u.id === yo.id;
  const permisosBloqueados = esYo && !puedeCambiarSusPermisos(yo);
  const bloqueoRol = motivoBloqueoCambioRol(datos, u, yo);
  const opcionesRol = [...datos.roles].sort((a, b) =>
    a.nombre.localeCompare(b.nombre),
  );

  // Aplica un cambio a este usuario
  const modificar = (fn) =>
    actualizar((d) => ({
      ...d,
      usuarios: d.usuarios.map((x) => (x.id === u.id ? fn(x, d) : x)),
    }));

  const alternar = () => {
    actualizar((d) => cambiarActivo(d, [u.id], !u.activo));
    setConfirmarBaja(false);
  };

  // Cambio de rol con confirmación; se vuelve a validar al aplicarlo
  const confirmarRol = () => {
    if (!motivoBloqueoCambioRol(datos, u, yo))
      modificar((x, d) => aplicarRol(d, x, rolPendiente));
    setRolPendiente(null);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        {/* También se llega desde los participantes de una clínica */}
        <EnlaceVolver a="/usuarios">Volver al listado</EnlaceVolver>
        <Encabezado
          eyebrow={nombreRol(datos, u.rol)}
          titulo={esYo ? `${u.nombre} (tú)` : u.nombre}
          descripcion={<span className="wrap-anywhere">{u.correo}</span>}
          acciones={
            <>
              <Insignia tono={u.activo ? "exito" : "neutral"}>
                {u.activo ? "Activo" : "Inactivo"}
              </Insignia>
              {!esYo && (
                <Boton
                  variante={u.activo ? "peligro-enlace" : "secundario"}
                  onClick={() => (u.activo ? setConfirmarBaja(true) : alternar())}
                  className="ml-2"
                >
                  {u.activo ? "Dar de baja" : "Reactivar"}
                </Boton>
              )}
            </>
          }
        />
        {confirmarBaja && (
          <ConfirmarBaja
            usuarios={[u]}
            onConfirmar={alternar}
            onCancelar={() => setConfirmarBaja(false)}
          />
        )}
      </div>

      <DatosUsuario u={u} modificar={modificar} />

      <Seccion titulo="Rol y sede">
        <Tarjeta className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <Campo
            as="select"
            etiqueta="Rol"
            value={rolPendiente ?? u.rol}
            disabled={Boolean(bloqueoRol)}
            ayuda={bloqueoRol ?? undefined}
            onChange={(e) =>
              setRolPendiente(e.target.value === u.rol ? null : e.target.value)
            }
          >
            {opcionesRol.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </Campo>
          {/* La sede define qué clínicas ve con los permisos "de su sede" */}
          <Campo
            as="select"
            etiqueta="Sede"
            value={perteneceATodas(u) ? "" : (u.sede ?? "")}
            disabled={perteneceATodas(u)}
            ayuda={
              perteneceATodas(u)
                ? "El administrador pertenece a todas las clínicas."
                : undefined
            }
            onChange={(e) => {
              const sede = e.target.value;
              modificar((x) => ({ ...x, sede }));
            }}
          >
            <OpcionesSede todas={perteneceATodas(u)} />
          </Campo>

          {rolPendiente && (
            <Alerta
              variante="aviso"
              role="alert"
              titulo="Confirmar cambio de rol"
              className="sm:col-span-2"
              acciones={
                <>
                  <Boton tamano="sm" onClick={confirmarRol}>
                    Sí, cambiar rol
                  </Boton>
                  <Boton
                    variante="secundario"
                    tamano="sm"
                    onClick={() => setRolPendiente(null)}
                  >
                    Cancelar
                  </Boton>
                </>
              }
            >
              ¿Cambiar a {u.nombre} de {nombreRol(datos, u.rol)} a{" "}
              <strong>{nombreRol(datos, rolPendiente)}</strong>? Sus permisos se
              reemplazarán por los del nuevo rol.
            </Alerta>
          )}
        </Tarjeta>
      </Seccion>

      <ClaveUsuario u={u} esYo={esYo} modificar={modificar} />

      <Seccion
        titulo="Permisos"
        contador={`${u.permisos.length} de ${TOTAL_PERMISOS}`}
        descripcion={
          permisosBloqueados
            ? "No puedes cambiar tus propios permisos: pídeselo a un administrador."
            : "Los cambios se guardan al marcar o desmarcar cada permiso."
        }
      >
        <Tarjeta className="p-2 sm:p-3">
          <CasillasPermisos
            permisos={u.permisos}
            contexto={`de ${u.nombre}`}
            bloqueado={(p) =>
              permisosBloqueados || (esYo && permisoFijo(u.rol, p))
            }
            motivoBloqueo={
              permisosBloqueados
                ? "No puedes cambiar tus propios permisos"
                : "No puedes quitarte este permiso"
            }
            onAlternar={(p) =>
              modificar((x) => ({
                ...x,
                permisos: alternarPermiso(x.permisos, p),
              }))
            }
          />
        </Tarjeta>
      </Seccion>
    </div>
  );
}
