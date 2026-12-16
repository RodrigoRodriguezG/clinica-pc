import { createContext, useContext, useEffect, useState } from "react";
import { crearDatosIniciales } from "./data/seed.js";
import {
  ESTADOS_CERRADOS,
  PERMISOS,
  ROLES,
  IDS_PLANTILLAS_SERVICIO,
  SEDES,
  copiarRolesBase,
} from "./constantes.js";
import { anioDeClinica } from "./lib/clinicas.js";
import { plantillasBaseFaltantes } from "./lib/checklists.js";

const CLAVE_DATOS = "clinica-pc-datos";
const CLAVE_SESION = "clinica-pc-sesion";

// Minutos sin usar el sistema tras los que se cierra la sesión
const MINUTOS_INACTIVIDAD = 15;

const AppContext = createContext(null);

// Hook para usar el almacén desde cualquier pantalla: const { datos } = useApp()
// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => useContext(AppContext);

// Datos guardados antes de que existieran los roles editables: se crean los
// roles base y los administradores reciben el permiso nuevo de gestionar roles
const migrarRoles = (datos) =>
  datos.roles
    ? datos
    : {
        ...datos,
        roles: copiarRolesBase(),
        usuarios: datos.usuarios.map((u) =>
          u.rol === ROLES.ADMIN && !u.permisos.includes(PERMISOS.GESTIONAR_ROLES)
            ? { ...u, permisos: [...u.permisos, PERMISOS.GESTIONAR_ROLES] }
            : u,
        ),
      };

// Datos de antes de los checklists por clínica y de las sedes:
// - los usuarios quedan sin sede hasta que el administrador les asigne una;
// - los checklists globales se copian a cada clínica (los 3 de servicio
//   globales se reemplazan por las copias propias de cada clínica);
// - las fichas sin servicio que ya tenían ítems los conservan con el servicio
//   "Checklist general"; las que no, quedan para que el técnico elija uno.
const migrarServicios = (datos) => {
  const globales = datos.plantillas.filter((p) => !p.clinicaId);
  let plantillas = [
    ...datos.plantillas.filter((p) => p.clinicaId),
    ...datos.clinicas.flatMap((c) =>
      globales
        .filter((p) => !IDS_PLANTILLAS_SERVICIO.includes(p.id))
        .map((p) => ({
          ...p,
          id: `${p.id}-${c.id}`,
          clinicaId: c.id,
          items: p.items.map((i) => ({ ...i })),
        })),
    ),
  ];
  for (const c of datos.clinicas)
    plantillas = [...plantillasBaseFaltantes(plantillas, c.id), ...plantillas];

  return {
    ...datos,
    plantillas,
    usuarios: datos.usuarios.map((u) =>
      u.sede === undefined ? { ...u, sede: "" } : u,
    ),
    // La sede es de cada atención, no del propietario: el equipo sin sede toma
    // la de la clínica de su ficha más reciente; sin fichas, la que tenía su
    // propietario en una versión anterior o, si no, la primera sede
    equipos: datos.equipos.map((e) => {
      if (e.sede) return e;
      const ultima = datos.fichas
        .filter((f) => f.equipoId === e.id)
        .sort((a, b) => b.creada.localeCompare(a.creada))[0];
      const sede =
        (ultima &&
          datos.clinicas.find((c) => c.id === ultima.clinicaId)?.sede) ||
        datos.propietarios.find((p) => p.id === e.propietarioId)?.sede ||
        SEDES[0];
      return { ...e, sede };
    }),
    propietarios: datos.propietarios.map((p) => {
      if (p.sede === undefined) return p;
      const { sede: _sede, ...resto } = p;
      return resto;
    }),
    fichas: datos.fichas.map((f) =>
      f.plantillaId !== undefined || Array.isArray(f.plantillaIds)
        ? f
        : f.checklist.length > 0
          ? { ...f, plantillaId: "legacy", servicio: "Checklist general" }
          : { ...f, plantillaId: null, servicio: "" },
    ),
  };
};

