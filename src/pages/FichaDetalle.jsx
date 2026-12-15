import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useApp } from "../store.jsx";
import { nombreClinica } from "../lib/clinicas.js";
import { formatearFecha, fechaLocal } from "../lib/fechas.js";
import { fichasVisibles } from "../lib/fichas.js";
import { clinicaDeFicha, tieneAlcance } from "../lib/sedes.js";
import DetalleFicha from "../components/DetalleFicha.jsx";
import Boton from "../components/ui/Boton.jsx";
import Encabezado from "../components/ui/Encabezado.jsx";
import EnlaceVolver from "../components/ui/EnlaceVolver.jsx";
import EstadoVacio from "../components/ui/EstadoVacio.jsx";
import { IconoFichas } from "../components/ui/iconos.jsx";

export default function FichaDetalle() {
  const { fichaId } = useParams();
  const { datos, usuario } = useApp();
  const { state } = useLocation();
  const navegar = useNavigate();

  // Una ficha que el usuario no puede ver se trata como no encontrada
  const ficha = fichasVisibles(datos, usuario).find((f) => f.id === fichaId);

  if (!ficha) {
    return (
      <div className="mx-auto max-w-xl">
        <EstadoVacio
          icono={<IconoFichas className="h-6 w-6" />}
          titulo="Ficha no encontrada"
          descripcion="Puede que el enlace sea incorrecto o que no tengas acceso a esta ficha."
          accion={
            <Boton as={Link} to="/fichas">
              Volver a fichas
            </Boton>
          }
        />
      </div>
    );
  }

  const equipo = datos.equipos.find((e) => e.id === ficha.equipoId);
  // Quien rechaza una ficha deja de verla, salvo que vea todas las fichas
  const alRechazar = () => {
    if (!tieneAlcance(usuario, "fichas"))
      navegar(state?.volver ?? "/fichas", { replace: true });
  };

  return (
    <div className="space-y-6">
      {/* También se llega desde Retroalimentación: el texto sirve para ambas */}
      <EnlaceVolver a="/fichas">Volver al listado</EnlaceVolver>
      <Encabezado
        eyebrow={nombreClinica(clinicaDeFicha(datos, ficha))}
        titulo={
          [equipo?.tipo, equipo?.marca, equipo?.modelo]
            .filter(Boolean)
            .join(" · ") || "Equipo no disponible"
        }
        descripcion={`Ficha ${ficha.numero} · Recibida el ${formatearFecha(fechaLocal(ficha.creada))}`}
      />
      <DetalleFicha key={ficha.id} ficha={ficha} onRechazada={alRechazar} />
    </div>
  );
}
