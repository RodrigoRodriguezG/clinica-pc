import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// Política de contenido (CSP) del sitio compilado: solo se ejecutan los scripts
// del propio sitio y la página no puede conectarse a ningún servidor. Los estilos
// en línea se permiten porque React los usa en algunos componentes.
const POLITICA = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

// Solo al compilar: el servidor de desarrollo necesita scripts en línea
const politicaDeContenido = () => ({
  name: "politica-de-contenido",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      attrs: { "http-equiv": "Content-Security-Policy", content: POLITICA },
      injectTo: "head-prepend",
    },
  ],
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), politicaDeContenido()],
});
