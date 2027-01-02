# EasyChurch: contexto completo para continuar o projeto

> Resumo da conversa de planejamento (17/12/2026), para continuar no Claude Code.
> Complementa o `README.md` e o `docs/REGRAS.md`. Aqui está **tudo o que NÃO está neles**.

---

## 1. Objetivo

Automatizar a organização da **Igreja de Cristo** com **custo zero** (o único custo aceito é o uso do Claude, e mesmo esse deve ser mínimo):

- Gerar a **escala de domingo** de forma aleatória, mas com **carga equilibrada** e **respeitando as preferências** de cada pessoa.
- **Remanejar** a escala quando alguém avisa que vai faltar: o **backup previsto** assume e é avisado, **sem saber o motivo** da falta.
- Enviar **eventos e avisos** no grupo de avisos da **Comunidade do WhatsApp**, com **banners** chamativos (a inspiração são os cards do "Cloud Lab BH #05" do GDG BH, que o usuário mostrou: faixa de título forte, data em destaque, foto/ilustração e texto curto).
- Mandar a cada pessoa, **mês a mês**, as datas em que ela está escalada, com opção de pôr no **Google Agenda**.
- Avisar **quem traz a Mensagem com 1–2 meses de antecedência**.
- Lembrar os **eventos da igreja** como rotina: no resumo mensal e com mais frequência conforme o evento se aproxima.
- O **cadastro de pessoas e preferências** tem que ser **muito simples**.

## 2. Preferências do usuário (como trabalhar)

- **Custo zero.** Nada pago.
- **Gastar o mínimo de tokens.** O Claude **não** entra na rotina: tudo roda sozinho (cron, bot). O Claude só ajuda a construir. É melhor escrever o código de uma fase inteira de uma vez do que em muitas idas e vindas.
- Conversa em **português**.
- O usuário quer automatizar **"até um certo ponto"**: aceita dar um comando e encaminhar a mensagem manualmente.

## 3. Formato original da escala (como a igreja já faz hoje)

```
Boa tarde a todos.
Segue a escala para domingo, dia 13/12/26.
Estejam prontos para prestar um louvor digno ao nosso Glorioso Deus.
Esc. Dom.: Luis
Abertura: Bruno
Cânticos: Washington
Ceia: Clayton
Ajudantes: Tiago G,  João
Leitura: Joao
Mensagem: Jairo
Grato a todos.
```

O usuário autorizou **melhorar o estilo**. A versão nova (com emojis e negrito do WhatsApp) está em `docs/REGRAS.md`, seção 6.

## 4. Pessoas conhecidas (da escala de exemplo)

Ainda **não há cadastro de preferências**. As pessoas que aparecem no exemplo de 13/12/2026:

| Pessoa | Função no exemplo |
|---|---|
| Luis | Escola Dominical |
| Bruno | Abertura |
| Washington | Cânticos |
| Clayton | Ceia |
| Tiago G | Ajudante |
| João | Ajudante **e** Leitura (no mesmo dia) |
| Jairo | Mensagem |

- Não se sabe quantas pessoas participam no total, nem as preferências de cada uma. **Pendente.**
- Ainda não está claro se o "João" das duas funções é a mesma pessoa. Pela regra de combinações abaixo, Ajudante + Leitura **não** está na lista de combinações permitidas. **Confirmar.**

## 5. Pendências respondidas (ainda NÃO estão no REGRAS.md)

1. **A Ceia é todo domingo.**
2. **Todos os domingos do ano têm culto.** Os sem culto são raros e marcados como exceção (o padrão é "tem culto").
3. **Escola Dominical:** quem dá a aula normalmente faz **só isso**. **Muito raramente** também traz a Mensagem.
4. **Duas funções no mesmo dia:** normalmente é uma por pessoa, mas pode ter duas. Combinações citadas pelo usuário:

| Combinação | Frequência |
|---|---|
| Leitura + Ceia e Oferta | rara (mudou em 01/01/2027; antes era "muito comum") |
| Abertura ("apresentação") + Ceia | permitida |
| Abertura + Ajudante ("bandeja") | permitida |
| Abertura + Leitura | permitida |
| Abertura + Cânticos ("louvor") | permitida |
| Escola Dominical + Mensagem | rara |
| Qualquer outra | não permitida |

Regra proposta: o sistema **prefere uma função por pessoa** e só usa as combinações quando faltar gente.

> **Atualização (17/12/2026, Claude Code):** confirmado que apresentação = Abertura, louvor = Cânticos e bandeja = Ajudantes; **Oferta é função separada com 1 pessoa**; **Ajudantes + Leitura é permitido** (o João do exemplo é a mesma pessoa); **quem traz a Mensagem não pega outra função** (só a rara Escola Dominical). Tudo isso já está no `docs/REGRAS.md`. Seguem pendentes os coordenadores e se a Oferta pode ser combinada.