// Fichas de cuando había un solo servicio por ficha: pasan a listas de
// servicios y cada ítem del checklist queda marcado con su checklist
const migrarVariosServicios = (datos) => ({
  ...datos,
  fichas: datos.fichas.map((f) => {
    if (Array.isArray(f.plantillaIds)) return f;
    const { plantillaId, servicio, ...resto } = f;
    return {
      ...resto,
      plantillaIds: plantillaId ? [plantillaId] : [],
      servicios: plantillaId ? [servicio || "Checklist general"] : [],
      checklist: f.checklist.map((i) =>
        i.plantillaId ? i : { ...i, plantillaId },
      ),
    };
  }),
});

// Antes el administrador partía con pocos permisos: recibe todos una sola vez.
// La marca evita devolverle los que después se le quiten
const migrarAdministrador = (datos) => {
  if (datos.adminAccesoTotal) return datos;
  const permisos = Object.values(PERMISOS);
  return {
    ...datos,
    adminAccesoTotal: true,
    roles: datos.roles.map((r) =>
      r.id === ROLES.ADMIN ? { ...r, permisos: [...permisos] } : r,
    ),
    usuarios: datos.usuarios.map((u) =>
      u.rol === ROLES.ADMIN ? { ...u, permisos: [...permisos] } : u,
    ),
  };
};

// El permiso sobre los datos de propietarios llegó después: el administrador lo
// recibe una sola vez. La marca evita devolvérselo si después se le quita
const migrarPermisoPropietarios = (datos) => {
  if (datos.permisoPropietarios) return datos;
  const agregar = (permisos) => [
    ...new Set([...permisos, PERMISOS.GESTIONAR_PROPIETARIOS]),
  ];
  return {
    ...datos,
    permisoPropietarios: true,
    roles: datos.roles.map((r) =>
      r.id === ROLES.ADMIN ? { ...r, permisos: agregar(r.permisos) } : r,
    ),
    usuarios: datos.usuarios.map((u) =>
      u.rol === ROLES.ADMIN ? { ...u, permisos: agregar(u.permisos) } : u,
    ),
  };
};

// Ajusta datos guardados con versiones anteriores: "En diagnóstico" ya no existe
// y las fichas entregadas antes de la encuesta reciben su token
const migrar = (datos) =>
  migrarPermisoPropietarios(migrarAdministrador(migrarVariosServicios(migrarServicios(
    migrarRoles({
      ...datos,
      retros: datos.retros ?? [],
      // Antes las clínicas se cerraban solas al cambiar el año: las de años
      // anteriores quedan cerradas
      clinicas: datos.clinicas.map((c) => {
        if (c.cerrada !== undefined) return c;
        const anio = anioDeClinica(c);
        return {
          ...c,
          cerrada: anio !== null && anio < new Date().getFullYear(),
        };
      }),
      // El RUT de los usuarios llegó después: lo completa quien los administra
      usuarios: datos.usuarios.map((u) => ({ ...u, rut: u.rut ?? "" })),
      fichas: datos.fichas.map((f) => {
        // Las anotaciones para el propietario llegaron después
        const ficha = {
          ...(f.estado === "En diagnóstico" ? { ...f, estado: "En reparación" } : f),
          anotaciones: f.anotaciones ?? [],
          // La verificación de funcionamiento llegó después: las fichas en
          // trabajo la registran antes de seguir con el checklist
          verificacionInicial: f.verificacionInicial ?? null,
          verificacionFinal: f.verificacionFinal ?? null,
          pruebaConjunta: f.pruebaConjunta ?? null,
        };
        // Los intentos de contacto con el propietario ya no se registran
        delete ficha.contactos;
        // La fecha de término no se guardaba: se toma la del último registro
        if (ESTADOS_CERRADOS.includes(ficha.estado) && !ficha.cerrada)
          ficha.cerrada = ficha.observaciones.at(-1)?.fecha ?? ficha.creada;
        return ficha.estado === "Entregado" && !ficha.tokenEncuesta
          ? { ...ficha, tokenEncuesta: crypto.randomUUID() }
          : ficha;
      }),
    }),
  ))));

