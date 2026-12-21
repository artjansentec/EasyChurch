import type { MetadataRoute } from "next";

// "Adicionar à tela inicial": abre o EasyChurch como um app, sem a barra do navegador.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EasyChurch · Igreja de Cristo",
    short_name: "EasyChurch",
    description: "Escalas, eventos e avisos da Igreja de Cristo",
    start_url: "/escala",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "pt-BR",
    background_color: "#f7f5f0",
    theme_color: "#1f2433",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