> **Atualização (01/01/2027):** **Ajudantes + Leitura passou a ser a combinação comum**, e **Leitura + Ceia e Oferta ficou rara**. Ceia sempre quer dizer Ceia e Oferta (mesma pessoa).

### Ainda sem confirmação (perguntado e não respondido)

- [ ] "Apresentação" = **Abertura**, "louvor" = **Cânticos**, "bandeja" = **Ajudantes**?
- [ ] **Oferta** foi citada, mas não está na escala de exemplo. É uma **função separada** (com quantas pessoas?) ou é feita pelos Ajudantes?
- [ ] Frase do usuário: *"normalmente deixamos ceia, oferta e mensagem por conta disso somente"*. A interpretação proposta: **quem traz a Mensagem não pega outra função**, e a Ceia pode ser combinada. Confirmar o que vale para Ceia e Oferta.
- [ ] **Coordenadores:** quantos serão e quais permissões terão (todos podem tudo, ou alguns só consultam?). O usuário disse: *"vamos definir os números que serão responsáveis"*.

## 6. Decisões tomadas

### Arquitetura (tudo no plano grátis)

| Parte | Escolha | Observação |
|---|---|---|
| Site / painel | **Next.js na Vercel** (Hobby) | Ideia do usuário. Painel dos coordenadores com botões **Copiar** e **Baixar banner**. |
| Banco | **Neon** (Postgres grátis) | Escolhido no lugar do **Supabase**, porque o plano grátis do Supabase pausa o projeto depois de um tempo sem uso. |
| Rotinas | **Vercel Cron** | No Hobby roda **1x por dia**, o que basta para os lembretes de 60/30 dias e os de eventos. |
| Agenda | **Google Agenda da conta Google da igreja** | Cada escalação vira um evento com a pessoa como **convidada**: o Google manda o convite e os lembretes. Usar **OAuth com a conta da igreja** (token de atualização). Uma *service account* **não** consegue convidar pessoas sem a delegação do Google Workspace. |
| E-mail | **API do Gmail** com o mesmo OAuth | Para os avisos de Mensagem (60/30 dias) e os resumos. |
| Banners | **Vercel OG** (imagem gerada por rota do site) | Modelo visual fixo, preenchido com título, data e horário. |
| Login do painel | **Link mágico por e-mail** | Só coordenadores. |
| Bot | **WhatsApp Cloud API oficial**, com o webhook numa rota da Vercel (`/api/whatsapp`) | Ver abaixo. |

### WhatsApp: decisões e motivos

- **Bots não oficiais** (whatsapp-web.js, Baileys) foram **descartados** por causa do risco de **banimento** do número.
- **Telegram** foi considerado e **descartado**: o usuário quer **só WhatsApp**.
- **O bot nunca inicia a conversa, só responde** aos comandos dos coordenadores. É isso que mantém o custo zero:
  - Desde **01/10/2026**, a Meta cobra as respostas livres e os modelos de utilidade dentro da janela de 24h, mas dá **1.000 mensagens de atendimento grátis por mês** por número. O nosso uso fica muito abaixo disso.
  - Mensagens **iniciadas pelo bot** (modelos) são **pagas**. Por isso ficam desligadas e só serão ligadas por decisão da igreja.
  - Possível exceção: **organizações sem fins lucrativos elegíveis** mantêm as mensagens de atendimento grátis além das 1.000 até **31/12/2027**. Vale verificar se a igreja (com CNPJ) se enquadra.
  - A **Groups API** existe (cobrança por mensagem; dentro da janela aberta por um membro do grupo, é grátis), mas **não foi confirmado** que ela posta no grupo de avisos de uma **Comunidade**. Por isso o fluxo é: o **coordenador encaminha** a resposta do bot para a Comunidade.
- **Os lembretes individuais não passam pelo WhatsApp:** vão pelo **Google Agenda** (convites) e pelo **e-mail**. Isso evita qualquer custo.

### Número do bot

Opções discutidas:
1. **Número pessoal de um membro**: tem risco. Ao ir para a API, o número normalmente **deixa de funcionar no app comum**. Existe o modo de **coexistência** (o número passa para o WhatsApp Business e usa app e API juntos), mas **não foi confirmado** que ele está disponível no Brasil sem um parceiro. **Não usar sem confirmar.**
2. **Chip pré-pago novo**: não pode estar cadastrado no WhatsApp. **Cuidado:** a linha pode ser **cancelada se ficar sem recarga**.
3. **Telefone fixo** (o número fica guardado fora do repositório): a verificação é por **ligação**, com alguém atendendo. Não tem o risco de cancelamento por recarga, e o número não pode estar no WhatsApp (nem no Business). A ligação precisa cair direto, sem ramal ou URA.

