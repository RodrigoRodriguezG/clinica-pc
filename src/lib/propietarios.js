import { COMUNAS_BIOBIO, ESTADO_ENTREGADO } from "../constantes.js";
import { estaAbierta, fichasDeEquipo } from "./fichas.js";
import { normalizarTelefono } from "./texto.js";

// Datos personales del propietario como se guardan. El RUT va aparte: lo
// identifica y no se corrige
export const limpiarContacto = (form) => ({
  nombre: (form.nombre ?? "").trim(),
  apellidoPaterno: (form.apellidoPaterno ?? "").trim(),
  apellidoMaterno: (form.apellidoMaterno ?? "").trim(),
  correo: (form.correo ?? "").trim().toLowerCase(),
  telefono: normalizarTelefono(form.telefono),
  comuna: form.comuna ?? "",
  sector: (form.sector ?? "").trim(),
});

// Mensaje de error, o null si los datos (ya limpios) se pueden guardar
export function validarContacto(contacto) {
  if (!contacto.nombre || !contacto.apellidoPaterno || !contacto.apellidoMaterno)
    return "Completa nombre y apellidos.";
  if (!COMUNAS_BIOBIO.includes(contacto.comuna))
    return "Selecciona una comuna de la lista.";
  if (!/^\d{8,9}$/.test(contacto.telefono))
    return "El teléfono debe tener 8 o 9 dígitos.";
  return null;
}

export const equiposDePropietario = (datos, id) =>
  datos.equipos.filter((e) => e.propietarioId === id);

// Con una atención en curso, en cualquier sede, aún se necesita su contacto
export const tieneAtencionAbierta = (datos, id) =>
  equiposDePropietario(datos, id).some((e) =>
    fichasDeEquipo(datos, e.id).some((f) => estaAbierta(datos, f)),
  );

// Equipos cuya última atención terminó sin entrega: pueden seguir en la Clínica
export const equiposSinEntregar = (datos, id) =>
  equiposDePropietario(datos, id).filter((e) => {
    const [ultima] = fichasDeEquipo(datos, e.id);
    return ultima && ultima.estado !== ESTADO_ENTREGADO;
  });

// Borra a la persona y los equipos que nunca se recibieron. Los atendidos quedan
// sin propietario, para conservar el historial técnico de sus fichas
export function borrarPropietario(datos, id) {
  if (tieneAtencionAbierta(datos, id)) return datos;
  const conFicha = new Set(datos.fichas.map((f) => f.equipoId));
  return {
    ...datos,
    propietarios: datos.propietarios.filter((p) => p.id !== id),
    equipos: datos.equipos
      .filter((e) => e.propietarioId !== id || conFicha.has(e.id))
      .map((e) => (e.propietarioId === id ? { ...e, propietarioId: null } : e)),
  };
}
