"use client";

import { useLayoutEffect } from "react";

/**
 * Deixa o fundo do site branco só enquanto a folha está na tela (regra em globals.css).
 * Com `cacheComponents`, o Next guarda a página escondida depois que a pessoa sai: um <style> aqui
 * continuaria valendo e estragaria o modo escuro. A limpeza do efeito roda ao sair da página.
 */
export function FolhaBranca() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-folha", "");
    return () => html.removeAttribute("data-folha");
  }, []);
  return null;
}