// Convierte el texto guardado en datos (null si no hay o están dañados)
function leerDatos(guardado) {
  try {
    return guardado ? migrar(JSON.parse(guardado)) : null;
  } catch {
    return null;
  }
}

// Lee los datos guardados; si no hay (o están dañados), usa los de ejemplo
const cargarDatos = () =>
  leerDatos(localStorage.getItem(CLAVE_DATOS)) ?? crearDatosIniciales();

export function AppProvider({ children }) {
  const [datos, setDatos] = useState(cargarDatos);
  const [sesionId, setSesionId] = useState(() =>
    sessionStorage.getItem(CLAVE_SESION),
  );

  // Cada vez que cambian los datos, se copian al navegador
  useEffect(() => {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos));
  }, [datos]);

  // Otra pestaña guardó cambios (por ejemplo, la encuesta que respondió el
  // propietario): se toman aquí. Si no, esta pestaña no los mostraría y al
  // guardar los pisaría con su copia antigua
  useEffect(() => {
    const alGuardarOtra = (e) => {
      if (e.key !== CLAVE_DATOS) return;
      const nuevos = leerDatos(e.newValue);
      if (nuevos) setDatos(nuevos);
    };
    window.addEventListener("storage", alGuardarOtra);
    return () => window.removeEventListener("storage", alGuardarOtra);
  }, []);

  // Usuario con sesión iniciada (null si no hay o fue dado de baja)
  const usuario =
    datos.usuarios.find((u) => u.id === sesionId && u.activo) ?? null;

  // Cierra la sesión tras un rato sin actividad (un equipo de recepción queda a
  // la vista del público). Se compara la hora en vez de usar un solo temporizador
  // para que también cuente el tiempo con el computador suspendido
  const [sesionExpirada, setSesionExpirada] = useState(false);
  const conSesion = Boolean(usuario);
  useEffect(() => {
    if (!conSesion) return undefined;
    let ultima = Date.now();
    const revisar = () => {
      if (Date.now() - ultima < MINUTOS_INACTIVIDAD * 60_000) return false;
      sessionStorage.removeItem(CLAVE_SESION);
      setSesionId(null);
      setSesionExpirada(true);
      return true;
    };
    // Se revisa antes de anotar la actividad: el primer clic al volver después
    // del plazo no debe revivir la sesión
    const alUsar = () => {
      if (!revisar()) ultima = Date.now();
    };
    const eventos = ["pointerdown", "keydown", "wheel", "touchmove"];
    eventos.forEach((e) =>
      window.addEventListener(e, alUsar, { capture: true, passive: true }),
    );
    const intervalo = setInterval(revisar, 10_000);
    return () => {
      eventos.forEach((e) =>
        window.removeEventListener(e, alUsar, { capture: true }),
      );
      clearInterval(intervalo);
    };
  }, [conSesion]);

  // Recibe una función que toma los datos actuales y devuelve los nuevos
  const actualizar = (fn) => setDatos(fn);

  const restablecer = () => setDatos(crearDatosIniciales());

  // Devuelve un mensaje de error, o null si el ingreso fue exitoso
  const ingresar = (correo, clave) => {
    const u = datos.usuarios.find(
      (x) => x.correo === correo.trim().toLowerCase(),
    );
    if (!u || u.clave !== clave) return "Correo o contraseña incorrectos.";
    if (!u.activo)
      return "Tu cuenta está desactivada. Contacta al administrador.";
    sessionStorage.setItem(CLAVE_SESION, u.id);
    setSesionId(u.id);
    setSesionExpirada(false);
    return null;
  };

  const salir = () => {
    sessionStorage.removeItem(CLAVE_SESION);
    setSesionId(null);
  };

  return (
    <AppContext.Provider
      value={{
        datos,
        actualizar,
        restablecer,
        usuario,
        sesionExpirada,
        ingresar,
        salir,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
