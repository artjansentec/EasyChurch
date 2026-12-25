import { expect, test } from "@playwright/test";
import { abrirOutras, entrar, gerarEscala, linksDeTroca } from "./ajuda";

test("no celular: menu de baixo e troca pela gaveta", async ({ page }) => {
  await entrar(page);
  await gerarEscala(page);
  const menu = page.getByRole("navigation").filter({ has: page.getByRole("link", { name: "Avisos" }) }).last();
  await menu.getByRole("link", { name: "Pessoas" }).click();
  await expect(page).toHaveURL(/\/pessoas/);
  await menu.getByRole("link", { name: "Escala" }).click();
  await expect(page).toHaveURL(/\/escala/);

  const { backup } = await linksDeTroca(page);
  await page.goto(backup);
  const opcao = (await abrirOutras(page)).getByRole("radio").last();
  const nome = (await opcao.locator("p").first().innerText()).trim();
  await opcao.click();
  const confirmar = page.getByRole("button", { name: `Deixar ${nome} de backup` });
  await confirmar.scrollIntoViewIfNeeded();
  await confirmar.click();
  await expect(page).toHaveURL(/\/escala\?mes=/);
});
