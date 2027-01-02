# Regras do EasyChurch

Regras escritas de forma simples. Quando algo mudar, muda aqui primeiro e depois no código.

---

## 1. Funções da escala de domingo

| Função | Quantas pessoas |
|---|---|
| Escola Dominical | 1 |
| Abertura | 1 |
| Cânticos | 1 |
| Ceia | 1 |
| Ajudantes | 2 |
| Oferta | 1 |
| Leitura | 1 |
| Mensagem | 1 |

- **Todo domingo tem culto e Ceia.** Um domingo sem culto é exceção: ele é marcado no calendário e não recebe escala.
- Nomes usados no dia a dia: **apresentação** = Abertura, **louvor** = Cânticos, **bandeja** = Ajudantes.
- Quem dá a **Escola Dominical** normalmente faz só isso.
- Quem traz a **Mensagem** não pega outra função. A única exceção, rara, é juntar com a Escola Dominical.
- **Ceia e Oferta andam juntas (padrão):** quem faz a Ceia faz a Oferta no mesmo domingo. É a configuração **"Quem faz a Ceia também faz a Oferta"**, em Configurações (só administrador), que vem ligada.
  - Na escala e nas combinações, as duas contam como **uma função só** (ex.: Leitura + Ceia e Oferta).
  - A preferência é uma só ("Ceia e Oferta"). Falta, troca, edição e trava valem para as duas ao mesmo tempo.
  - Na carga equilibrada, um domingo de Ceia e Oferta conta uma vez.
  - **Desligada:** Ceia e Oferta viram duas funções, cada uma com sua preferência, linha na escala e backup. Podem ser pessoas diferentes; a geração prefere pessoas diferentes e só junta as duas quando falta gente (combinação Ceia + Oferta, permitida). As escalas já feitas não mudam (use "Refazer este domingo" ou "Gerar próximos meses").
  - **Ligar de novo:** a preferência de Oferta volta a ser a da Ceia, e nos próximos domingos a Oferta passa para a pessoa e o backup da Ceia.

## 2. Pessoas e preferências

Cada pessoa tem, para **cada função**, uma destas marcas:

| Marca | Significa |
|---|---|
| ✅ | Gosta. Tem prioridade. |
| ➖ | Pode fazer, se precisar. |
| ❌ | Nunca escalar. |

Também é possível registrar:
- **Datas indisponíveis** (viagem, trabalho etc.).
- **Telefone** (opcional), para o coordenador mandar as mensagens individuais.

> Exemplo: alguém que só canta fica com ✅ em Cânticos e ❌ no resto.

## 3. Como a escala é montada

Para cada domingo e cada função, o sistema:

1. Separa quem **pode** fazer a função (✅ ou ➖).
2. Tira quem está **indisponível** naquela data.
3. Tira quem **já está escalado** naquele domingo, a não ser que a combinação seja permitida (veja a tabela abaixo).
   - O sistema **prefere uma função por pessoa**. Só usa uma combinação quando faltar gente, começando pelas mais comuns.
4. Dá prioridade a quem marcou ✅.
5. Entre os que sobraram, escolhe quem **fez menos vezes recentemente** (carga equilibrada).
6. Em caso de empate, sorteia.
7. O **segundo colocado vira o backup previsto** daquela função.

A escala pode ser **editada à mão** depois de gerada.

- **Refazer um domingo:** escolhe as pessoas de novo só naquele domingo. As trocas e edições feitas à mão ficam, a não ser que o coordenador marque para refazer também.
- **Trocar só o backup:** o coordenador escolhe outra pessoa que possa fazer a função no dia. O titular continua, ninguém fica marcado como indisponível e a vaga trava (na Ceia e Oferta, nas duas).
- **Fora da regra (Outras pessoas):** na troca do escalado ou do backup, o coordenador também pode escolher quem a regra não sugere: quem está como "Nunca" na função ou quem já tem outra função no dia sem combinação permitida. Cada pessoa aparece com o aviso do motivo, e a escolha é do coordenador. Quem está indisponível no dia e os visitantes não aparecem. O backup previsto aparece sempre no topo, mesmo fora da regra, com o aviso.
- **Visitante:** em qualquer função, dá para escalar alguém de fora só com o nome (na Ceia e Oferta, entra nas duas). O visitante não entra na geração automática nem na lista de Pessoas; se vier de novo, o mesmo nome é reaproveitado.

