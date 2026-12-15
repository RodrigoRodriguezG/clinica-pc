import { useState } from "react";
import { useApp } from "../store.jsx";
import { reasignarFicha } from "../lib/fichas.js";
import Alerta from "./ui/Alerta.jsx";
import Boton from "./ui/Boton.jsx";
import SelectorTecnicos from "./SelectorTecnicos.jsx";

// Fila de la lista de fichas por reasignar; el selector se abre debajo
export default function ReasignarFicha({ ficha, clinica }) {
  const { datos, actualizar, usuario } = useApp();
  const [abierto, setAbierto] = useState(false);
  const [seleccion, setSeleccion] = useState([]);
  const [error, setError] = useState("");

  const equipo = datos.equipos.find((e) => e.id === ficha.equipoId);
  const motivo = [...ficha.observaciones]
    .reverse()
    .find((o) => o.texto.startsWith("Rechazó la ficha"))?.texto;

  const alternar = (id) =>
    setSeleccion((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );

  const confirmar = () => {
    if (seleccion.length < 1 || seleccion.length > 2)
      return setError("Asigna uno o dos técnicos.");
    actualizar((d) => ({
      ...d,
      fichas: d.fichas.map((f) =>
        f.id === ficha.id ? reasignarFicha(f, seleccion, usuario.id) : f,
      ),
    }));
  };

  return (
    <li className="space-y-3 px-4 py-2.5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 text-sm wrap-anywhere">
          <p className="font-semibold text-slate-900">
            {ficha.numero} · {equipo?.numeroEquipo} · {equipo?.tipo}
          </p>
          {motivo && <p className="text-slate-600">{motivo}</p>}
        </div>
        <Boton
          variante="secundario"
          tamano="sm"
          className="shrink-0"
          aria-expanded={abierto}
          aria-label={`${abierto ? "Cancelar" : "Reasignar"} ${ficha.numero}`}
          onClick={() => setAbierto(!abierto)}
        >
          {abierto ? "Cancelar" : "Reasignar"}
        </Boton>
      </div>

      {abierto && (
        <div className="space-y-3 rounded-control border border-slate-200 bg-slate-50 p-4">
          <SelectorTecnicos
            clinica={clinica}
            seleccion={seleccion}
            onAlternar={alternar}
            excluir={ficha.rechazadaPor ?? []}
          />
          {error && (
            <Alerta variante="error" role="alert">
              {error}
            </Alerta>
          )}
          <Boton onClick={confirmar}>Reasignar ficha</Boton>
        </div>
      )}
    </li>
  );
}
