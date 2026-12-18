# Backlog do EasyChurch

Toda melhoria entra aqui primeiro. O que já foi entregue fica registrado em [`docs/o-que-mudou/`](docs/o-que-mudou/).
Regras em [`docs/REGRAS.md`](docs/REGRAS.md) · arquitetura em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) · histórico das decisões em [`docs/CONTEXTO.md`](docs/CONTEXTO.md).

Legenda: ✅ feito · 🔨 em andamento · ⏳ a fazer · 🙋 depende de você (dono do projeto)

---

## Fase 0: planejamento e infraestrutura

- ✅ Regras v1 (`docs/REGRAS.md`) com as respostas confirmadas (Ceia todo domingo, Oferta, combinações)
- ✅ Arquitetura (`docs/ARQUITETURA.md`)
- ✅ Telas no Figma (celular e computador, claro e escuro)
- ✅ Vercel e Neon conectados; CI: testes → build → migração → deploy
- ✅ Rota `/api/health` (app no ar e banco respondendo)
- 🙋 Criar as variáveis na Vercel: `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAIL`, `CRON_SECRET` (passo a passo em [`docs/CONFIGURAR-GOOGLE.md`](docs/CONFIGURAR-GOOGLE.md))
- ✅ Publicação: a migração apaga as tabelas do rascunho antigo no Neon (só se não houver pessoas cadastradas)

## Fase 1: painel e escala

- ✅ Regras da escala: geração com carga equilibrada, preferências, combinações, backup e sorteio
- ✅ Falta e substituição (backup previsto ou outra pessoa escolhida), aviso sem o motivo
- ✅ Edição manual com avisos de regra e vaga travada
- ✅ Banco (Drizzle + Neon), migrações e seed de funções e combinações
- ✅ Login por link mágico (sessão em cookie assinado) e permissões admin / escala / consulta
- ✅ Telas: Login, Escala, Trocar pessoa, Pessoas, Cadastro de pessoa, Agenda, Avisos, Configurações
- ✅ Conferência visual com o Figma (celular, computador, claro e escuro)
- ✅ Postgres local para desenvolvimento
- ✅ Login em produção: "Entrar com Google" (principal) e link por e-mail (sai pelo Gmail da igreja)
- ✅ Primeiro administrador automático: o `ADMIN_EMAIL` vira admin no primeiro "Entrar com Google"
- 🙋 Cadastrar as pessoas reais e as preferências
- 🙋 Responder: a Oferta pode ser combinada com outra função? (hoje: não)
- 🙋 Definir os coordenadores e a permissão de cada um
- ✅ "Trocar pessoa" no celular como gaveta que sobe de baixo (como no Figma)
- ✅ `docs/ARQUITETURA.md` com as telas, o desenvolvimento local e a publicação

## Fase 2: Google Agenda e e-mail

- 🙋 Criar o projeto no Google Cloud e a credencial OAuth ([`docs/CONFIGURAR-GOOGLE.md`](docs/CONFIGURAR-GOOGLE.md))
- 🙋 Conectar a conta Google da igreja em Configurações e mandar o e-mail de teste
- ✅ Conectar e desconectar a conta Google da igreja (token criptografado no banco)
- ✅ Convites no Google Agenda para cada escalado; na troca, o convite de quem saiu é cancelado e o de quem entrou é enviado
- ✅ E-mails pelo Gmail: resumo do mês (a partir do dia 25), Mensagem (60 e 30 dias), eventos (30, 14, 7 e 1 dia), vagas vazias para coordenadores, aviso para quem assume uma vaga (sem o motivo)
- ✅ Rotina diária (Vercel Cron, 08:00 de Brasília), sem envios repetidos, com botão "Rodar rotina agora"
- ✅ Se o e-mail de uma pessoa muda, os convites dela são refeitos no e-mail novo

## Fase 3: banners

- ✅ Banner como imagem para baixar (escala de domingo e eventos), botões "Baixar banner" e "Ver banner"
- ✅ Banner da escala público: mostra só data e horário, sem nomes (dispensa link assinado)

## Fase 4: bot do WhatsApp

- ✅ Interpretação dos comandos (`escala`, `mês`, `avisos`, `falta Nome`, `gerar`)
- 🙋 Escolher o número do bot (fixo ou chip) e criar o app na Meta
- ⏳ Webhook `/api/whatsapp` com verificação de assinatura e números autorizados
- ⏳ Respostas com texto + banner
