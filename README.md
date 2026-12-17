# EasyChurch ⛪

Ferramenta gratuita para organizar a vida da igreja: **escalas de domingo, eventos, lembretes e avisos no WhatsApp**.

> Status: 📝 fase de planejamento. Regras em [`docs/REGRAS.md`](docs/REGRAS.md), arquitetura em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) e histórico das decisões em [`docs/CONTEXTO.md`](docs/CONTEXTO.md).

## O que ela faz

- 📋 **Escala de domingo** gerada automaticamente, distribuindo a carga de forma justa e respeitando as preferências de cada pessoa.
- 🔄 **Substituições**: quando alguém avisa que não pode, o backup previsto assume e é avisado.
- 📅 **Google Agenda**: cada pessoa recebe as datas em que está escalada direto na agenda dela.
- ⏰ **Lembretes**: quem traz a mensagem é avisado com 1–2 meses de antecedência; eventos são lembrados mês a mês e com mais frequência quando se aproximam.
- 🖼️ **Banners** automáticos para os avisos e eventos.
- 💬 **Bot oficial do WhatsApp**: coordenadores pedem a escala ou os avisos e recebem o texto pronto para encaminhar à Comunidade.

## Princípios

1. **Custo zero.** Só serviços gratuitos.
2. **Simples de usar.** Cadastrar uma pessoa ou trocar alguém na escala deve levar segundos.
3. **Sem risco para o WhatsApp.** Apenas a API oficial da Meta. Nada de bots não oficiais.

## Tecnologias (planejadas)

| Parte | Ferramenta | Plano |
|---|---|---|
| Site / painel | Next.js na Vercel | Hobby (grátis) |
| Banco de dados | Neon (Postgres) | Grátis |
| Bot | WhatsApp Cloud API (oficial) | Grátis enquanto o bot só **responde** |
| Agenda e e-mail | Conta Google da igreja | Grátis |
| Banners | Vercel OG (imagem gerada pelo site) | Grátis |

## Fases

- [ ] **Fase 1:** site, banco, cadastro de pessoas e geração da escala com botão "Copiar".
- [ ] **Fase 2:** Google Agenda, convites e lembretes por e-mail.
- [ ] **Fase 3:** banners automáticos.
- [ ] **Fase 4:** bot oficial do WhatsApp.

## Licença

MIT
