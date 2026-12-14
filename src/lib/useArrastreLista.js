import { useEffect, useEffectEvent, useRef, useState } from "react";

// Devuelve una copia de la lista con el elemento de id dado movido a la
// posición "hasta". Repetirlo con los mismos datos no cambia nada más.
export const mover = (lista, id, hasta) => {
  const desde = lista.findIndex((elemento) => elemento.id === id);
  if (desde < 0 || desde === hasta || hasta < 0 || hasta >= lista.length)
    return lista;
  const copia = [...lista];
  const [elemento] = copia.splice(desde, 1);
  copia.splice(hasta, 0, elemento);
  return copia;
};

// Reordenar una lista arrastrando la manija de cada fila (mouse o touch, con
// Pointer Events) o con las flechas ↑/↓ del teclado cuando la manija tiene el
// foco. El orden cambia en vivo: onReordenar(id, hasta) se llama cada vez que
// el puntero cruza la mitad de otra fila.
export function useArrastreLista({ items, onReordenar }) {
  const [arrastrandoId, setArrastrandoId] = useState(null);
  const [anuncio, setAnuncio] = useState("");
  const filas = useRef(new Map());

  const anunciar = (posicion) =>
    setAnuncio(`Ítem movido a la posición ${posicion + 1} de ${items.length}.`);

  // Registra el elemento de la fila para medir su posición
  const refFila = (id) => (elemento) => {
    if (elemento) filas.current.set(id, elemento);
    else filas.current.delete(id);
  };

  const mitad = (id) => {
    const caja = filas.current.get(id)?.getBoundingClientRect();
    return caja ? caja.top + caja.height / 2 : Infinity;
  };

  // Mientras se arrastra se escucha en window y no en la manija: al mover la
  // fila, React reinserta su nodo y la manija pierde la captura del puntero
  const alMover = useEffectEvent((e) => {
    // Nueva posición: cuántas de las otras filas tienen su mitad por encima
    // del puntero (sirve aunque el puntero salte varias filas de una vez)
    const hasta = items.filter(
      (item) => item.id !== arrastrandoId && mitad(item.id) < e.clientY,
    ).length;
    const desde = items.findIndex((item) => item.id === arrastrandoId);
    if (desde >= 0 && hasta !== desde) onReordenar(arrastrandoId, hasta);
  });

  const alSoltar = useEffectEvent(() => {
    const posicion = items.findIndex((item) => item.id === arrastrandoId);
    setArrastrandoId(null);
    if (posicion >= 0) anunciar(posicion);
  });

  useEffect(() => {
    if (arrastrandoId === null) return;
    const moverPuntero = (e) => alMover(e);
    const soltar = () => alSoltar();
    window.addEventListener("pointermove", moverPuntero);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    return () => {
      window.removeEventListener("pointermove", moverPuntero);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
    };
  }, [arrastrandoId]);

  const propsManija = (id, indice) => ({
    onPointerDown: (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault(); // evita seleccionar texto al arrastrar
      setArrastrandoId(id);
    },
    onKeyDown: (e) => {
      const paso = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!paso) return;
      e.preventDefault();
      const hasta = indice + paso;
      if (hasta < 0 || hasta >= items.length) return;
      onReordenar(id, hasta);
      anunciar(hasta);
    },
  });

  return { arrastrandoId, anuncio, propsManija, refFila };
}
