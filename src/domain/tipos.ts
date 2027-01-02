// Tipos do domínio. Nada aqui conhece banco, rede ou Next.js.

/** Data no formato YYYY-MM-DD (sem hora, fuso de Brasília). */
export type DataISO = string;

export type Nivel = "gosta" | "pode" | "nunca";
export type Frequencia = "comum" | "permitida" | "rara";
export type Origem = "auto" | "manual" | "substituicao";
export type Permissao = "admin" | "escala" | "consulta";

export interface Funcao {
  id: number;
  slug: string;
  nome: string;
  emoji: string;
  qtdPorDomingo: number;
  ordem: number;
  /** Id da função que esta acompanha (mesma pessoa), ex.: Oferta → Ceia. Vem da configuração "Ceia e Oferta juntas". */
  segue?: number;
}

export interface Pessoa {
  id: number;
  nome: string;
  /** Nome que aparece na mensagem da escala ("Tiago G"). */
  apelido: string;
  ativo: boolean;
  /** Visitante: fica inativo e só entra na escala à mão (ex.: Mensagem). */
  visitante?: boolean;
}

export interface Preferencia {
  pessoaId: number;
  funcaoId: number;
  nivel: Nivel;
}

export interface Combinacao {
  funcaoA: number;
  funcaoB: number;
  frequencia: Frequencia;
}

export interface Indisponibilidade {
  pessoaId: number;
  inicio: DataISO;
  fim: DataISO;
}

export interface Escalacao {
  id?: number;
  data: DataISO;
  funcaoId: number;
  /** 1 ou 2 (Ajudantes têm duas vagas). */
  vaga: number;
  pessoaId: number | null;
  backupPessoaId: number | null;
  origem: Origem;
  /** Edição manual: uma nova geração não sobrescreve. */
  travada: boolean;
}

export type TipoAlerta =
  | "vaga_vazia"
  | "combinacao_usada"
  | "sem_backup"
  | "preferencia_nunca"
  | "indisponivel"
  | "conflito_no_dia";

export interface Alerta {
  data: DataISO;
  funcaoId: number;
  vaga: number;
  tipo: TipoAlerta;
  detalhe?: string;
}

/** Tudo o que as regras precisam saber sobre a igreja. */
export interface Contexto {
  funcoes: Funcao[];
  pessoas: Pessoa[];
  preferencias: Preferencia[];
  combinacoes: Combinacao[];
  indisponibilidades: Indisponibilidade[];
}

export interface Opcoes {
  /** Janela da carga recente, em semanas. Padrão: 8. */
  janelaSemanas: number;
  /** Máximo de funções da mesma pessoa no mesmo domingo. Padrão: 2. */
  maxFuncoesPorPessoa: number;
  /** Semente do sorteio (para testes reproduzíveis). */
  semente: number;
}

export const OPCOES_PADRAO: Opcoes = {
  janelaSemanas: 8,
  maxFuncoesPorPessoa: 2,
  semente: 1,
};
