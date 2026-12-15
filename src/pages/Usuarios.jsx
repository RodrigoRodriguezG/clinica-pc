import { useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../store.jsx";
import { ETIQUETA_PERMISO, ROLES, SEDES } from "../constantes.js";
import {
  anioDeClinica,
  nombreClinica,
  participantesDe,
} from "../lib/clinicas.js";
import { ordenarFilas } from "../lib/orden.js";
import { nombreRol, permisosDeRol } from "../lib/roles.js";
import { formatearRut, limpiarRut } from "../lib/rut.js";
import { normalizar } from "../lib/texto.js";
import {
  LARGO_MINIMO_CLAVE,
  cambiarActivo,
  limpiarDatosUsuario,
  validarDatosUsuario,
} from "../lib/usuarios.js";
import { perteneceATodas } from "../lib/sedes.js";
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
  rut: "",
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
  clinicaId: "",
  anio: "",
  estado: "activos",
  limite: String(POR_PAGINA),
  orden: "",
};

const textoSede = (u) => (perteneceATodas(u) ? "Todas las sedes" : u.sede);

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
        <DatoSecundario hasta="lg">{textoSede(u) || "Sin sede"}</DatoSecundario>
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
    valor: textoSede,
    celda: (u) =>
      textoSede(u) || <span className="text-slate-500">Sin sede</span>,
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
  // Ids marcados con las casillas
  const [marcados, setMarcados] = useState(() => new Set());
  const [idsBaja, setIdsBaja] = useState([]); // bajas por confirmar
  const [aviso, setAviso] = useState("");
  // Solo visual: panel desplegado ("crear", "importar" o ninguno)
  const [panel, setPanel] = useState(null);

  // Al cambiar un filtro se vuelve a la primera página y se borra la selección,
  // para no actuar sobre personas que ya no están en la lista
  const filtrar = (cambios) => {
    cambiarUrl({ ...cambios, limite: FILTROS_INICIALES.limite });
    setMarcados(new Set());
    setIdsBaja([]);
    setAviso("");
  };

  const opcionesRol = [...datos.roles].sort((a, b) =>
    a.nombre.localeCompare(b.nombre),
  );

  const anios = [...new Set(datos.clinicas.map(anioDeClinica))]
    .filter(Boolean)
    .sort((a, b) => b - a);
  const esDelAnio = (c, anio) => !anio || String(anioDeClinica(c)) === anio;
  const clinicasDelAnio = datos.clinicas.filter((c) =>
    esDelAnio(c, filtros.anio),
  );
  const cambiarAnio = (anio) => {
    const clinica = datos.clinicas.find((c) => c.id === filtros.clinicaId);
    filtrar({
      anio,
      // La clínica elegida se quita si no es de ese año
      clinicaId: clinica && esDelAnio(clinica, anio) ? clinica.id : "",
    });
  };
  // Quienes trabajaron en la clínica o el año elegidos (null = sin filtro)
  const participantes =
    filtros.clinicaId || filtros.anio
      ? new Set(
          clinicasDelAnio
            .filter((c) => !filtros.clinicaId || c.id === filtros.clinicaId)
            .flatMap((c) => participantesDe(datos, c)),
        )
      : null;

  const busqueda = normalizar(filtros.texto.trim());
  const busquedaRut = limpiarRut(filtros.texto);
  const usuariosFiltrados = datos.usuarios
    .filter((u) => {
      if (filtros.rol && u.rol !== filtros.rol) return false;
      if (participantes && !participantes.has(u.id)) return false;
      if (filtros.estado === "activos" && !u.activo) return false;
      if (filtros.estado === "inactivos" && u.activo) return false;
      if (!busqueda) return true;
      return (
        normalizar(u.nombre).includes(busqueda) ||
        normalizar(u.correo).includes(busqueda) ||
        (busquedaRut.length >= 3 && limpiarRut(u.rut).includes(busquedaRut))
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
    filtros.texto.trim() ||
    filtros.rol ||
    filtros.clinicaId ||
    filtros.anio ||
    filtros.estado !== FILTROS_INICIALES.estado,
  );

  const limpiarFiltros = () =>
    filtrar({
      texto: "",
      rol: "",
      clinicaId: "",
      anio: "",
      estado: FILTROS_INICIALES.estado,
    });

  // --- Selección: todos los que cumplen los filtros, aunque no se muestren aún.
  // Solo cuentan los marcados que siguen en la lista; la cuenta propia no
  const seleccionables = usuariosFiltrados.filter((u) => u.id !== yo.id);
  const seleccionados = seleccionables.filter((u) => marcados.has(u.id));
  const activosMarcados = seleccionados.filter((u) => u.activo);
  const inactivosMarcados = seleccionados.filter((u) => !u.activo);
  const todosMarcados = seleccionados.length === seleccionables.length;
  const usuariosBaja = seleccionables.filter((u) => idsBaja.includes(u.id));

  const marcar = (ids) => {
    setMarcados(new Set(ids));
    setIdsBaja([]); // la confirmación abierta ya no correspondería
    setAviso("");
  };
  const alternarMarca = (u) =>
    marcar(
      marcados.has(u.id)
        ? [...marcados].filter((id) => id !== u.id)
        : [...marcados, u.id],
    );

  const pedirBaja = (usuarios) => {
    setIdsBaja(usuarios.map((u) => u.id));
    setAviso("");
  };

  // Aplica la baja o la reactivación e informa, porque con el filtro de estado
  // esas filas dejan de verse
  const aplicarActivo = (usuarios, activo) => {
    const ids = usuarios.map((u) => u.id);
    actualizar((d) => cambiarActivo(d, ids, activo));
    marcar([...marcados].filter((id) => !ids.includes(id)));
    const quienes =
      usuarios.length === 1
        ? usuarios[0].nombre
        : `${usuarios.length} usuarios`;
    setAviso(
      activo ? `Se reactivó a ${quienes}.` : `Se dio de baja a ${quienes}.`,
    );
  };

  // Actualiza un solo campo del formulario sin perder los demás
  const cambiar = (campo) => (e) =>
    setForm({ ...form, [campo]: e.target.value });

  const crear = (e) => {
    e.preventDefault();
    const motivo = validarDatosUsuario(datos, form);
    if (motivo) return setError(motivo);
    if (!datos.roles.some((r) => r.id === form.rol))
      return setError("Elige un rol válido.");
    if (form.sede && !SEDES.includes(form.sede))
      return setError("Elige una sede válida.");
    if (form.clave.length < LARGO_MINIMO_CLAVE)
      return setError(
        `La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`,
      );

    setError("");
    const nuevo = {
      id: crypto.randomUUID(),
      ...limpiarDatosUsuario(form),
      clave: form.clave,
      debeCambiarClave: true, // la eligió el administrador, no la persona
      rol: form.rol,
      permisos: permisosDeRol(datos, form.rol), // permisos iniciales según el rol
      sede: perteneceATodas(form) ? "" : form.sede,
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
          descripcion="La persona podrá ingresar con este correo y la contraseña inicial, que deberá cambiar al entrar."
          icono={<IconoInscripcion className="h-5 w-5" />}
          onCerrar={cerrarPanel}
        >
          <form onSubmit={crear}>
            <Paso
              numero={1}
              titulo="Datos de la persona"
              ayuda="Nombre, RUT y correo institucional."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta="Nombre"
                  placeholder="Nombre completo"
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
                    setForm((prev) => ({
                      ...prev,
                      rut: formatearRut(prev.rut),
                    }))
                  }
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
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
                  value={perteneceATodas(form) ? "" : form.sede}
                  onChange={cambiar("sede")}
                  disabled={perteneceATodas(form)}
                  ayuda={
                    perteneceATodas(form)
                      ? "El administrador pertenece a todas las clínicas."
                      : "Con los permisos “de su sede” solo verá las clínicas de esta sede."
                  }
                >
                  <OpcionesSede todas={perteneceATodas(form)} />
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
                { valor: "activos", texto: "Activos" },
                { valor: "inactivos", texto: "Inactivos" },
                { valor: "", texto: "Todos" },
              ]}
            />
          }
        >
          <Campo
            etiqueta="Buscar usuario"
            etiquetaOculta
            type="search"
            placeholder="Nombre, RUT o correo"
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
          <Campo
            as="select"
            etiqueta="Clínica"
            etiquetaOculta
            value={filtros.clinicaId}
            onChange={(e) => filtrar({ clinicaId: e.target.value })}
          >
            <option value="">Todas las clínicas</option>
            {clinicasDelAnio.map((c) => (
              <option key={c.id} value={c.id}>
                {nombreClinica(c)}
              </option>
            ))}
          </Campo>
          <Campo
            as="select"
            etiqueta="Año"
            etiquetaOculta
            value={filtros.anio}
            onChange={(e) => cambiarAnio(e.target.value)}
          >
            <option value="">Todos los años</option>
            {anios.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Campo>
        </BarraFiltros>

        {aviso && (
          <Alerta variante="exito" role="status">
            {aviso}
          </Alerta>
        )}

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
            {seleccionables.length > 0 && (
              <div
                role="group"
                aria-label="Acciones sobre la selección"
                className="flex flex-wrap items-center gap-2"
              >
                {/* Con todos marcados, el mismo botón pasa a quitar la selección:
                    "Dar de baja" no debe quedar donde se acaba de pulsar */}
                <Boton
                  variante="secundario"
                  tamano="sm"
                  className="min-w-44"
                  onClick={() =>
                    marcar(todosMarcados ? [] : seleccionables.map((u) => u.id))
                  }
                >
                  {todosMarcados
                    ? "Quitar selección"
                    : `Seleccionar todos (${seleccionables.length})`}
                </Boton>
                {seleccionados.length > 0 && (
                  <>
                    {!todosMarcados && (
                      <Boton
                        variante="secundario"
                        tamano="sm"
                        onClick={() => marcar([])}
                      >
                        Quitar selección
                      </Boton>
                    )}
                    {activosMarcados.length > 0 && (
                      <Boton
                        variante="contorno"
                        tamano="sm"
                        onClick={() => pedirBaja(activosMarcados)}
                      >
                        Dar de baja ({activosMarcados.length})
                      </Boton>
                    )}
                    {inactivosMarcados.length > 0 && (
                      <Boton
                        variante="secundario"
                        tamano="sm"
                        onClick={() => aplicarActivo(inactivosMarcados, true)}
                      >
                        Reactivar ({inactivosMarcados.length})
                      </Boton>
                    )}
                  </>
                )}
                <span
                  aria-live="polite"
                  className="text-sm tabular-nums text-slate-600"
                >
                  {seleccionados.length > 0 &&
                    `${seleccionados.length} ${seleccionados.length === 1 ? "seleccionado" : "seleccionados"}`}
                </span>
              </div>
            )}
            {usuariosBaja.length > 0 && (
              <ConfirmarBaja
                key={idsBaja.join()}
                usuarios={usuariosBaja}
                onConfirmar={() => aplicarActivo(usuariosBaja, false)}
                onCancelar={() => setIdsBaja([])}
              />
            )}
            <Tabla
              titulo="Usuarios registrados"
              columnas={columnas}
              filas={usuariosMostrados}
              orden={filtros.orden}
              onOrdenar={(orden) => cambiarUrl({ orden })}
              enlaceFila={(u) => `/usuarios/${u.id}`}
              seleccion={{
                ids: marcados,
                onAlternar: alternarMarca,
                puede: (u) => u.id !== yo.id,
                etiqueta: (u) => `Seleccionar a ${u.nombre}`,
              }}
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
                        u.activo ? pedirBaja([u]) : aplicarActivo([u], true)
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
