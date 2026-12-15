import { useApp } from "../store.jsx";
import FormularioClave from "../components/FormularioClave.jsx";
import Boton from "../components/ui/Boton.jsx";
import Tarjeta from "../components/ui/Tarjeta.jsx";
import { LogoInacap } from "../components/ui/LogoInacap.jsx";

// Primera pantalla de quien ingresa con una contraseña que no eligió: cuentas
// nuevas, importadas desde Excel o restablecidas por el administrador.
export default function CambioClaveObligatorio() {
  const { usuario, salir } = useApp();

  return (
    <main className="flex min-h-screen flex-col justify-center bg-neutral-100 px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center gap-3 text-tinta">
          <LogoInacap className="h-6 w-auto" iconoClassName="text-inacap" />
          <span aria-hidden="true" className="h-6 w-px bg-neutral-300" />
          <p className="text-base font-bold leading-tight">Clínica del PC</p>
        </div>

        <Tarjeta className="p-6 sm:p-8">
          <header className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-tinta">
              Crea tu contraseña
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Hola, {usuario.nombre}. Ingresaste con una contraseña temporal:
              cámbiala por una que solo tú conozcas para continuar.
            </p>
          </header>
          <FormularioClave obligatorio />
          <div className="mt-4 text-center">
            <Boton variante="enlace" onClick={salir}>
              Cerrar sesión
            </Boton>
          </div>
        </Tarjeta>
      </div>
    </main>
  );
}
