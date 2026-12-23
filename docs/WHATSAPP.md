# Ligar o bot do WhatsApp

O código já está pronto. Falta a parte da Meta, que só o dono do projeto pode fazer. Leva uns 30 minutos.

> **Nada destes passos vai para o GitHub.** O número, os tokens e os segredos ficam só na Meta e nas variáveis de ambiente da Vercel.
> **Se a Meta pedir forma de pagamento em algum passo, pare e avise antes de colocar qualquer coisa.** O bot só responde (nunca começa conversa), e isso fica dentro das conversas grátis.

## 1. O número do bot

- Use um **chip pré-pago novo** ou um **telefone fixo**, que **não** esteja no WhatsApp nem no WhatsApp Business.
- Não instale o WhatsApp nesse número: depois de ir para a API, ele não funciona mais no aplicativo.
- No chip, lembre de fazer recarga de vez em quando, para a linha não ser cancelada. No fixo, a verificação é por ligação, sem ramal nem URA.

## 2. Conta e app na Meta

1. Entre em **developers.facebook.com** com uma conta do Facebook e aceite os termos de desenvolvedor.
2. **Meus apps → Criar app**. Escolha o caso de uso **"Conectar-se com clientes pelo WhatsApp"** (ou o tipo **Empresa/Business**).
3. Quando pedir um **portfólio empresarial**, crie um com o nome da igreja.
4. No app, abra **WhatsApp → Configuração da API** (API Setup).

## 3. Colocar o número

1. Em **Configuração da API**, clique em **Adicionar número de telefone**.
2. Preencha o nome de exibição (ex.: "Igreja de Cristo – Avisos") e a categoria (Organização religiosa / sem fins lucrativos).
3. Confirme o número pelo código que chega por **SMS** ou **ligação**.
4. Anote o **ID do número de telefone** (Phone number ID). Ele é o `WHATSAPP_PHONE_ID`.

> Para testar antes, dá para usar o **número de teste** que a Meta oferece nessa mesma tela. Nele, você precisa adicionar o seu celular como destinatário.

## 4. Token permanente

O token temporário da tela de configuração vence em 24 horas. Para ter um token que não vence:

1. Abra **business.facebook.com → Configurações → Usuários → Usuários do sistema**.
2. Clique em **Adicionar**, dê um nome (ex.: "bot-easychurch") e escolha a função **Administrador**.
3. Em **Atribuir ativos**, escolha o app e marque **Controle total**.
4. Clique em **Gerar token** e escolha o app.
   - Validade: **Nunca**.
   - Permissões: **whatsapp_business_messaging** e **whatsapp_business_management**.
5. Copie o token. Ele é o `WHATSAPP_TOKEN` e só aparece uma vez.

## 5. App Secret e token de verificação

- No app, em **Configurações do app → Básico**, clique em **Mostrar** no **Chave secreta do app** (App Secret). Ela é o `WHATSAPP_APP_SECRET`.
- Invente um texto longo qualquer (ex.: gere com `openssl rand -hex 24`). Ele é o `WHATSAPP_VERIFY_TOKEN`.

## 6. Variáveis na Vercel

1. Na Vercel, abra o projeto → **Settings → Environment Variables**.
2. Crie as 4 variáveis (marque **Production**):
   - `WHATSAPP_TOKEN`
   - `WHATSAPP_PHONE_ID`
   - `WHATSAPP_APP_SECRET`
   - `WHATSAPP_VERIFY_TOKEN`
3. **Deployments → ⋯ → Redeploy**.
4. Abra o painel em **Configurações**. O cartão **Bot do WhatsApp** deve mostrar **Ligado** e o endereço do webhook.

## 7. Webhook na Meta

1. No app, abra **WhatsApp → Configuração** (Configuration) → **Webhook → Editar**.
2. Preencha:
   - **URL de callback**: o endereço que aparece no cartão do painel (termina em `/api/whatsapp`);
   - **Token de verificação**: o mesmo `WHATSAPP_VERIFY_TOKEN`.
3. Clique em **Verificar e salvar**. Se der erro, confira se fez o Redeploy depois de criar as variáveis.
4. Em **Campos do webhook**, **assine** o campo **messages**.

## 8. Quem pode usar

1. No painel, abra **Configurações → Adicionar ou alterar coordenador**.
2. Em **WhatsApp para usar o bot**, coloque o celular de cada coordenador com DDI e DDD, só números (ex.: 55 + DDD + número).
3. Quem não estiver cadastrado é ignorado pelo bot.

## 9. Testar

Do celular de um coordenador, mande para o número do bot:

| Mensagem | Resposta |
|---|---|
| `oi` | Lista de comandos |
| `escala` | Banner + texto do próximo domingo |
| `mês` | Escala do mês |
| `avisos` | Eventos dos próximos 7 dias + banners |
| `falta Nome` ou `falta Nome 10/01` | Troca pelo backup e devolve o aviso para encaminhar (sem o motivo) |
| `gerar` | Gera a escala até o fim do terceiro mês |

Para mandar na Comunidade, **encaminhe** a resposta do bot (segure a mensagem → encaminhar).

## Se não responder

- Em **Configurações → Ver atividades → Acesso**, aparece "Mensagem de número não cadastrado (final 1234)" quando o número não bate com o cadastro.
  - Confira o DDI 55 e o DDD.
  - O bot já aceita o celular com ou sem o 9 da frente.
- Na Vercel, abra **Logs** e procure por "Bot:".
