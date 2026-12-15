import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../store.jsx";
import { ETIQUETA_PERMISO, ROLES, SEDES } from "../constantes.js";
import { ordenarFilas } from "../lib/orden.js";
import { nombreRol, permisosDeRol } from "../lib/roles.js";
import { normalizar } from "../lib/texto.js";
import { alternarActivo } from "../lib/usuarios.js";
import { useParametrosUrl } from "../lib/useParametrosUrl.js";
import ImportarUsuarios from "../components/ImportarUsuarios.jsx";
import ConfirmarBaja from "../components/ConfirmarBaja.jsx";
import OpcionesSede from "../components/OpcionesSede.jsx";
import Alerta from "../components/ui/Alerta.jsx";
import Boton from "../components/ui/Boton.jsx";
import Campo from "../components/ui/Campo.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import Insignia from "../components/ui/Insignia.jsx";
import Tabla, { DatoSecundario } from "../components/ui/Tabla.jsx";
import Total from "../components/ui/Total.jsx";
import BarraFiltros from "../components/ui/BarraFiltros.jsx";
import Chips from "../components/ui/Chips.jsx";
import Paso from "../components/ui/Paso.jsx";
import PanelCreacion, {
  PieAcciones,
} from "../components/ui/PanelCreacion.jsx";
import {
  IconoDocumento,
  IconoInscripcion,
  IconoMas,
  IconoUsuarios,
} from "../components/ui/iconos.jsx";

const FORMULARIO_VACIO = {
  nombre: "",
  correo: "",
  clave: "",
  rol: ROLES.TECNICO,
  sede: "",
};

const POR_PAGINA = 20;
const TOTAL_PERMISOS = Object.keys(ETIQUETA_PERMISO).length;

const FILTROS_INICIALES = {
  texto: "",
  rol: "",
  estado: "",
  limite: String(POR_PAGINA),
  orden: "",
};

const columnasUsuarios = (datos, yo) => [
  {
    id: "nombre",
    titulo: "Nombre",
    principal: true,
    valor: (u) => u.nombre,
    celda: (u) => (
      <>
        {u.nombre}
        {u.id === yo.id && (
          <span className="font-normal text-slate-500"> (tú)</span>
        )}
        <DatoSecundario>{u.correo}</DatoSecundario>
        <DatoSecundario hasta="md">
          {nombreRol(datos, u.rol)}
        </DatoSecundario>
        <DatoSecundario hasta="lg">{u.sede || "Sin sede"}</DatoSecundario>
      </>
    ),
  },
  {
    id: "rol",
    titulo: "Rol",
    desde: "md",
    valor: (u) => nombreRol(datos, u.rol),
    celda: (u) => nombreRol(datos, u.rol),
  },
  {
    id: "sede",
    titulo: "Sede",
    desde: "lg",
    valor: (u) => u.sede,
    celda: (u) => u.sede || <span className="text-slate-500">Sin sede</span>,
  },
  {
    id: "permisos",
    titulo: "Permisos",
    desde: "xl",
    className: "whitespace-nowrap tabular-nums",
    valor: (u) => u.permisos.length,
    celda: (u) => `${u.permisos.length} de ${TOTAL_PERMISOS}`,
  },
  {
    id: "estado",
    titulo: "Estado",
    valor: (u) => (u.activo ? "Activo" : "Inactivo"),
    celda: (u) => (
      <Insignia tono={u.activo ? "exito" : "neutral"}>
        {u.activo ? "Activo" : "Inactivo"}
      </Insignia>
    ),
  },
];

