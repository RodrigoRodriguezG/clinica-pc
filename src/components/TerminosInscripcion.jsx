import { IconoChevronAbajo } from "./ui/iconos.jsx";

const TERMINOS = [
  {
    titulo: "Qué datos pedimos",
    texto:
      "RUT, nombre, correo, teléfono, comuna y sector, y los datos de los equipos que inscribes.",
  },
  {
    titulo: "Para qué los usamos",
    texto:
      "Solo para atenderte en la Clínica del PC de INACAP: recibir y revisar tu equipo, avisarte, entregártelo y conocer tu opinión. También para hacer informes internos.",
  },
  {
    // El formulario autocompleta con el RUT: no basta con nombrar al personal
    titulo: "Quién los ve",
    texto:
      "El personal de la Clínica, según su función. El técnico asignado ve tu nombre y teléfono mientras atiende tu equipo. Además, al escribir un RUT ya inscrito, este formulario completa sus datos de contacto.",
  },
  {
    titulo: "Cuánto tiempo",
    texto:
      "Se conservan como historial de atenciones, sin un plazo fijo. Si pides eliminarlos, queda solo el registro técnico del equipo, sin tu nombre ni tu contacto.",
  },
  {
    titulo: "Tus derechos",
    texto:
      "Puedes pedir ver, corregir o eliminar tus datos en la Clínica de tu sede, con tu cédula. Los cambios los hace una persona autorizada. Eliminarlos también retira tu autorización. Si tu equipo está en atención, se eliminan cuando esta termine.",
  },
  {
    titulo: "Leyes",
    texto:
      "Seguimos la Ley 19.628, vigente hoy, y tomamos como referencia la Ley 21.719, que la actualiza y refuerza estos derechos. Sus cambios rigen desde el 15 de octubre de 2027.",
  },
  {
    titulo: "Prototipo",
    texto: "Los datos quedan guardados en el navegador donde te inscribes.",
  },
];

// Términos que acepta el propietario al inscribirse por QR. Se despliegan en el
// mismo formulario, para leerlos sin perder lo escrito
export default function TerminosInscripcion() {
  return (
    <details className="group rounded-control border border-neutral-200 bg-white">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold text-neutral-700 [&::-webkit-details-marker]:hidden">
        Leer términos y condiciones
        <IconoChevronAbajo className="h-4 w-4 shrink-0 transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <dl className="space-y-3 border-t border-neutral-200 p-3.5 text-sm leading-relaxed">
        {TERMINOS.map(({ titulo, texto }) => (
          <div key={titulo}>
            <dt className="font-semibold text-neutral-900">{titulo}</dt>
            <dd className="text-neutral-700">{texto}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
