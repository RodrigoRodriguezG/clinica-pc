import { permisosDeRol } from "./roles.js";
import { fichasEnCursoDe } from "./fichas.js";
import { FORMATO_CORREO } from "./importacion.js";
import { formatearRut, mismoRut, validarRut } from "./rut.js";

// Cambio de rol: el usuario queda con los permisos base del nuevo rol
export const aplicarRol = (datos, usuario, rol) => ({
  ...usuario,
  rol,
  permisos: permisosDeRol(datos, rol),
});

// Dar de baja o reactivar a uno o varios usuarios (no se borran: se conserva
// su historial)
export const cambiarActivo = (datos, ids, activo) => ({
  ...datos,
  usuarios: datos.usuarios.map((u) =>
    ids.includes(u.id) ? { ...u, activo } : u,
  ),
});

// Motivo por el que no se puede cambiar el rol de alguien (null si se puede)
export function motivoBloqueoCambioRol(datos, usuario, yo) {
  if (usuario.id === yo.id) return "No puedes cambiar tu propio rol.";
  if (fichasEnCursoDe(datos, usuario.id).length > 0)
    return "Tiene equipos en trabajo. Espera a que cierre sus fichas.";
  return null;
}

// Valida nombre, RUT y correo al crear o editar un usuario. `idPropio` es el id
// de quien se edita, para no compararlo consigo mismo. Devuelve un mensaje de
// error o null si los datos son válidos.
export function validarDatosUsuario(datos, { nombre, rut, correo }, idPropio) {
  const { rut: rutLimpio, correo: correoLimpio } = limpiarDatosUsuario({
    nombre,
    rut,
    correo,
  });
  const otros = datos.usuarios.filter((u) => u.id !== idPropio);
  if (!nombre.trim()) return "Escribe el nombre.";
  if (!validarRut(rut)) return "Ingresa un RUT válido (ej. 12.345.678-5).";
  if (otros.some((u) => mismoRut(u.rut, rutLimpio)))
    return "Ese RUT ya está registrado.";
  if (!FORMATO_CORREO.test(correoLimpio)) return "El correo no es válido.";
  if (otros.some((u) => u.correo === correoLimpio))
    return "Ese correo ya está registrado.";
  return null;
}

// Los datos tal como se guardan: sin espacios, RUT con puntos y correo en minúsculas
export const limpiarDatosUsuario = ({ nombre, rut, correo }) => ({
  nombre: nombre.trim(),
  rut: formatearRut(rut),
  correo: correo.trim().toLowerCase(),
});

export const LARGO_MINIMO_CLAVE = 8;

// Contraseña elegida por la propia persona (misma regla de largo que al crear)
export function validarNuevaClave(yo, { nueva, confirmacion }) {
  if (nueva.length < LARGO_MINIMO_CLAVE)
    return `La nueva contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres.`;
  if (nueva !== confirmacion) return "Las contraseñas nuevas no coinciden.";
  if (nueva === yo.clave)
    return "La nueva contraseña debe ser distinta de la actual.";
  return null;
}

// Cambio voluntario desde "Mi cuenta": exige además la contraseña actual
export const validarCambioClave = (yo, form) =>
  form.actual !== yo.clave
    ? "La contraseña actual no es correcta."
    : validarNuevaClave(yo, form);

// Sin 0/O ni 1/I, para que se pueda dictar. Son 32 caracteres: cada byte
// aleatorio se reparte parejo entre todos
const CARACTERES_CLAVE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Contraseña temporal al restablecer; la persona la cambia al ingresar
export const generarClaveTemporal = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(10)),
    (n) => CARACTERES_CLAVE[n % CARACTERES_CLAVE.length],
  ).join("");
