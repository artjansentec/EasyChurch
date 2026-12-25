# EasyChurch ⛪

Ferramenta gratuita para organizar a vida da igreja: **escalas de domingo, eventos, lembretes e avisos no WhatsApp**.

> Status: 🔨 Fases 1 a 3 prontas (painel, escala, agenda por link e banners); falta o bot do WhatsApp. O que falta está no [`BACKLOG.md`](BACKLOG.md); o que mudou, em [`docs/o-que-mudou/`](docs/o-que-mudou/) ([v0.1](docs/o-que-mudou/v0.1.md), [v0.2](docs/o-que-mudou/v0.2.md), [v0.3](docs/o-que-mudou/v0.3.md)). Regras em [`docs/REGRAS.md`](docs/REGRAS.md), arquitetura em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) e histórico das decisões em [`docs/CONTEXTO.md`](docs/CONTEXTO.md).

## O que ela faz

- 📋 **Escala de domingo** gerada automaticamente, distribuindo a carga de forma justa e respeitando as preferências de cada pessoa.
- 🔄 **Substituições**: quando alguém avisa que não pode, o backup previsto assume e é avisado.
- 📅 **Agenda**: cada pessoa recebe por mensagem um link que coloca as datas dela na agenda do celular (Google, Apple ou outra).
- ⏰ **Lembretes**: os lembretes vêm na própria agenda (1 dia e 2 horas antes; quem traz a Mensagem, também 60 e 30 dias antes). Os avisos de eventos ficam prontos para o coordenador encaminhar.
- 🖼️ **Banners** automáticos para os avisos e eventos.
- 💬 **Bot oficial do WhatsApp**: coordenadores pedem a escala ou os avisos e recebem o texto pronto para encaminhar à Comunidade.

## Princípios

1. **Custo zero.** Só serviços gratuitos.
2. **Simples de usar.** Cadastrar uma pessoa ou trocar alguém na escala deve levar segundos.
3. **Sem risco para o WhatsApp.** Apenas a API oficial da Meta. Nada de bots não oficiais.

## 🎨 Design

Telas no Figma: **[EasyChurch no Figma](https://www.figma.com/design/VqkQajk3YH8Tve9oIvuvxw/EasyChurch)**

- **Celular (v1):** 7 telas abaixo.
- **Computador (v1):** Escala, Pessoas (matriz de preferências), Agenda (calendário + evento com banner) e Avisos, em **tema claro** e **tema escuro**.
- **Identidade visual:** fundo branco gelo `#F7F5F0`, dourado `#B8913A` (escuro: `#D4AF5A`), texto grafite `#1E2230`, títulos em *Playfair Display* e textos em *Inter*. Banners em azul-noite `#1F2433` com dourado. O modo escuro fica num botão no menu lateral.

Telas de celular:

| # | Tela | O que faz |
|---|---|---|
| 01 | Login | Usuário e senha (só coordenadores) |
| 02 | Escala | Próximo domingo, funções, backups, Copiar texto, Gerar meses |
| 03 | Trocar pessoa | Substituição pelo backup previsto, sem expor o motivo |
| 04 | Pessoas | Lista com as funções que cada um gosta |
| 05 | Cadastro de pessoa | Gosta / Pode / Nunca por função, datas indisponíveis, contato |
| 06 | Agenda e eventos | Domingos, eventos, exceções e lembretes |
| 07 | Avisos | Banner + texto pronto para a Comunidade do WhatsApp |

> Os nomes nas telas são fictícios.

## Tecnologias (planejadas)

| Parte | Ferramenta | Plano |
|---|---|---|
| Site / painel | Next.js na Vercel | Hobby (grátis) |
| Banco de dados | Neon (Postgres) | Grátis |
| Bot | WhatsApp Cloud API (oficial) | Grátis enquanto o bot só **responde** |
| Agenda | Link e arquivo `.ics` gerados pelo site | Grátis, sem conta Google |
| Banners | Vercel OG (imagem gerada pelo site) | Grátis |

## Fases

- [x] **Fase 1:** site, banco, cadastro de pessoas e geração da escala com botão "Copiar".
- [x] **Fase 2:** agenda por link ou arquivo, com lembretes.
- [x] **Fase 3:** banners automáticos.
- [ ] **Fase 4:** bot oficial do WhatsApp.

## Licença

MIT

## Testes de fluxo (Playwright)

Abrem o site de verdade num banco **só de teste**, com as pessoas fictícias de `e2e/pessoas.json`.

```bash
createdb easychurch_e2e
export DATABASE_URL=postgresql://postgres@localhost:5432/easychurch_e2e
npm run e2e:preparar          # migração + funções + pessoas de teste
npm run build
npx playwright install chromium
npm run test:e2e              # sobe o site em :3100 e roda os testes
# ou, com o site já no ar: E2E_URL=http://localhost:3000 npm run test:e2e
```

No CI, eles rodam a cada push e pull request. O deploy só acontece se passarem.
