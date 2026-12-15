import { useApp } from "../store.jsx";
import { nombreRol } from "../lib/roles.js";
import FormularioClave from "../components/FormularioClave.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import Seccion from "../components/ui/Seccion.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";

export default function MiCuenta() {
  const { datos, usuario: yo } = useApp();

  const filas = [
    ["Nombre", yo.nombre],
    ["RUT", yo.rut || "Sin RUT"],
    ["Correo", yo.correo],
    ["Rol", nombreRol(datos, yo.rol)],
    ["Sede", yo.sede || "Sin sede asignada"],
  ];

  return (
    <div className="space-y-8">
      <Encabezado
        titulo="Mi cuenta"
        descripcion="Consulta tus datos y cambia tu contraseña."
      />

      <Seccion
        titulo="Datos personales"
        descripcion="Si hay un error, pide la corrección a quien administra los usuarios."
      >
        <Tarjeta className="p-5 sm:p-6">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            {filas.map(([etiqueta, valor]) => (
              <div key={etiqueta}>
                <dt className="text-slate-600">{etiqueta}</dt>
                <dd className="font-medium wrap-anywhere text-slate-900">
                  {valor}
                </dd>
              </div>
            ))}
          </dl>
        </Tarjeta>
      </Seccion>

      <Seccion
        titulo="Contraseña"
        descripcion="Para cambiarla, confirma primero la contraseña actual."
      >
        <Tarjeta className="p-5 sm:p-6">
          <FormularioClave />
        </Tarjeta>
      </Seccion>
    </div>
  );
}
