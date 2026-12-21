# Arquitetura do EasyChurch

> Desenho técnico do sistema. As **regras** ficam em [`REGRAS.md`](REGRAS.md) e o **histórico das decisões** em [`CONTEXTO.md`](CONTEXTO.md).
> As telas aqui são só uma **lista do que precisa existir**. O visual será desenhado depois.

---

## 1. Visão geral

```mermaid
flowchart LR
    C[Coordenador<br/>navegador] -->|painel| V
    W[Coordenador<br/>WhatsApp] -->|comando| M[WhatsApp Cloud API]
    M -->|webhook| V
    V -->|resposta| M
    subgraph V[Next.js na Vercel]
        UI[Páginas do painel]
        API[Rotas de API]
        D[Domínio<br/>regras puras]
    end
    UI --> D
    API --> D
    D --> DB[(Neon<br/>Postgres)]
    API --> OG[Banner<br/>Vercel OG]
    API --> ICS[Arquivo da agenda<br/>.ics por link]
```

**Princípio central:** toda regra de negócio (escala, substituição, combinações, texto da mensagem, lembretes) fica numa camada de **domínio pura**, sem banco e sem rede. O painel e o bot chamam as mesmas funções. Assim:

- a regra é escrita **uma vez** e testada com testes automáticos;
- o comando `escala` do bot e o botão **Copiar** do painel geram **exatamente o mesmo texto**.

## 2. Tecnologias

| Camada | Escolha | Motivo |
|---|---|---|
| Linguagem | TypeScript | Um idioma só no site, nas rotas e nas regras |
| Framework | Next.js (App Router) | Páginas, rotas de API e banners no mesmo projeto, grátis na Vercel |
| Banco | Neon (Postgres) + driver `@neondatabase/serverless` | Grátis, não pausa como o Supabase |
| Acesso ao banco | Drizzle ORM + drizzle-kit (migrações) | Leve, tipado, funciona bem em serverless |
| Validação | Zod | Valida formulários, comandos do bot e variáveis de ambiente |
| Testes | Vitest | Testa o domínio (algoritmo da escala) sem banco |
| Estilo | Tailwind CSS | Telas simples agora, fácil de trocar quando o visual for desenhado |
| Banners | `next/og` (`ImageResponse`) | Gera PNG por URL, sem serviço externo |
| Agenda | Arquivo `.ics` e link do Google Agenda, gerados pelo site | Sem conta Google e sem envio automático: o coordenador manda pela mensagem |
| WhatsApp | `fetch` direto na Graph API | Sem SDK, menos dependências |

Fuso horário fixo: **America/Sao_Paulo**. Datas de domingo são guardadas como `date` (sem hora).

## 3. Estrutura de pastas