export default function Usuarios() {
  const { datos, actualizar, usuario: yo } = useApp();
  const [form, setForm] = useState(FORMULARIO_VACIO);
  const [error, setError] = useState("");
  const [filtros, cambiarUrl] = useParametrosUrl(FILTROS_INICIALES);
  const [idBaja, setIdBaja] = useState(null); // baja por confirmar
  const usuarioBaja = datos.usuarios.find((u) => u.id === idBaja);
  // Solo visual: panel desplegado ("crear", "importar" o ninguno)
  const [panel, setPanel] = useState(null);

  // Al cambiar un filtro se vuelve a la primera página
  const filtrar = (cambios) => {
    cambiarUrl({ ...cambios, limite: FILTROS_INICIALES.limite });
    setIdBaja(null); // la fila podría dejar de verse
  };

  const opcionesRol = [...datos.roles].sort((a, b) =>
    a.nombre.localeCompare(b.nombre),
  );

  const busqueda = normalizar(filtros.texto.trim());
  const usuariosFiltrados = datos.usuarios
    .filter((u) => {
      if (filtros.rol && u.rol !== filtros.rol) return false;
      if (filtros.estado === "activos" && !u.activo) return false;
      if (filtros.estado === "inactivos" && u.activo) return false;
      if (!busqueda) return true;
      return (
        normalizar(u.nombre).includes(busqueda) ||
        normalizar(u.correo).includes(busqueda)
      );
    })
    // La cuenta con sesión iniciada va primero; el resto, por nombre
    .sort(
      (a, b) =>
        (b.id === yo.id) - (a.id === yo.id) ||
        a.nombre.localeCompare(b.nombre),
    );

  const columnas = columnasUsuarios(datos, yo);
  const limite = Number(filtros.limite) || POR_PAGINA;
  // Se ordena antes de cortar, para que el orden considere a todos
  const usuariosMostrados = ordenarFilas(
    usuariosFiltrados,
    columnas,
    filtros.orden,
  ).slice(0, limite);
  const hayFiltros = Boolean(
    filtros.texto.trim() || filtros.rol || filtros.estado,
  );

  const limpiarFiltros = () => filtrar({ texto: "", rol: "", estado: "" });

  // Actualiza un solo campo del formulario sin perder los demás
  const cambiar = (campo) => (e) =>
    setForm({ ...form, [campo]: e.target.value });

  const crear = (e) => {
    e.preventDefault();
    const correo = form.correo.trim().toLowerCase();

    if (!datos.roles.some((r) => r.id === form.rol))
      return setError("Elige un rol válido.");
    if (form.sede && !SEDES.includes(form.sede))
      return setError("Elige una sede válida.");
    if (form.clave.length < 8)
      return setError("La contraseña debe tener al menos 8 caracteres.");
    if (datos.usuarios.some((u) => u.correo === correo))
      return setError("Ese correo ya está registrado.");

    setError("");
    const nuevo = {
      id: crypto.randomUUID(),
      nombre: form.nombre.trim(),
      correo,
      clave: form.clave,
      rol: form.rol,
      permisos: permisosDeRol(datos, form.rol), // permisos iniciales según el rol
      sede: form.sede,
      activo: true,
    };
    actualizar((d) => ({ ...d, usuarios: [...d.usuarios, nuevo] }));
    setForm(FORMULARIO_VACIO);
    setPanel(null);
  };

  const cerrarPanel = () => {
    setPanel(null);
    setError("");
  };

  return (
    <div className="space-y-6">
      <Encabezado
        titulo="Usuarios y permisos"
        descripcion={
          <Total
            visibles={usuariosFiltrados.length}
            total={datos.usuarios.length}
            uno="usuario"
            varios="usuarios"
          />
        }
        acciones={
          <>
            <Boton
              variante="contorno"
              onClick={() => {
                setPanel("importar");
                setError("");
              }}
              aria-pressed={panel === "importar"}
              className="pl-4.5"
            >
              <IconoDocumento className="h-4 w-4" />
              Importar desde Excel
            </Boton>
            <Boton
              onClick={() => setPanel("crear")}
              aria-pressed={panel === "crear"}
              className="pl-4.5"
            >
              <IconoMas className="h-4 w-4" />
              Nuevo usuario
            </Boton>
          </>
        }
      />

      {panel === "crear" && (
        <PanelCreacion
          titulo="Nuevo usuario"
          descripcion="La persona podrá ingresar con este correo y la contraseña inicial."
          icono={<IconoInscripcion className="h-5 w-5" />}
          onCerrar={cerrarPanel}
        >
          <form onSubmit={crear}>
            <Paso
              numero={1}
              titulo="Datos de la persona"
              ayuda="Nombre y correo institucional."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta="Nombre"
                  placeholder="Nombre completo"
                  value={form.nombre}
                  onChange={cambiar("nombre")}
                  required
                  autoComplete="name"
                />
                <Campo
                  etiqueta="Correo"
                  type="email"
                  placeholder="correo@inacap.cl"
                  value={form.correo}
                  onChange={cambiar("correo")}
                  required
                  inputMode="email"
                  autoComplete="off"
                />
              </div>
            </Paso>

            <Paso
              numero={2}
              titulo="Acceso"
              ayuda="El rol define sus permisos iniciales; luego puedes ajustarlos."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta="Contraseña inicial"
                  type="password"
                  placeholder="Mínimo 8 caracteres"
                  value={form.clave}
                  onChange={cambiar("clave")}
                  required
                  autoComplete="new-password"
                  ayuda="Mínimo 8 caracteres."
                />
                <Campo
                  as="select"
                  etiqueta="Rol"
                  value={form.rol}
                  onChange={cambiar("rol")}
                >
                  {opcionesRol.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre}
                    </option>
                  ))}
                </Campo>
                <Campo
                  as="select"
                  etiqueta="Sede"
                  value={form.sede}
                  onChange={cambiar("sede")}
                  ayuda="Con los permisos “de su sede” solo verá las clínicas de esta sede."
                >
                  <OpcionesSede />
                </Campo>
              </div>
            </Paso>

            {error && (
              <Alerta variante="error" role="alert" className="mt-5">
                {error}
              </Alerta>
            )}

            <PieAcciones>
              <Boton variante="secundario" onClick={cerrarPanel}>
                Cancelar
              </Boton>
              <Boton type="submit">Crear usuario</Boton>
            </PieAcciones>
          </form>
        </PanelCreacion>
      )}

      {panel === "importar" && <ImportarUsuarios onCerrar={cerrarPanel} />}

      <section aria-label="Usuarios registrados" className="space-y-4">
        <BarraFiltros
          compacta
          hayFiltros={hayFiltros}
          onLimpiar={limpiarFiltros}
          chips={
            <Chips
              etiqueta="Filtrar por estado"
              valor={filtros.estado}
              onChange={(estado) => filtrar({ estado })}
              opciones={[
                { valor: "", texto: "Todos" },
                { valor: "activos", texto: "Activos" },
                { valor: "inactivos", texto: "Inactivos" },
              ]}
            />
          }
        >
          <Campo
            etiqueta="Buscar usuario"
            etiquetaOculta
            type="search"
            placeholder="Nombre o correo"
            value={filtros.texto}
            onChange={(e) => filtrar({ texto: e.target.value })}
            autoComplete="off"
          />
          <Campo
            as="select"
            etiqueta="Rol"
            etiquetaOculta
            value={filtros.rol}
            onChange={(e) => filtrar({ rol: e.target.value })}
          >
            <option value="">Todos los roles</option>
            {opcionesRol.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </Campo>
        </BarraFiltros>

        {usuariosFiltrados.length === 0 ? (
          <EstadoVacio
            icono={<IconoUsuarios className="h-6 w-6" />}
            titulo="No hay usuarios que coincidan"
            descripcion={
              hayFiltros
                ? "Prueba con otros filtros."
                : "Aún no hay usuarios registrados."
            }
            accion={
              hayFiltros ? (
                <Boton variante="secundario" onClick={limpiarFiltros}>
                  Limpiar filtros
                </Boton>
              ) : null
            }
          />
        ) : (
          <div className="space-y-3">
            {usuarioBaja && (
              <ConfirmarBaja
                key={usuarioBaja.id}
                usuario={usuarioBaja}
                onConfirmar={() => {
                  actualizar((d) => alternarActivo(d, usuarioBaja.id));
                  setIdBaja(null);
                }}
                onCancelar={() => setIdBaja(null)}
              />
            )}
            <Tabla
              titulo="Usuarios registrados"
              columnas={columnas}
              filas={usuariosMostrados}
              orden={filtros.orden}
              onOrdenar={(orden) => cambiarUrl({ orden })}
              enlaceFila={(u) => `/usuarios/${u.id}`}
              claseFila={(u) =>
                !u.activo && "bg-slate-50 not-hover:[&_th]:text-slate-600"
              }
              acciones={(u, state) => (
                <>
                  <Boton
                    as={Link}
                    to={`/usuarios/${u.id}`}
                    state={state}
                    variante="secundario"
                    tamano="sm"
                    aria-label={`Editar a ${u.nombre}`}
                  >
                    Editar
                  </Boton>
                  {u.id !== yo.id && (
                    <Boton
                      variante={u.activo ? "contorno" : "secundario"}
                      tamano="sm"
                      onClick={() =>
                        u.activo
                          ? setIdBaja(u.id)
                          : actualizar((d) => alternarActivo(d, u.id))
                      }
                      aria-label={`${u.activo ? "Dar de baja" : "Reactivar"} a ${u.nombre}`}
                      // Mismo ancho en ambos estados: "Editar" no se corre
                      className="min-w-28"
                    >
                      {u.activo ? "Dar de baja" : "Reactivar"}
                    </Boton>
                  )}
                </>
              )}
            />

            {usuariosFiltrados.length > usuariosMostrados.length && (
              <div className="pt-2 text-center">
                <Boton
                  variante="secundario"
                  onClick={() =>
                    cambiarUrl({ limite: String(limite + POR_PAGINA) })
                  }
                >
                  Mostrar más (
                  {usuariosFiltrados.length - usuariosMostrados.length}{" "}
                  restantes)
                </Boton>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
