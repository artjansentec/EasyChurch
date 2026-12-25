import type { ReactNode } from "react";
import { cx } from "./ui";

// Ícones de linha, na cor do texto. São enfeite: o significado está sempre escrito ao lado ou no aria-label.

function Icone({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx("size-4 shrink-0", className)}
      aria-hidden
    >
      {children}
    </svg>
  );
}

/** Pessoa com ✓: quem está escalado. */
export function IconeEscalado({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="9" cy="7" r="4" />
      <path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" />
      <path d="m16 11 2 2 4-4" />
    </Icone>
  );
}

/** Escudo: quem fica de reserva. */
export function IconeBackup({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6z" />
    </Icone>
  );
}

/** Setas opostas: trocar a pessoa. */
export function IconeTrocar({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 8h16l-4-4" />
      <path d="M20 16H4l4 4" />
    </Icone>
  );
}

// Menu

export function IconeEscala({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
    </Icone>
  );
}

export function IconePessoas({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
    </Icone>
  );
}

export function IconeAgenda({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" />
    </Icone>
  );
}

export function IconeAvisos({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 10v4h3l8 4V6L7 10zM18.5 9.5a3.5 3.5 0 0 1 0 5" />
    </Icone>
  );
}

export function IconeConfiguracoes({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
    </Icone>
  );
}

/** Painel lateral com seta: recolher ou abrir o menu. */
export function IconeMenuLateral({ className, aberto }: { className?: string; aberto: boolean }) {
  return (
    <Icone className={className}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M9 4v16" />
      <path d={aberto ? "m16 10-2 2 2 2" : "m14 10 2 2-2 2"} />
    </Icone>
  );
}

export function IconeSol({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Icone>
  );
}

export function IconeLua({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" />
    </Icone>
  );
}

/** Desenho e cor de cada função da escala. Função nova, sem desenho próprio, usa o de pessoas. */
const FUNCOES: Record<string, { desenho: string; cor: string }> = {
  "escola-dominical": { desenho: "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14", cor: "#6b45a8" },
  abertura: { desenho: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3", cor: "#8f2f4d" },
  canticos: {
    desenho: "M9 18V5l11-2v13M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
    cor: "#1f7255",
  },
  ceia: { desenho: "M6 3h12c0 6-2 10-6 10S6 9 6 3zM12 13v8M8 21h8", cor: "#96610c" },
  oferta: { desenho: "M4 10h16v10H4zM8 10V7a4 4 0 0 1 8 0v3M12 14v2", cor: "#96610c" },
  leitura: { desenho: "M6 3h9l4 4v14H6zM9.5 11h6M9.5 15h6", cor: "#1f7255" },
  mensagem: { desenho: "M12 3v18M6 9h12", cor: "#8f2f4d" },
};

/** Quadrado colorido com o desenho da função. */
export function IconeFuncao({ slug }: { slug: string }) {
  const f = FUNCOES[slug];
  return (
    <span
      aria-hidden
      className="grid size-[42px] shrink-0 place-items-center rounded-xl text-white"
      style={{ background: f?.cor ?? "#6b45a8" }}
    >
      {f ? (
        <Icone className="size-[22px]">
          <path d={f.desenho} />
        </Icone>
      ) : (
        <IconePessoas className="size-[22px]" />
      )}
    </span>
  );
}
