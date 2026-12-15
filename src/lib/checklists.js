import { NO_APLICA, SERVICIOS, plantillasBaseDe } from "../constantes.js";
import { normalizar } from "./texto.js";

// Cada checklist pertenece a una clínica y representa un servicio: los
// servicios de la ficha son los nombres de los checklists elegidos.

export const esPlantillaDeServicio = (plantilla) =>
  Boolean(plantilla?.servicioBase);

export const plantillasDeClinica = (datos, clinicaId) =>
  datos.plantillas.filter((p) => p.clinicaId === clinicaId);

const mismoNombre = (a, b) => normalizar(a).trim() === normalizar(b).trim();

// ¿Ya hay un checklist con ese nombre en la clínica?
export const nombreOcupado = (datos, clinicaId, nombre, idActual = null) =>
  plantillasDeClinica(datos, clinicaId).some(
    (p) => p.id !== idActual && mismoNombre(p.nombre, nombre),
  );

// Checklist de la clínica cuyo nombre coincide con el servicio
// (null si no hay o el propietario eligió "Otro")
export const plantillaPorServicio = (datos, servicio, clinicaId) =>
  (servicio &&
    plantillasDeClinica(datos, clinicaId).find((p) =>
      mismoNombre(p.nombre, servicio),
    )) ||
  null;

// Primero los checklists de servicio (en el orden de SERVICIOS), después los
// adicionales de la clínica
export const plantillasOrdenadas = (datos, clinicaId) => {
  const propias = plantillasDeClinica(datos, clinicaId);
  const base = propias
    .filter(esPlantillaDeServicio)
    .sort(
      (a, b) => SERVICIOS.indexOf(a.nombre) - SERVICIOS.indexOf(b.nombre),
    );
  return [...base, ...propias.filter((p) => !esPlantillaDeServicio(p))];
};

// Los 3 checklists de servicio que le faltan a una clínica
export const plantillasBaseFaltantes = (plantillas, clinicaId) =>
  plantillasBaseDe(clinicaId).filter(
    (b) =>
      !plantillas.some(
        (p) =>
          p.clinicaId === clinicaId &&
          p.servicioBase &&
          mismoNombre(p.nombre, b.nombre),
      ),
  );

// Una ficha puede tener varios servicios: cada uno agrega su nombre y una
// copia de los ítems de su checklist (marcados con el checklist de origen)
export const aplicarPlantilla = (ficha, plantilla) =>
  ficha.plantillaIds.includes(plantilla.id)
    ? ficha
    : {
        ...ficha,
        plantillaIds: [...ficha.plantillaIds, plantilla.id],
        servicios: [...ficha.servicios, plantilla.nombre],
        checklist: [
          ...ficha.checklist,
          ...plantilla.items.map((i) => ({
            plantillaId: plantilla.id,
            itemId: i.id,
            texto: i.texto,
            ok: null,
          })),
        ],
      };

// Saca un servicio de la ficha junto con sus ítems
export const quitarPlantilla = (ficha, plantillaId) => {
  const n = ficha.plantillaIds.indexOf(plantillaId);
  if (n === -1) return ficha;
  return {
    ...ficha,
    plantillaIds: ficha.plantillaIds.filter((_, k) => k !== n),
    servicios: ficha.servicios.filter((_, k) => k !== n),
    checklist: ficha.checklist.filter((i) => i.plantillaId !== plantillaId),
  };
};

// Con algún ítem ya revisado, ese servicio no se puede quitar
export const servicioIniciado = (ficha, plantillaId) =>
  ficha.checklist.some((i) => i.plantillaId === plantillaId && i.ok !== null);

// Ítems de la ficha agrupados por servicio, en el orden en que se eligieron
export const seccionesChecklist = (ficha) =>
  ficha.plantillaIds.map((plantillaId, n) => ({
    plantillaId,
    nombre: ficha.servicios[n],
    items: ficha.checklist.filter((i) => i.plantillaId === plantillaId),
  }));

export const textoServicios = (ficha) => (ficha.servicios ?? []).join(", ");

// Resultado de un ítem. Se guarda en "ok": true = correcto, false = con falla,
// "na" = no aplica, null = pendiente. En la interfaz se usan las claves
export const RESULTADO = { ok: true, falla: false, na: NO_APLICA };

export const claveResultado = (ok) =>
  Object.keys(RESULTADO).find((clave) => RESULTADO[clave] === ok) ?? null;