O usuário entendeu as três opções e **ainda não escolheu definitivamente**. A conversa terminou pendendo para o **chip pré-pago** ou o **fixo**.

### Passo a passo da Meta (Fase 4, explicado ao usuário)

1. Ativar a linha (chip ou fixo) **sem** instalar o WhatsApp nela.
2. Criar uma conta em developers.facebook.com e um portfólio empresarial com o nome da igreja.
3. Criar um app do tipo **Business** e adicionar o produto **WhatsApp**. O número de teste da Meta serve para testar.
4. Em WhatsApp > API Setup, adicionar o número (verificação por SMS ou **ligação**) e escolher o nome de exibição.
5. Criar um **System User** e gerar um **token permanente**. O token fica **só nas variáveis de ambiente da Vercel**.
6. Configurar o webhook: `https://<site>.vercel.app/api/whatsapp` + um token de verificação, e assinar o campo `messages`.
7. Cadastrar no painel os **números autorizados**.
8. Testar mandando `escala`.

Se a Meta pedir **forma de pagamento**, o usuário vai avisar antes de colocar qualquer coisa.

### Segurança e privacidade

- O repositório é **público**. **Telefones, e-mails, nomes com dados pessoais e tokens NUNCA vão para o GitHub.** Ficam no banco (Neon) e nas variáveis de ambiente da Vercel.
- O bot **ignora** mensagens de números não autorizados.
- O aviso ao substituto **nunca** revela o motivo da falta.

### Prazos de lembretes (já estão no REGRAS.md, repetidos para conferência)

- Mensagem: **60 e 30 dias** antes (o usuário disse "1 ou 2 meses antes").
- Eventos: no **resumo mensal** e depois **30, 14, 7 e 1 dia** antes.
- Todos: **resumo mensal** com as datas + convite no Google Agenda.

## 7. O que já foi feito

- Repositório **público** criado: **https://github.com/artjansentec/EasyChurch** (dono: `artjansentec`, branch `main`).
- Arquivos enviados (pelo site do GitHub, porque a integração GitHub ↔ Claude **não** estava conectada):
  - `README.md`: visão geral, princípios, tecnologias e fases.
  - `docs/REGRAS.md`: regras v1, que **ainda não incluem** as respostas da seção 5 deste documento.
- **Nenhum código** foi escrito ainda.

## 8. Próximos passos

1. Responder as **perguntas ainda sem confirmação** (seção 5).
2. **Atualizar o `docs/REGRAS.md`** com:
   - Ceia todo domingo; culto todo domingo, com exceções;
   - regra da Escola Dominical;
   - tabela de **combinações permitidas** (seção 5) e a preferência por uma função por pessoa;
   - a função **Oferta**, se for separada;
   - a regra dos coordenadores (sem números) e as permissões;
   - remover das pendências os itens já respondidos.
3. Montar a lista de **pessoas e preferências** (✅ gosta / ➖ pode / ❌ nunca por função) e saber quantas pessoas são.
4. **Fase 1:** Next.js + Neon na Vercel: cadastro de pessoas e preferências, calendário de domingos e eventos, algoritmo da escala (elegíveis → disponíveis → regra de combinações → prioridade ✅ → menor carga recente → sorteio; o 2º colocado é o backup), edição manual e botão **Copiar** com o texto no formato do WhatsApp.
5. Depois: **Fase 2** (Google Agenda + e-mail), **Fase 3** (banners), **Fase 4** (bot do WhatsApp, quando o número estiver definido).

### Sugestão de modelo de dados (Fase 1)

- `pessoas` (id, nome, telefone, email, ativo)
- `funcoes` (id, nome, qtd_por_domingo, ordem): Escola Dominical 1, Abertura 1, Cânticos 1, Ceia 1, Ajudantes 2, Leitura 1, Mensagem 1 (+ Oferta?)
- `preferencias` (pessoa_id, funcao_id, nivel: `gosta` | `pode` | `nunca`)
- `combinacoes_permitidas` (funcao_a, funcao_b, frequencia: `comum` | `permitida` | `rara`)
- `indisponibilidades` (pessoa_id, data)
- `domingos` (data, tem_culto default true, observacao)
- `escalas` (data, funcao_id, pessoa_id, backup_pessoa_id, origem: `auto` | `manual` | `substituicao`)
- `eventos` (id, titulo, data_hora, local, descricao, banner)
- `coordenadores` (pessoa_id, telefone_autorizado, permissao)
- `lembretes_enviados` (tipo, referencia, data_envio), para não repetir lembretes

## Atualização (18/12/2026)

- **Login:** usuário e senha simples (não precisa de Google).
- **Agenda:** vai por **link ou arquivo** dentro da mensagem que o coordenador encaminha, não pelo site. Sem conta Google conectada e sem e-mail automático.