```
src/
  app/                      # Next.js: páginas e rotas
    (painel)/               # páginas protegidas por login
      page.tsx              # início: próximo domingo + atalhos
      escala/               # escala por mês, gerar, editar, copiar, falta
      pessoas/              # lista, cadastro, preferências, indisponibilidades
      calendario/           # domingos sem culto
      eventos/              # eventos da igreja (Fase 3)
      coordenadores/        # quem pode usar o painel e o bot
    login/                  # usuário e senha
    api/
      agenda/[arquivo]/     # arquivo .ics de um link assinado
      whatsapp/             # webhook do bot (Fase 4)
      banner/               # imagens dos banners (Fase 3)
  domain/                   # REGRAS PURAS: sem banco, sem rede, 100% testadas
    escala/
      gerar.ts              # algoritmo da seção 3 do REGRAS.md
      substituir.ts         # falta → backup assume → novo backup
      combinacoes.ts        # quem pode acumular função no mesmo dia
      carga.ts              # contagem de carga recente
    mensagem/
      escala.ts             # texto do WhatsApp (seção 6 do REGRAS.md)
      avisos.ts             # texto dos avisos e eventos
    lembretes/
      planejar.ts           # o que precisa ser enviado hoje
    bot/
      comandos.ts           # interpreta "escala", "mês", "falta Nome"...
    tipos.ts
  db/
    schema.ts               # tabelas (Drizzle)
    client.ts               # conexão com o Neon
    repos/                  # leitura e gravação por assunto
  casos-de-uso/             # orquestra: lê do banco, chama o domínio, grava
    escala.ts               # gerar, falta, editar, travar, textos
    login.ts                # usuário e senha (scrypt), bloqueio após 5 erros
  actions/                  # Server Actions ("controllers"): validam com Zod e checam permissão
  integracoes/              # serviços externos (finos, sem regra)
    banner.tsx              # banner em imagem (Vercel OG), com o fundo escolhido
    ia-imagem.ts            # fundo por IA grátis (Pollinations, sem chave), pedido pelo servidor
    imagem.ts               # ajusta o fundo para 1080×1350 JPEG (sharp) e corta a marca da IA
    whatsapp.ts             # Fase 4
  lib/
    auth.ts                 # usuário atual e verificação de permissão
    session.ts              # cookie de sessão assinado
    env.ts                  # variáveis de ambiente validadas com Zod
  proxy.ts                  # redireciona para /login sem cookie (checagem otimista)
drizzle/                    # migrações geradas
scripts/
  seed.ts                   # carrega funções e combinações (dados públicos)
  seed-pessoas.ts           # carrega pessoas de um arquivo LOCAL fora do git
tests/                      # testes do domínio
```

Regra de dependência: `app` → `actions` → `casos-de-uso` → `domain` / `db` / `integracoes`. O `domain` **não importa** nada de fora dele.

## 4. Modelo de dados

```mermaid
erDiagram
    pessoas ||--o{ preferencias : tem
    funcoes ||--o{ preferencias : tem
    pessoas ||--o{ indisponibilidades : tem
    domingos ||--o{ escalacoes : tem
    funcoes ||--o{ escalacoes : tem
    pessoas ||--o{ escalacoes : "escalada / backup"
    escalacoes ||--o{ substituicoes : registra
    pessoas ||--o| coordenadores : pode_ser
    funcoes ||--o{ combinacoes : par
```

| Tabela | Colunas principais | Observações |
|---|---|---|
| `pessoas` | id, nome, apelido_escala, telefone, email, ativo | `apelido_escala` é o nome que aparece na mensagem ("Tiago G") |
| `funcoes` | id, nome, slug, emoji, qtd_por_domingo, ordem, ativa | Quem pode acumular é decidido só pela tabela `combinacoes` |
| `preferencias` | pessoa_id, funcao_id, nivel | nivel: `gosta` \| `pode` \| `nunca`. Sem linha = `nunca` |
| `combinacoes` | funcao_a_id, funcao_b_id, frequencia | frequencia: `comum` \| `permitida` \| `rara`. Par guardado em ordem (a < b) |
| `indisponibilidades` | pessoa_id, inicio, fim, motivo_interno | Intervalo de datas. O motivo **nunca** aparece em avisos |
| `domingos` | data (PK), tem_culto (default true), observacao | Só é preciso criar a linha quando **não** tem culto ou há observação |
| `escalacoes` | id, data, funcao_id, vaga, pessoa_id, backup_pessoa_id, origem, travada | `vaga` = 1 ou 2 (Ajudantes). `origem`: `auto` \| `manual` \| `substituicao`. `travada = true` impede que uma nova geração sobrescreva uma edição manual |
| `substituicoes` | id, escalacao_id, saiu_pessoa_id, entrou_pessoa_id, criado_em, criado_por | Histórico. Conta para a carga de quem entrou |
| `eventos` | id, titulo, inicio, local, descricao, imagem_url | Fase 3 |
| `coordenadores` | pessoa_id, usuario, senha_hash, tentativas, bloqueado_ate, telefone_whatsapp, permissao | permissao: `admin` \| `escala` \| `consulta`. Senha só como hash scrypt |
| `config` | chave, valor | `fundo_banner_escala` e `fundo_banner_evento`: id do fundo em uso |
| `fundos_banner` | id, descricao, origem, imagem, criado_em | `origem`: `ia` \| `envio`. Imagem JPEG 1080×1350 em base64. Guarda os 12 mais novos (e os em uso) |

