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

## 2. Pessoas e preferências

Cada pessoa tem, para **cada função**, uma destas marcas:

| Marca | Significa |
|---|---|
| ✅ | Gosta. Tem prioridade. |
| ➖ | Pode fazer, se precisar. |
| ❌ | Nunca escalar. |

Também é possível registrar:
- **Datas indisponíveis** (viagem, trabalho etc.).
- **Telefone e e-mail**, para lembretes e Google Agenda.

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

### Combinações permitidas no mesmo domingo

| Combinação | Frequência |
|---|---|
| Leitura + Ceia | comum |
| Abertura + Ceia | permitida |
| Abertura + Ajudantes | permitida |
| Abertura + Leitura | permitida |
| Abertura + Cânticos | permitida |
| Ajudantes + Leitura | permitida |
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

| Para quem | Quando |
|---|---|
| Todos os escalados | Resumo mensal com as datas do mês + convite no Google Agenda |
| Quem traz a **Mensagem** | **60 dias** e **30 dias** antes (e o lembrete da agenda) |
| Eventos da igreja | No resumo mensal e depois **30, 14, 7 e 1 dia** antes |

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
| `escala` | Escala do próximo domingo + banner |
| `mês` | Escala do mês |
| `avisos` | Avisos e eventos da semana + banner |
| `falta Nome` | Troca pelo backup e devolve o aviso para o substituto |
| `gerar` | Gera a escala dos próximos meses |

O coordenador **encaminha** a resposta para a Comunidade.

## 8. Custo zero

- Nenhum serviço pago.
- Mensagens automáticas individuais vão pelo **Google Agenda e pelo e-mail**, não pelo WhatsApp.
- Se um dia quiserem que o bot envie sozinho, isso passa a ser **cobrado pela Meta**. Só será ligado por decisão da igreja.

---

## Pendências

- [ ] A Oferta pode ser combinada com outra função no mesmo dia? (por enquanto: não)
- [ ] Lista de pessoas e preferências iniciais.
- [ ] Quem são os coordenadores autorizados e quais permissões cada um tem?
- [ ] Número do bot: fixo ou chip?
