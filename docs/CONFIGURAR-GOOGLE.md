# Configurar o Google (login, agenda e e-mails)

Uma vez só, uns 15 minutos. Tudo grátis. Faça logado na **conta Google da igreja** (a que vai enviar os convites e os e-mails).

## 1. Criar o projeto e a tela de consentimento

1. Abra o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto chamado **EasyChurch**.
2. Em **APIs e serviços › Biblioteca**, ative a **Google Calendar API** e a **Gmail API**.
3. Em **APIs e serviços › Tela de permissão OAuth** (ou "Google Auth Platform"):
   - Tipo de usuário: **Externo**.
   - Nome do app: `EasyChurch`. E-mail de suporte: o da igreja.
   - Escopos: não precisa adicionar nada aqui (o app pede na hora).
4. Em **Público-alvo**, clique em **Publicar app** (status "Em produção").
   > Importante: em "Teste", o Google desliga o acesso da igreja a cada 7 dias. Em produção sem verificação, aparece um aviso "o Google não verificou este app" só para quem conectar a conta da igreja: clique em **Avançado › Acessar EasyChurch**. Para o login dos coordenadores (só nome e e-mail) não aparece aviso.

## 2. Criar a credencial

1. Em **APIs e serviços › Credenciais › Criar credenciais › ID do cliente OAuth**.
2. Tipo: **Aplicativo da Web**. Nome: `EasyChurch`.
3. **URIs de redirecionamento autorizados** (troque pelo domínio de produção que aparece no painel da Vercel, em *Domains*):
   - `https://SEU-DOMINIO.vercel.app/api/auth/google/callback`
   - `http://localhost:3000/api/auth/google/callback` (só se for testar no computador)
4. Copie o **ID do cliente** e a **Chave secreta do cliente**.

## 3. Variáveis na Vercel

Em **Vercel › projeto easychurch › Settings › Environment Variables** (marque *Production* e *Preview*):

| Variável | Valor |
|---|---|
| `SESSION_SECRET` | gere com `openssl rand -base64 48` |
| `GOOGLE_CLIENT_ID` | o ID do cliente |
| `GOOGLE_CLIENT_SECRET` | a chave secreta |
| `ADMIN_EMAIL` | o **seu** e-mail Google (vira o primeiro administrador) |
| `CRON_SECRET` | gere com `openssl rand -hex 32` |

Depois, publique de novo (qualquer commit na `main`, ou *Redeploy* na Vercel) para as variáveis valerem.

## 4. Primeiro acesso

1. Abra o site e clique em **Entrar com Google** com o e-mail do `ADMIN_EMAIL`. Você entra como administrador.
2. Vá em **Configurações › Conectar conta Google da igreja**, escolha a conta da igreja e marque **as duas permissões** (Agenda e Gmail).
3. Clique em **Enviar e-mail de teste**. Chegou? Pronto.
4. Em **Configurações › Coordenadores**, cadastre os outros coordenadores com o e-mail Google de cada um.

## O que acontece depois

- **Todo dia às 8h** (Vercel Cron) a rotina:
  - envia os convites do Google Agenda para cada escalado e cancela os de quem saiu;
  - manda os e-mails: resumo do mês (a partir do dia 25), lembrete de quem traz a Mensagem (60 e 30 dias antes), eventos (30, 14, 7 e 1 dia antes) e vagas vazias para os coordenadores.
- Ao **gerar** ou **trocar** alguém na escala, a agenda é atualizada na hora e quem entra recebe um e-mail (sem o motivo da falta).
- Nada é enviado duas vezes. O resultado da última rotina aparece em Configurações.
- Limite do Gmail gratuito: 500 e-mails por dia; a rotina manda no máximo 80 por dia.
