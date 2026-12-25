import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test("o menu lateral recolhe, continua recolhido ao recarregar e abre de novo", async ({ page }) => {
  await entrar(page);
  const menu = page.locator("aside");
  const largura = async () => (await menu.boundingBox())!.width;
  expect(await largura()).toBeGreaterThan(150);
  await expect(menu.getByText("Pessoas")).toBeVisible();

  await page.getByRole("button", { name: "Recolher menu" }).click();
  await expect.poll(largura).toBeLessThan(100);
  await page.reload();
  await expect.poll(largura).toBeLessThan(100);
  // Recolhido, os itens continuam com nome para leitor de tela e funcionam.
  await menu.getByRole("link", { name: "Pessoas" }).click();
  await expect(page).toHaveURL(/\/pessoas/);

  await page.getByRole("button", { name: "Abrir o menu" }).click();
  await expect.poll(largura).toBeGreaterThan(150);
  await page.reload();
  await expect.poll(largura).toBeGreaterThan(150);
});

test("tema escuro fica guardado", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Escuro" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Claro" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});