### Combinações permitidas no mesmo domingo

| Combinação | Frequência |
|---|---|
| Ajudantes + Leitura | comum |
| Abertura + Ceia e Oferta | permitida |
| Abertura + Ajudantes | permitida |
| Abertura + Leitura | permitida |
| Abertura + Cânticos | permitida |
| Leitura + Ceia e Oferta | rara |
| Ceia + Oferta (só com elas separadas) | permitida |
| Escola Dominical + Mensagem | rara |

Qualquer outra combinação **não é permitida**.

## 4. Faltas e substituições

1. A pessoa avisa que não pode.
2. O coordenador confirma a troca (no site ou pelo bot com `falta Nome`).
3. O **backup previsto** assume a função.
4. O substituto recebe um aviso dizendo que **era o backup previsto** e agora está escalado.
   - O aviso **nunca diz o motivo** de quem saiu.
5. A agenda é atualizada: sai o convite de um e entra o do outro.
6. Um novo backup é escolhido pela regra da seção 3.

## 5. Lembretes

O site **não envia nada sozinho**. Ele prepara as mensagens e o coordenador encaminha.

| Para quem | Como | Quando |
|---|---|---|
| Todos os escalados | Mensagem individual com as datas do mês + **link do arquivo da agenda** (abre e salva tudo na agenda do celular) | Antes do mês começar |
| Quem assume uma vaga | Aviso com o **link do Google Agenda** já preenchido (toca e salva) | Na troca |
| Quem traz a **Mensagem** | Lembretes **60 dias** e **30 dias** antes, dentro do arquivo da agenda | Automático na agenda da pessoa |
| Todos os escalados | Lembretes 1 dia e 2 horas antes, dentro do arquivo da agenda | Automático na agenda da pessoa |
| Eventos da igreja | Lista de avisos **30, 14, 7 e 1 dia** antes para o coordenador encaminhar | Tela Avisos |

## 6. Mensagem padrão da escala

```
📖 *Escala de Domingo — DD/MM/AAAA*

Boa tarde, irmãos!
Segue a escala deste domingo. Estejamos prontos para prestar um louvor digno ao nosso glorioso Deus. 🙏

📚 *Escola Dominical:* Nome
🎤 *Abertura:* Nome
🎶 *Cânticos:* Nome
🍞 *Ceia:* Nome
🤝 *Ajudantes:* Nome e Nome
💰 *Oferta:* Nome
📜 *Leitura:* Nome
✝️ *Mensagem:* Nome

Algum imprevisto? Avise o quanto antes.
Grato a todos!
```

## 7. WhatsApp (bot oficial)

- Usa **somente a API oficial** da Meta (WhatsApp Cloud API). Sem bots não oficiais, para não correr o risco de banimento.
- Número do bot: um **telefone fixo** (verificação por ligação) ou um chip pré-pago que **não esteja** cadastrado no WhatsApp.
- **O bot nunca puxa conversa**, só responde. É isso que mantém o custo zero.
- Só os **números autorizados** (coordenadores) podem mandar comandos. Os demais são ignorados.

| Comando | Resposta |
|---|---|
| `escala` | Escala do próximo domingo + banner (e avisa se alguém marcou que não pode) |
| `mês` | Domingos que faltam no mês (e o mês seguinte, se só falta um) |
| `avisos` | Eventos dos próximos 7 dias ("faltam N dias") e aniversariantes, cada um com banner |
| `falta Nome` ou `falta Nome 10/01` | Troca pelo backup (próximo domingo ou o domingo dito) e devolve o aviso para o substituto, sem o motivo |
| `gerar` | Gera a escala até o fim do terceiro mês |
| qualquer outra | Lista de comandos |

- Quem tem a permissão **Só consulta** usa `escala`, `mês` e `avisos`; `falta` e `gerar` exigem **Mexe na escala**.
- O nome em `falta` vale pelo nome, apelido ou começo das palavras ("joao" acha "João Silva"). Se bater em mais de uma pessoa, o bot pede o nome completo.
- O número vale com ou sem o nono dígito do celular. Mensagem repetida pela Meta é respondida uma vez só.