Restrições importantes no banco:
- `escalacoes`: único por (data, funcao_id, vaga).
- `preferencias`: chave primária (pessoa_id, funcao_id).

## 5. Algoritmo da escala (`domain/escala/gerar.ts`)

Entrada: lista de domingos com culto, funções, pessoas ativas com preferências, indisponibilidades, combinações, escalações já existentes (inclusive as travadas) e o histórico recente.
Saída: uma escalação (titular + backup) para cada vaga de cada domingo, mais uma lista de **alertas** (vaga sem ninguém, combinação rara usada etc.).

Para cada domingo, em ordem cronológica, e para cada vaga, **da função mais difícil para a mais fácil** (a que tem menos candidatos primeiro, para não "gastar" pessoas raras):

1. **Elegíveis:** preferência `gosta` ou `pode` na função.
2. **Disponíveis:** fora das indisponibilidades daquela data.
3. **Primeira passada, uma função por pessoa:** tira quem já está escalado no domingo.
4. **Ordenação dos candidatos:**
   1. `gosta` antes de `pode`;
   2. menor **carga na função** nas últimas 8 semanas;
   3. menor **carga total** nas últimas 8 semanas;
   4. quem fez a função **há mais tempo**;
   5. sorteio (com semente, para ser reproduzível nos testes).
5. **Se não sobrou ninguém, segunda passada, combinações:** aceita quem já está escalado no dia, se o par de funções estiver em `combinacoes`. Tenta `comum`, depois `permitida`, depois `rara`. No máximo 2 funções por pessoa.
6. **Titular** = 1º colocado. **Backup** = melhor colocado entre os que **não** estão escalados no dia. Se não houver, o 2º colocado mesmo com combinação.
7. A carga do titular é atualizada **na hora**, para que o próximo domingo já veja a carga nova.

Vagas `travadas` (edição manual) entram como fixas e contam para a carga.

Gerar de novo um mês **só refaz vagas não travadas e futuras**. O passado nunca muda.

## 6. Substituição (`domain/escala/substituir.ts`)

1. Coordenador marca a falta (painel ou `falta Nome`).
2. O backup previsto assume (`origem = substituicao`). Se o backup também estiver indisponível, é escolhido o próximo pela regra da seção 5.
3. É gravada uma linha em `substituicoes`.
4. Um **novo backup** é calculado para a vaga.
5. O sistema devolve o **texto do aviso** para o substituto: "você era o backup previsto e agora está escalado". O texto **não tem campo de motivo**, por construção.
6. Fase 2: o convite da agenda passa de uma pessoa para a outra.

## 7. Rotas e acesso

| Rota | Quem usa | Proteção |
|---|---|---|
| Páginas `(painel)` | Coordenadores | Sessão por cookie (`httpOnly`, assinado) + permissão |
| Login (`/login`) | Coordenadores | Usuário e senha. Mesma resposta para usuário inexistente e senha errada; 5 erros bloqueiam por 15 min |
| `GET /api/agenda/[arquivo]` | Quem recebeu o link | Link assinado (HMAC): não dá para trocar o número e ver a agenda de outra pessoa |
| `GET/POST /api/whatsapp` | Meta | Verificação do webhook + assinatura `X-Hub-Signature-256` + número na lista de coordenadores |
| `GET /api/banner/...` | Navegador e WhatsApp | Público: os banners só mostram data, horário e título, sem nomes |

As ações do painel (gerar, editar, falta) são **Server Actions**, que checam a permissão antes de chamar o domínio.

## 8. Agenda e lembretes (sem envio automático)

O site **não manda nada sozinho** e não se conecta a nenhuma conta Google. O coordenador encaminha; a pessoa salva na agenda dela.

