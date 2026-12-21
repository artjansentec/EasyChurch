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
- 🙋 Criar 3 variáveis na Vercel (Production e Preview): `SESSION_SECRET` (gere com `openssl rand -base64 48`), `ADMIN_USUARIO` e `ADMIN_SENHA` (o seu primeiro acesso)
- ✅ Publicação: a migração apaga as tabelas do rascunho antigo no Neon (só se não houver pessoas cadastradas)

## Fase 1: painel e escala

- ✅ Regras da escala: geração com carga equilibrada, preferências, combinações, backup e sorteio
- ✅ Falta e substituição (backup previsto ou outra pessoa escolhida), aviso sem o motivo
- ✅ Edição manual com avisos de regra e vaga travada
- ✅ Banco (Drizzle + Neon), migrações e seed de funções e combinações
- ✅ Permissões admin / escala / consulta (sessão em cookie assinado)
- ✅ Telas: Login, Escala, Trocar pessoa, Pessoas, Cadastro de pessoa, Agenda, Avisos, Configurações
- ✅ Conferência visual com o Figma (celular, computador, claro e escuro)
- ✅ Postgres local para desenvolvimento
- ✅ Login com usuário e senha (hash scrypt; 5 erros bloqueiam por 15 minutos)
- ✅ Primeiro administrador pelas variáveis `ADMIN_USUARIO`/`ADMIN_SENHA` (só enquanto não houver administrador)
- ✅ Administrador cria coordenadores com usuário e senha; cada um troca a própria senha em Configurações
- 🙋 Cadastrar as pessoas reais e as preferências
- ✅ Ceia e Oferta sempre com a mesma pessoa (geração, falta, troca, edição e preferência numa linha só)
- ✅ Cadastro de pessoa já com as preferências; ao salvar volta para a lista e o formulário novo vem vazio
- ✅ Botão "Refazer este domingo" (mantém ou refaz as trocas feitas à mão)
- ✅ Visitante em qualquer função (só o nome, sem cadastro)
- 🙋 Definir os coordenadores e a permissão de cada um
- ✅ "Trocar pessoa" no celular como gaveta que sobe de baixo (como no Figma)
- ✅ `docs/ARQUITETURA.md` com as telas, o desenvolvimento local e a publicação

## Fase 2: agenda por link ou arquivo

Decisão (18/12/2026): sem conta Google conectada e sem e-mail automático. O coordenador encaminha; a pessoa salva na agenda dela.

- ✅ Arquivo da agenda (`.ics`) por link assinado, com lembretes 1 dia e 2 horas antes (Mensagem: também 60 e 30 dias)
- ✅ Avisos › Datas de cada pessoa: mensagem individual do mês com as datas e o link do arquivo (Copiar / Arquivo)
- ✅ Aviso de troca com o link do Google Agenda já preenchido (a pessoa toca e salva)
- ✅ Abrir o arquivo de novo atualiza as datas em vez de duplicar
- ✅ Agenda mostra quem está em cada domingo (calendário no computador; lista do mês com ‹ › no celular)

## Fase 3: banners

- ✅ Banner como imagem para baixar (escala de domingo e eventos), botões "Baixar banner" e "Ver banner"
- ✅ Banner da escala público: mostra só data e horário, sem nomes (dispensa link assinado)
- ✅ Fundo do banner por IA grátis (Pollinations) ou imagem enviada; guardado no banco; um fundo para a escala e outro para os eventos
- ✅ Fundo da IA só entra no banner depois de aprovado; filtro de conteúdo, pedido só de paisagem e descrições com pessoas recusadas
- ✅ Brief fixo da igreja em todo pedido (culto ou evento), descrição de até 400 letras
- ⏳ Talvez: traduzir a descrição para inglês antes de mandar (a IA entende melhor), sem custo

## Fase 4: bot do WhatsApp

- ✅ Interpretação dos comandos (`escala`, `mês`, `avisos`, `falta Nome`, `gerar`)
- 🙋 Escolher o número do bot (fixo ou chip) e criar o app na Meta
- ⏳ Webhook `/api/whatsapp` com verificação de assinatura e números autorizados
- ⏳ Respostas com texto + banner
