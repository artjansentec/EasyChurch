import { expect, test, type Page } from "@playwright/test";
import { abrirOutras, CONSULTA, entrar, gerarEscala, linksDeTroca } from "./ajuda";

// Os fluxos da escala dependem uns dos outros (mesmo domingo): rodam em ordem.
test.describe.configure({ mode: "serial" });

const abas = (page: Page) => page.getByRole("navigation", { name: "Quem trocar" });

test("gerar a escala preenche o domingo e o texto do WhatsApp", async ({ page }) => {
  await entrar(page);
  await gerarEscala(page);
  await page.reload();
  await expect(page.getByText(/Escala completa|Faltam|não pode/).first()).toBeVisible();
  await page.getByText("Ver o texto do WhatsApp").click();
  await expect(page.getByText(/\*Escala de Domingo/)).toBeVisible();
});

test("trocar o escalado pelo backup previsto", async ({ page }) => {
  await entrar(page);
  await page.goto("/escala");
  // Toda vaga com backup mostra o backup previsto no topo (mesmo fora da regra, com aviso).
  const { todos } = await linksDeTroca(page);
  let escalado: string | undefined;
  for (const href of todos.toReversed()) {
    await page.goto(href);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (await page.getByText("BACKUP PREVISTO").count()) {
      escalado = href;
      break;
    }
  }
  expect(escalado, "alguma vaga do domingo tem backup").toBeTruthy();
  const previsto = page.getByRole("radio").first();
  await expect(previsto).toContainText("BACKUP PREVISTO");
  await expect(previsto).toHaveAttribute("aria-checked", "true");
  const nome = (await previsto.locator("p").nth(1).innerText()).trim();
  await page.getByRole("button", { name: /Confirmar troca/ }).click();
  await expect(page.getByText(`Troca feita: ${nome}`)).toBeVisible();
  // O aviso para quem entrou nunca diz o motivo da falta.
  await expect(page.getByText(/Olá, .*!/)).toBeVisible();
  await page.goto(escalado!);
  await expect(abas(page)).toContainText(nome);
});

test("trocar o escalado por alguém fora da regra (Outras pessoas)", async ({ page }) => {
  await entrar(page);
  await page.goto("/escala");
  const { escalado } = await linksDeTroca(page);
  await page.goto(escalado);
  const outras = await abrirOutras(page);
  const opcao = outras.getByRole("radio").first();
  await expect(opcao).toContainText(/Nunca nesta função|já está em|Gosta|Pode fazer/);
  const nome = (await opcao.locator("p").first().innerText()).trim();
  await opcao.click();
  await expect(opcao).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: `Confirmar troca e avisar ${nome}` }).click();
  await expect(page.getByText(`Troca feita: ${nome}`)).toBeVisible();
  await page.goto(escalado);
  await expect(abas(page)).toContainText(nome);
});

test("trocar só o backup, sugerido ou de Outras pessoas", async ({ page }) => {
  await entrar(page);
  await page.goto("/escala");
  const { backup } = await linksDeTroca(page);
  for (const deOutras of [false, true]) {
    await page.goto(backup);
    let opcao = page.locator(".flex.flex-col.gap-3 > [role=radio]").first();
    if (deOutras || !(await opcao.count())) {
      opcao = (await abrirOutras(page)).getByRole("radio").first();
    }
    const nome = (await opcao.locator("p").first().innerText()).trim();
    await opcao.click();
    await page.getByRole("button", { name: `Deixar ${nome} de backup` }).click();
    await expect(page).toHaveURL(/\/escala\?mes=/);
    await page.goto(backup);
    await expect(abas(page)).toContainText(nome);
  }
});

test("quem só consulta vê a escala mas não troca", async ({ page, browser }) => {
  await entrar(page);
  await page.goto("/escala");
  const { escalado } = await linksDeTroca(page);

  const outra = await browser.newContext();
  const consulta = await outra.newPage();
  await entrar(consulta, CONSULTA);
  await consulta.goto("/escala");
  await expect(consulta.getByText("Escala completa").or(consulta.getByText(/Faltam|não pode/)).first()).toBeVisible();
  await expect(consulta.getByRole("button", { name: /Gerar/ })).toHaveCount(0);
  await expect(consulta.locator('a[href^="/escala/trocar/"]')).toHaveCount(0);
  // Nem abrindo o endereço da troca direto.
  await consulta.goto(escalado);
  await expect(consulta.getByText("Você não tem permissão para mudar a escala.")).toBeVisible();
  await outra.close();
});

test("imprimir o mês e ver o equilíbrio", async ({ page }) => {
  await entrar(page);
  await page.goto("/escala");
  await page.getByRole("link", { name: "Imprimir mês" }).click();
  await expect(page.locator("table")).toBeVisible();
  await page.goto("/escala/equilibrio");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
