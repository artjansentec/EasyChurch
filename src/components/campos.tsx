"use client";

import { Popover } from "@base-ui/react/popover";
import { Select } from "@base-ui/react/select";
import { useId, useState, type ReactNode } from "react";
import { type DateRange, DayPicker } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import { cx } from "./ui";

// Campos de escolha do site (no estilo dos componentes do MUI): lista suspensa, data,
// período e hora. Base UI (do time do MUI) cuida do comportamento e da acessibilidade;
// o visual é o do Figma, com os tokens de globals.css (funciona no modo escuro).

type Tamanho = "normal" | "pequeno";

const GATILHO: Record<Tamanho, string> = {
  normal: "min-h-12 rounded-xl px-4 py-3 text-sm",
  pequeno: "min-h-8 rounded-lg px-2.5 py-1.5 text-xs",
};

const classeGatilho = (tamanho: Tamanho, extra?: string) =>
  cx(
    "group flex w-full items-center justify-between gap-2 border border-borda bg-superficie text-left font-normal text-texto outline-none transition select-none",
    "hover:border-dourado/50 focus-visible:border-dourado focus-visible:ring-2 focus-visible:ring-dourado/25",
    "data-popup-open:border-dourado data-popup-open:ring-2 data-popup-open:ring-dourado/25",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50",
    GATILHO[tamanho],
    extra,
  );

const POPUP =
  "origin-[var(--transform-origin)] rounded-2xl border border-borda bg-superficie text-texto shadow-[0_12px_40px_-8px_rgba(15,23,42,0.25)] outline-none transition-[scale,opacity] duration-150 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

/** Rótulo pequeno em cima do campo (o mesmo dos formulários do site). */
function Rotulo({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span id={id} className="text-xs font-bold text-suave">
      {children}
    </span>
  );
}

function Seta() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-suave transition group-data-popup-open:rotate-180"
      aria-hidden
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Visto() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m3 8.5 3.5 3.5L13 4.5" />
    </svg>
  );
}

function IconeCalendario() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="shrink-0 text-dourado" aria-hidden>
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
    </svg>
  );
}

function IconeRelogio() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="shrink-0 text-dourado" aria-hidden>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.5V8l2.5 1.5" />
    </svg>
  );
}

export interface Opcao<V extends string> {
  value: V;
  label: string;
  /** Texto menor ao lado (ex.: a data do evento). */
  detalhe?: string;
}