| O quê | Como chega | Onde está no painel |
|---|---|---|
| Datas de cada pessoa no mês | Mensagem individual com as datas + link do **arquivo `.ics`** (abre e adiciona tudo, com lembretes) | Avisos › Datas de cada pessoa |
| Aviso de quem assume uma vaga | Mensagem com o **link do Google Agenda** já preenchido: a pessoa toca e salva (como um RSVP) | Escala › Trocar |
| Escala do domingo | Texto + banner para a Comunidade | Avisos / Escala |
| Lembrete da Mensagem (60 e 30 dias) | Alarmes dentro do arquivo `.ics` | automático na agenda da pessoa |
| Lembrete da escala (1 dia e 2 horas) | Alarmes dentro do arquivo `.ics` e do evento | automático na agenda da pessoa |
| Eventos (30, 14, 7 e 1 dia) | Lista "Próximos avisos" para o coordenador encaminhar | Avisos |

- `domain/agenda/ics.ts` gera o arquivo e o link (função pura, testada). O horário vai em UTC (Brasília é UTC-3 o ano todo).
- Cada evento tem um identificador fixo por vaga: abrir o arquivo de novo **atualiza** em vez de duplicar.
- O arquivo é gerado na hora em que o link é aberto, então sempre reflete a escala atual.

## 9. Bot do WhatsApp (Fase 4)

```mermaid
sequenceDiagram
    participant Coord as Coordenador
    participant Meta as WhatsApp Cloud API
    participant Bot as /api/whatsapp
    participant Dom as domínio + banco
    Coord->>Meta: "escala"
    Meta->>Bot: webhook (mensagem)
    Bot->>Bot: confere assinatura e número autorizado
    Bot->>Dom: comandos.ts → mensagem/escala.ts
    Dom-->>Bot: texto + URL do banner
    Bot->>Meta: resposta (dentro da janela de 24h: grátis)
    Meta-->>Coord: texto + imagem
    Coord->>Coord: encaminha para a Comunidade
```

- Número não autorizado: **nenhuma resposta**.
- O bot **nunca inicia conversa** (sem modelos pagos).
- Responde em até 200 ms para a Meta e processa em seguida (`after()` do Next.js), para a Meta não reenviar a mensagem.

## 10. Segurança e privacidade

- O repositório é **público**. Telefones, e-mails, tokens e a lista real de pessoas **nunca** entram no git.
- `scripts/seed-pessoas.ts` lê um arquivo `pessoas.local.json` que está no `.gitignore`. Também dá para cadastrar tudo pelo painel.
- Os segredos ficam só nas variáveis de ambiente da Vercel (e num `.env.local` fora do git para desenvolvimento).
- Senhas guardadas só como hash scrypt com sal. O primeiro administrador vem de `ADMIN_USUARIO`/`ADMIN_SENHA`, que só valem enquanto não existir nenhum administrador.
- **Esqueci a senha** (`/login/recuperar`, só contas de administrador): usuário + código de recuperação (`CODIGO_RECUPERACAO`, ou `ADMIN_SENHA` se não houver) + nova senha. Comparação em tempo constante; 5 erros em 15 minutos bloqueiam a recuperação para todos (tabela `config`). Deu certo: troca a senha, tira o bloqueio do login e já entra. Coordenadores comuns pedem uma senha nova ao administrador.
- Os links do arquivo da agenda são assinados com o `SESSION_SECRET` e não mostram dados além das datas e funções da pessoa.
- Avisos de substituição **não têm campo de motivo** no código, não só no texto.

### Variáveis de ambiente

| Variável | Fase |
|---|---|
| `DATABASE_URL` | 1 (criada pela integração Neon) |
| `SESSION_SECRET` | 1 |
| `APP_URL` | opcional (na Vercel usa o domínio de produção) |
| `ADMIN_USUARIO`, `ADMIN_SENHA` | primeiro acesso (cria o primeiro administrador); `ADMIN_SENHA` também é o código de recuperação se não houver `CODIGO_RECUPERACAO` |
| `CODIGO_RECUPERACAO` | opcional: código do "Esqueci a senha" (8+ caracteres) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | 4 |

## 11. Telas (Figma: celular e computador, claro e escuro)

