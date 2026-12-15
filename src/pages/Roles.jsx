import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../store.jsx";
import { ETIQUETA_PERMISO } from "../constantes.js";
import { ordenarFilas } from "../lib/orden.js";
import {
  alternarPermiso,
  crearRol,
  eliminarRol,
  motivoBloqueoEliminar,
  usuariosConRol,
  validarNombreRol,
} from "../lib/roles.js";
import { normalizar } from "../lib/texto.js";
import { useParametrosUrl } from "../lib/useParametrosUrl.js";
import CasillasPermisos from "../components/CasillasPermisos.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import BarraFiltros from "../components/ui/BarraFiltros.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Total from "../components/ui/Total.jsx";
import Paso from "../components/ui/Paso.jsx";
import PanelCreacion, {
  PieAcciones,
} from "../components/ui/PanelCreacion.jsx";
import Tabla, { DatoSecundario } from "../components/ui/Tabla.jsx";
import { IconoEscudo, IconoMas } from "../components/ui/iconos.jsx";

const TOTAL_PERMISOS = Object.keys(ETIQUETA_PERMISO).length;

function NuevoRol({ onCerrar }) {
  const { datos, actualizar } = useApp();
  const [nombre, setNombre] = useState("");
  const [base, setBase] = useState("");
  const [permisos, setPermisos] = useState([]);
  const [error, setError] = useState("");

  const elegirBase = (id) => {
    setBase(id);
    const rol = datos.roles.find((r) => r.id === id);
    if (rol) setPermisos([...rol.permisos]);
  };

  const crear = (e) => {
    e.preventDefault();
    const motivo = validarNombreRol(datos, nombre);
    if (motivo) return setError(motivo);
    if (permisos.length === 0)
      return setError("Elige al menos un permiso para el rol.");
    const nuevo = crearRol(nombre, permisos);
    actualizar((d) => ({ ...d, roles: [...d.roles, nuevo] }));
    onCerrar();
  };

  return (
    <PanelCreacion
      titulo="Nuevo rol"
      descripcion="Los usuarios que reciban este rol partirán con los permisos que elijas."
      icono={<IconoEscudo className="h-5 w-5" />}
      onCerrar={onCerrar}
    >
      <form onSubmit={crear}>
        <Paso numero={1} titulo="Nombre" ayuda="Cómo se verá en la lista de usuarios.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Nombre del rol"
              placeholder="Ej.: Ayudante de recepción"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              autoComplete="off"
            />
            <Campo
              as="select"
              etiqueta="Basado en (opcional)"
              value={base}
              onChange={(e) => elegirBase(e.target.value)}
              ayuda="Copia los permisos de un rol existente."
            >
              <option value="">Partir de cero</option>
              {datos.roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </Campo>
          </div>
        </Paso>

        <Paso
          numero={2}
          titulo="Permisos"
          ayuda={`${permisos.length} de ${TOTAL_PERMISOS} seleccionados.`}
        >
          <div className="rounded-control border border-slate-200 p-2">
            <CasillasPermisos
              permisos={permisos}
              onAlternar={(p) => setPermisos(alternarPermiso(permisos, p))}
            />
          </div>
        </Paso>

        {error && (
          <Alerta variante="error" role="alert" className="mt-5">
            {error}
          </Alerta>
        )}

        <PieAcciones>
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton type="submit">Crear rol</Boton>
        </PieAcciones>
      </form>
    </PanelCreacion>
  );
}

const COLUMNAS = [
  {
    id: "rol",
    titulo: "Rol",
    principal: true,
    valor: (f) => f.rol.nombre,
    celda: (f) => (
      <>
        {f.rol.nombre}
        <DatoSecundario hasta="md">
          {f.rol.permisos.length} de {TOTAL_PERMISOS} permisos
        </DatoSecundario>
      </>
    ),
  },
  {
    id: "usuarios",
    titulo: "Usuarios",
    className: "tabular-nums",
    valor: (f) => f.usuarios,
    celda: (f) => f.usuarios,
  },
  {
    id: "permisos",
    titulo: "Permisos",
    desde: "md",
    className: "tabular-nums",
    valor: (f) => f.rol.permisos.length,
    celda: (f) => `${f.rol.permisos.length} de ${TOTAL_PERMISOS}`,
  },
];

export default function Roles() {
  const { datos, actualizar } = useApp();
  const [creando, setCreando] = useState(false);
  const [idBorrar, setIdBorrar] = useState(null); // por confirmar
  const rolBorrar = datos.roles.find((r) => r.id === idBorrar);

  const [{ texto, orden }, cambiar] = useParametrosUrl({
    texto: "",
    orden: "",
  });
  const buscar = (valor) => {
    cambiar({ texto: valor });
    setIdBorrar(null); // el rol podría dejar de verse
  };

  // Busca en el nombre del rol y en los permisos que incluye
  const busqueda = normalizar(texto.trim());

  const filas = datos.roles
    .filter((r) =>
      [r.nombre, ...r.permisos.map((p) => ETIQUETA_PERMISO[p])].some((t) =>
        normalizar(t).includes(busqueda),
      ),
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map((rol) => ({ rol, usuarios: usuariosConRol(datos, rol.id).length }));

  const borrar = () => {
    if (!motivoBloqueoEliminar(datos, rolBorrar))
      actualizar((d) => eliminarRol(d, rolBorrar.id));
    setIdBorrar(null);
  };

  return (
    <div className="space-y-6">
      <Encabezado
        titulo="Roles"
        descripcion={
          <Total
            visibles={filas.length}
            total={datos.roles.length}
            uno="rol"
            varios="roles"
          />
        }
        acciones={
          <Boton
            onClick={() => setCreando(true)}
            aria-pressed={creando}
            className="pl-4.5"
          >
            <IconoMas className="h-4 w-4" />
            Nuevo rol
          </Boton>
        }
      />

      {creando && <NuevoRol onCerrar={() => setCreando(false)} />}

      <section aria-label="Roles registrados" className="space-y-4">
        <BarraFiltros
          compacta
          hayFiltros={Boolean(busqueda)}
          onLimpiar={() => buscar("")}
        >
          <Campo
            etiqueta="Buscar rol"
            etiquetaOculta
            type="search"
            placeholder="Nombre del rol o permiso"
            value={texto}
            onChange={(e) => buscar(e.target.value)}
            autoComplete="off"
          />
        </BarraFiltros>

        {rolBorrar && (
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
                  onClick={() => setIdBorrar(null)}
                >
                  Cancelar
                </Boton>
              </>
            }
          >
            ¿Eliminar el rol <strong>{rolBorrar.nombre}</strong>? Esta acción no
            se puede deshacer.
          </Alerta>
        )}

        {filas.length === 0 ? (
          <EstadoVacio
            icono={<IconoEscudo className="h-6 w-6" />}
            titulo="No hay roles que coincidan"
            descripcion="Prueba con otro nombre o permiso."
            accion={
              <Boton variante="secundario" onClick={() => buscar("")}>
                Limpiar filtros
              </Boton>
            }
          />
        ) : (
          <Tabla
            titulo="Roles registrados"
            columnas={COLUMNAS}
            filas={ordenarFilas(filas, COLUMNAS, orden)}
            claveFila={(f) => f.rol.id}
            orden={orden}
            onOrdenar={(v) => cambiar({ orden: v })}
            enlaceFila={(f) => `/roles/${f.rol.id}`}
            acciones={({ rol }, state) => {
              const bloqueo = motivoBloqueoEliminar(datos, rol);
              return (
                <>
                  <Boton
                    as={Link}
                    to={`/roles/${rol.id}`}
                    state={state}
                    variante="secundario"
                    tamano="sm"
                    aria-label={`Editar ${rol.nombre}`}
                  >
                    Editar
                  </Boton>
                  {/* El motivo va en el span: un botón desactivado no recibe el mouse */}
                  <span title={bloqueo ?? undefined}>
                    <Boton
                      variante="contorno"
                      tamano="sm"
                      onClick={() => setIdBorrar(rol.id)}
                      disabled={Boolean(bloqueo)}
                      aria-label={`Eliminar ${rol.nombre}`}
                    >
                      Eliminar
                    </Boton>
                  </span>
                </>
              );
            }}
          />
        )}
      </section>
    </div>
  );
}