O coordenador **encaminha** a resposta para a Comunidade. Passo a passo para ligar: `docs/WHATSAPP.md`.

## 8. Custo zero

- Nenhum serviço pago.
- O site não envia mensagens nem e-mails sozinho: a agenda vai por **link ou arquivo** dentro da mensagem que o coordenador encaminha. Nenhuma conta Google é conectada.
- Fundo dos banners por **IA grátis** (Pollinations, sem chave): só o fundo, os textos são do site. O serviço grátis faz 1 imagem a cada 45 segundos e às vezes fica cheio (a tela espera e tenta de novo sozinha por até 6 minutos); a imagem fica guardada no banco e também dá para enviar uma imagem própria. Na descrição do fundo, nunca nomes de pessoas.
  - Todo pedido à IA vai dentro de um **brief fixo da igreja** (`src/lib/fundo-ia.ts`): imagem cristã protestante, adequada para toda a família: paisagem, natureza, céu, luz ou símbolos (Bíblia aberta, cruz vazia, pomba, pão e cálice, peixe, velas, igreja); o tom muda conforme a ocasião escolhida: culto de domingo, culto da família, acampamento, viagem, liga de jovens, bazar, evangelização ou outro evento (cada uma com as suas sugestões).
  - **Fundo por evento:** cada evento pode ter o seu próprio fundo (ex.: acampamento com barracas, bazar com mesas); sem fundo próprio, o banner do evento usa o fundo padrão dos eventos. O banner da escala de domingo tem o seu fundo à parte.
  - **Pessoas só como bonequinhos**: se a descrição fala de pessoas (bonequinhos, família, crianças…), o pedido muda para ilustração de livro infantil, com figuras pequenas, sorridentes e bem vestidas, nunca foto.
  - O fundo da IA **só vai para o banner depois que um coordenador aprova** na prévia. O filtro de conteúdo do serviço fica sempre ligado, e descrições com corpo, nudez, romance ou imagens de santos, Maria, anjos ou Jesus são recusadas.
- Se um dia quiserem que o bot envie sozinho, isso passa a ser **cobrado pela Meta**. Só será ligado por decisão da igreja.

---

## Pendências

- [x] A Oferta pode ser combinada com outra função no mesmo dia? Sim: sempre com a Ceia, pela mesma pessoa (19/12/2026).
- [ ] Lista de pessoas e preferências iniciais.
- [ ] Quem são os coordenadores autorizados e quais permissões cada um tem? (cada um entra com usuário e senha criados pelo administrador)
- [ ] Número do bot: fixo ou chip?

## Eventos e avisos

- Todo evento tem um **tipo** (`src/lib/eventos.ts`); o tipo é a chamada do banner. Sem tipo (eventos antigos) ou "outro": "Evento especial".
- Em Avisos, o aviso mostrado é a escala de domingo ou um evento dos próximos 6 meses; banner, texto e download seguem o aviso escolhido.

## Acesso

- Esqueci a senha: só para administradores e só com o código de recuperação, que fica nas variáveis da Vercel (nunca no GitHub). Coordenadores comuns recebem senha nova do administrador.
- Evento pode ter **último dia** (vários dias). Aparece em todos os dias da Agenda; banner e mensagem mostram o período; lembretes contam do primeiro dia.
- Pessoa escalada que marca a data como indisponível: a vaga fica marcada em Escala até alguém trocar; a geração automática nunca escala quem está indisponível.
- Agenda: cada domingo com culto mostra quem marcou que não pode (só o nome, nunca o motivo; sem visitantes nem inativos). Escalado que não pode aparece em vermelho.
- Evento que se repete: cada data é um evento com o mesmo `serie_id`. "Todo mês no dia 31" pula os meses sem dia 31; "5º sábado" vira "último sábado do mês". Sem data final, gera um ano (máx. 60 datas).
- Aniversário: opcional, só "MM-DD" (sem ano), guardado no banco. Visitantes não entram na lista. Nomes nunca no banner (a rota da imagem é pública), só no texto.
- Cópia dos dados (/api/exportar): só administrador, sem senhas/hash nem bloqueios; o arquivo tem dados pessoais e nunca vai para o GitHub.
- Registro de atividades: só administrador vê; 90 dias; sem senhas, códigos ou motivos. Se o registro falhar, a ação continua (nunca bloqueia o uso).