/** Lista suspensa no estilo do site. `value = ""` mostra o placeholder. */
export function Selecao<V extends string>({
  rotulo,
  ariaLabel,
  value,
  onChange,
  opcoes,
  placeholder = "Escolha…",
  tamanho = "normal",
  disabled,
  required,
  name,
  icone,
  className,
}: {
  rotulo?: ReactNode;
  ariaLabel?: string;
  value: V | "";
  onChange: (v: V) => void;
  opcoes: Opcao<V>[];
  placeholder?: string;
  tamanho?: Tamanho;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  icone?: ReactNode;
  className?: string;
}) {
  const id = useId();
  const atual = opcoes.find((o) => o.value === value);
  return (
    <div className={cx("flex flex-col gap-1", className)}>
      {rotulo && <Rotulo id={id}>{rotulo}</Rotulo>}
      <Select.Root
        value={value === "" ? null : value}
        onValueChange={(v) => v !== null && onChange(v as V)}
        disabled={disabled}
        required={required}
        name={name}
      >
        <Select.Trigger className={classeGatilho(tamanho)} aria-labelledby={rotulo ? id : undefined} aria-label={rotulo ? undefined : ariaLabel}>
          <span className="flex min-w-0 items-center gap-2">
            {icone}
            <span className={cx("truncate", !atual && "text-suave")}>
              {atual ? (
                <>
                  {atual.label}
                  {atual.detalhe && <span className="ml-1.5 text-suave">{atual.detalhe}</span>}
                </>
              ) : (
                placeholder
              )}
            </span>
          </span>
          <Seta />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="z-50 outline-none" sideOffset={6} alignItemWithTrigger={false}>
            <Select.Popup className={cx(POPUP, "min-w-[var(--anchor-width)] max-w-[min(28rem,calc(100vw-1.5rem))]")}>
              <Select.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto p-1.5">
                {opcoes.map((o) => (
                  <Select.Item
                    key={o.value}
                    value={o.value}
                    className={cx(
                      "flex cursor-pointer items-center gap-2 rounded-xl px-3 outline-none select-none",
                      tamanho === "pequeno" ? "py-1.5 text-xs" : "py-2.5 text-sm",
                      "data-highlighted:bg-dourado-claro data-highlighted:text-dourado-texto data-selected:font-bold",
                    )}
                  >
                    <Select.ItemText className="min-w-0 flex-1 truncate">
                      {o.label}
                      {o.detalhe && <span className="ml-1.5 font-normal text-suave">{o.detalhe}</span>}
                    </Select.ItemText>
                    <Select.ItemIndicator className="text-dourado">
                      <Visto />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

// ——— Datas ———
// O site guarda datas como texto "aaaa-mm-dd"; o calendário trabalha com Date local ao meio-dia
// (assim não pula de dia por causa do fuso).

function paraDate(iso: string): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12) : undefined;
}

function paraIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const formatoCurto = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
const formatoSemAno = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });

/** "sáb., 10 de jan. de 2027" → "sáb, 10 jan 2027" (mais limpo no botão). */
function dataLegivel(iso: string): string {
  const d = paraDate(iso);
  return d ? formatoCurto.format(d).replace(/\./g, "").replace(/ de /g, " ") : "";
}

const CLASSES_CALENDARIO = {
  root: "relative p-3 text-sm",
  months: "flex flex-col",
  month: "flex flex-col gap-2",
  month_caption: "flex h-9 items-center px-2 font-titulo text-base font-bold capitalize",
  nav: "absolute top-3 right-3 z-10 flex gap-1",
  button_previous:
    "grid size-9 place-items-center rounded-full text-suave hover:bg-fundo hover:text-texto disabled:opacity-30 [&_svg]:size-4 [&_svg]:fill-current",
  button_next:
    "grid size-9 place-items-center rounded-full text-suave hover:bg-fundo hover:text-texto disabled:opacity-30 [&_svg]:size-4 [&_svg]:fill-current",
  month_grid: "border-collapse",
  weekdays: "",
  weekday: "size-10 text-[11px] font-bold text-suave uppercase",
  week: "",
  day: "group/dia size-10 p-0.5 text-center",
  day_button:
    "grid size-9 place-items-center rounded-full text-sm outline-none transition hover:bg-dourado-claro focus-visible:ring-2 focus-visible:ring-dourado/40 group-data-selected/dia:bg-dourado group-data-selected/dia:hover:bg-dourado group-data-selected/dia:font-bold group-data-selected/dia:text-white dark:group-data-selected/dia:text-noite",
  today: "[&>button]:font-bold [&>button]:text-dourado-texto [&>button]:ring-1 [&>button]:ring-dourado/50",
  outside: "opacity-35",
  disabled: "pointer-events-none opacity-25",
  selected: "",
  range_start: "rounded-l-full bg-dourado-claro",
  range_end: "rounded-r-full bg-dourado-claro",
  range_middle:
    "bg-dourado-claro [&>button]:!bg-transparent [&>button]:!font-normal [&>button]:!text-dourado-texto",
  hidden: "invisible",
  footer: "pt-2",
};

/** Escolhe um dia num calendário (aaaa-mm-dd). */
export function CampoData({
  rotulo,
  ariaLabel,
  value,
  onChange,
  min,
  max,
  placeholder = "Escolha a data",
  tamanho = "normal",
  disabled,
}: {
  rotulo?: ReactNode;
  ariaLabel?: string;
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  tamanho?: Tamanho;
  disabled?: boolean;
}) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const selecionado = paraDate(value);
  const antes = min ? paraDate(min) : undefined;
  const depois = max ? paraDate(max) : undefined;
  return (
    <div className="flex flex-col gap-1">
      {rotulo && <Rotulo id={id}>{rotulo}</Rotulo>}
      <Popover.Root open={aberto} onOpenChange={setAberto}>
        <Popover.Trigger
          disabled={disabled}
          className={classeGatilho(tamanho)}
          aria-labelledby={rotulo ? id : undefined}
          aria-label={rotulo ? undefined : ariaLabel}
        >
          <span className="flex min-w-0 items-center gap-2">
            <IconeCalendario />
            <span className={cx("truncate", !value && "text-suave")}>{value ? dataLegivel(value) : placeholder}</span>
          </span>
          <Seta />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner className="z-50" sideOffset={6} align="start">
            <Popover.Popup className={POPUP}>
              <DayPicker
                mode="single"
                required
                locale={ptBR}
                selected={selecionado}
                defaultMonth={selecionado ?? antes}
                onSelect={(d) => {
                  // Tocar no dia já escolhido só fecha (não apaga a data).
                  if (d) onChange(paraIso(d));
                  setAberto(false);
                }}
                disabled={[...(antes ? [{ before: antes }] : []), ...(depois ? [{ after: depois }] : [])]}
                startMonth={antes}
                endMonth={depois}
                classNames={CLASSES_CALENDARIO}
              />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

/** Escolhe um dia ou um período no mesmo calendário (fim opcional: igual ao início). */
export function CampoPeriodo({
  rotulo,
  inicio,
  fim,
  onChange,
  min,
}: {
  rotulo?: ReactNode;
  inicio: string;
  fim: string;
  onChange: (inicio: string, fim: string) => void;
  min?: string;
}) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const antes = min ? paraDate(min) : undefined;
  const faixa: DateRange | undefined = inicio ? { from: paraDate(inicio), to: paraDate(fim || inicio) } : undefined;
  const texto = !inicio
    ? "Escolha o dia ou o período"
    : !fim || fim === inicio
      ? dataLegivel(inicio)
      : `${formatoSemAno.format(paraDate(inicio)!).replace(/\./g, "").replace(/ de /g, " ")} → ${dataLegivel(fim)}`;
  return (
    <div className="flex flex-col gap-1">
      {rotulo && <Rotulo id={id}>{rotulo}</Rotulo>}
      <Popover.Root open={aberto} onOpenChange={setAberto}>
        <Popover.Trigger className={classeGatilho("normal")} aria-labelledby={rotulo ? id : undefined} aria-label={rotulo ? undefined : "Período"}>
          <span className="flex min-w-0 items-center gap-2">
            <IconeCalendario />
            <span className={cx("truncate", !inicio && "text-suave")}>{texto}</span>
          </span>
          <Seta />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner className="z-50" sideOffset={6} align="start">
            <Popover.Popup className={POPUP}>
              <DayPicker
                mode="range"
                locale={ptBR}
                selected={faixa}
                defaultMonth={faixa?.from ?? antes}
                onSelect={(r) => onChange(r?.from ? paraIso(r.from) : "", r?.to ? paraIso(r.to) : "")}
                disabled={antes ? { before: antes } : undefined}
                startMonth={antes}
                classNames={CLASSES_CALENDARIO}
                footer={
                  <div className="flex items-center justify-between gap-3 border-t border-borda px-1 pt-3 text-xs text-suave">
                    <span>Toque no primeiro e no último dia. Um dia só: toque uma vez.</span>
                    <Popover.Close className="shrink-0 rounded-lg bg-dourado px-3 py-1.5 font-bold text-white dark:text-noite">
                      Pronto
                    </Popover.Close>
                  </div>
                }
              />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

/** Horários de 15 em 15 minutos (06:00 a 23:45), mais o horário atual se for quebrado. */
function horarios(atual: string): Opcao<string>[] {
  const lista: string[] = [];
  for (let h = 6; h < 24; h++) for (const m of [0, 15, 30, 45]) lista.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  if (/^\d{2}:\d{2}$/.test(atual) && !lista.includes(atual)) {
    lista.push(atual);
    lista.sort();
  }
  return lista.map((v) => ({ value: v, label: v.replace(":00", "h").replace(":", "h") }));
}

/** Escolhe a hora (hh:mm). */
export function CampoHora({
  rotulo,
  value,
  onChange,
  required,
}: {
  rotulo?: ReactNode;
  value: string;
  onChange: (hhmm: string) => void;
  required?: boolean;
}) {
  return (
    <Selecao
      rotulo={rotulo}
      ariaLabel="Hora"
      value={value}
      onChange={onChange}
      opcoes={horarios(value)}
      placeholder="Escolha a hora"
      required={required}
      icone={<IconeRelogio />}
    />
  );
}
