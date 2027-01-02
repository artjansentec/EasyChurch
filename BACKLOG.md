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

## Fase 4: bot do WhatsApp

Acompanhamento: [#16](https://github.com/artjansentec/EasyChurch/issues/16)

- ✅ Interpretação dos comandos (`escala`, `mês`, `avisos`, `falta Nome`, `gerar`)
- 🙋 Escolher o número do bot (fixo ou chip), criar o app na Meta e as 4 variáveis na Vercel: passo a passo em [`docs/WHATSAPP.md`](docs/WHATSAPP.md)
- 🙋 Cadastrar o WhatsApp de cada coordenador em Configurações
- ✅ Webhook `/api/whatsapp` com verificação de assinatura e números autorizados (com ou sem o nono dígito)
- ✅ Respostas com texto + banner (`escala`, `mês`, `avisos`, `falta Nome`, `gerar`)

---

## Próximas melhorias (issues no GitHub)

Ideias levantadas em 21/12/2026. Cada uma tem contexto e "pronto quando" na issue.

**Segurança e dados**
- ✅ [#1](https://github.com/artjansentec/EasyChurch/issues/1) Esqueci a senha: só para administradores
- ✅ [#2](https://github.com/artjansentec/EasyChurch/issues/2) Registro de atividades (quem fez o quê)
- ✅ [#3](https://github.com/artjansentec/EasyChurch/issues/3) Exportar os dados (cópia de segurança)

**Escala**
- ✅ [#4](https://github.com/artjansentec/EasyChurch/issues/4) Relatório de equilíbrio: quantas vezes cada pessoa serviu
- ✅ [#5](https://github.com/artjansentec/EasyChurch/issues/5) Imprimir ou salvar a escala do mês em PDF
- ✅ [#6](https://github.com/artjansentec/EasyChurch/issues/6) Ao marcar data indisponível, avisar se a pessoa já está escalada

**Agenda**
- ✅ [#7](https://github.com/artjansentec/EasyChurch/issues/7) Eventos de vários dias (acampamento, viagem)
- ✅ [#8](https://github.com/artjansentec/EasyChurch/issues/8) Eventos que se repetem (ex.: liga de jovens todo sábado)
- ✅ Configuração "Quem faz a Ceia também faz a Oferta" (padrão ligado; desligada, podem ser pessoas diferentes)
- ✅ Calendário mostra quem não pode em cada domingo (e o escalado que não pode em vermelho)

**Avisos e banners**
- ✅ [#9](https://github.com/artjansentec/EasyChurch/issues/9) Avisos do dia: abrir o aviso certo e marcar como enviado
- ✅ [#11](https://github.com/artjansentec/EasyChurch/issues/11) Banner também em formato de status (vertical) e quadrado
- ✅ [#17](https://github.com/artjansentec/EasyChurch/issues/17) Aniversariantes do mês nos Avisos

**Qualidade e app**
- ✅ [#12](https://github.com/artjansentec/EasyChurch/issues/12) Páginas de erro e de página não encontrada
- ✅ [#13](https://github.com/artjansentec/EasyChurch/issues/13) Instalar no celular como aplicativo (PWA)
- ✅ [#14](https://github.com/artjansentec/EasyChurch/issues/14) Aviso automático se o site cair