| Rota | Tela do Figma | O que faz |
|---|---|---|
| `/login` | 01 Login | Usuário e senha |
| `/escala` | 02 Escala / Desktop · Escala | Domingos do mês, funções com backup, Trocar, prévia do WhatsApp, Copiar, Gerar meses |
| `/escala/trocar/[id]` | 03 Trocar pessoa | Gaveta no celular: backup previsto, outras opções, confirmação e aviso |
| `/pessoas` | 04 Pessoas / Desktop · Pessoas | Lista no celular; matriz de preferências no computador |
| `/pessoas/[id]`, `/pessoas/nova` | 05 Cadastro de pessoa | Preferências, datas indisponíveis, contato |
| `/agenda` | 06 Agenda / Desktop · Agenda | Calendário, eventos (criar, editar, apagar), domingos sem culto |
| `/avisos` | 07 Avisos / Desktop · Avisos | Banner, texto, próximos lembretes e as datas de cada pessoa (mensagem + arquivo da agenda) |
| `/configuracoes` | (sem desenho) | Trocar a própria senha; coordenadores com usuário, senha e permissão |
| `/api/banner/escala/[data]`, `/api/banner/evento/[id]` | — | Banner em PNG 1080×1350 (público: não tem nomes) |
| `/api/banner/fundo/[id]` | — | Imagem de fundo guardada (público: não tem nomes; cache longo) |
| `/api/health` | — | App e banco no ar |

Componentes visuais em `src/components/`. Cores e fontes em `src/app/globals.css` (tokens do Figma, modo escuro pela classe `dark`).

## 11.1 Desenvolvimento e publicação

- **Local:** Postgres do computador (`DATABASE_URL` em `localhost`). O `src/db/client.ts` usa o driver `pg` nesse caso e o driver HTTP do Neon nos outros.
  `npm run db:migrate` (limpa o rascunho antigo se existir, aplica as migrações e grava funções e combinações) e `npm run dev`.
- **Publicação:** o GitHub Actions (`.github/workflows/ci.yml`) roda tipos, testes e build; na `main`, aplica `db:migrate` no Neon de produção e publica na Vercel. O deploy automático da Vercel pelo Git fica desligado (`vercel.json`).

## 12. Entregas por fase

| Fase | Entrega | Pronto quando |
|---|---|---|
| **1** | Projeto Next.js, banco e migrações, login, cadastros, calendário, geração e edição da escala, falta com backup, **Copiar** | Gerar 3 meses de escala, editar, marcar falta e copiar o texto exato da seção 6 do REGRAS.md |
| **2** | Agenda por link e arquivo `.ics`, mensagens individuais, login com usuário e senha | Uma pessoa recebe a mensagem, abre o arquivo e as datas entram na agenda com os lembretes |
| **3** | Eventos e banners | Baixar o banner de um evento e da escala |
| **4** | Bot oficial do WhatsApp | Coordenador manda `escala` e recebe o texto + banner |

## 13. Decisões a confirmar

1. ~~Login~~ **Decidido (18/12/2026):** usuário e senha simples. ~~Google Agenda pela API~~ **Decidido:** agenda por link ou arquivo enviado na mensagem, sem conta Google nem e-mail automático.
2. **Janela de carga:** 8 semanas é razoável para equilibrar sem "punir" quem fez muito há muito tempo. Pode ser ajustada em `config`.
3. **Resumo mensal no dia 25** do mês anterior, para dar tempo de avisar trocas.
4. **Permissões dos coordenadores** (`admin` / `escala` / `consulta`): pendente no REGRAS.md.

## Componentes de formulário

- `src/components/campos.tsx`: `Selecao`, `CampoData`, `CampoPeriodo`, `CampoHora`. Comportamento e acessibilidade com **Base UI** (`@base-ui/react`, do time do MUI, sem estilo próprio); calendário com **react-day-picker** (locale pt-BR). Visual só com Tailwind e os tokens de `globals.css`. Use estes em vez de `<select>` e `<input type="date|time">`.

