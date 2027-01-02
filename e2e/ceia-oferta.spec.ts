import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test("Ceia e Oferta: juntas por padrão, separadas pela configuração", async ({ page }) => {
  await entrar(page);
  const chave = () => page.getByRole("switch", { name: /Quem faz a Ceia também faz a Oferta/ });
  const cabecalho = (nome: string) => page.getByRole("columnheader", { name: nome, exact: true });

  await page.goto("/configuracoes");
  await expect(chave()).toBeChecked();
  await page.goto("/pessoas");
  await expect(cabecalho("Ceia e Oferta")).toBeVisible();

  try {
    await page.goto("/configuracoes");
    await chave().uncheck();
    await expect(page.getByText(/^Separadas\./)).toBeVisible();
    await page.reload();
    await expect(chave()).not.toBeChecked();

    await page.goto("/pessoas");
    await expect(cabecalho("Ceia")).toBeVisible();
    await expect(cabecalho("Oferta")).toBeVisible();
    await expect(cabecalho("Ceia e Oferta")).toHaveCount(0);
  } finally {
    // Volta ao padrão (os outros testes contam com Ceia e Oferta juntas).
    await page.goto("/configuracoes");
    if (await chave().isChecked()) return;
    await chave().check();
    await expect(page.getByText(/^Juntas\./)).toBeVisible();
  }

  await page.goto("/pessoas");
  await expect(cabecalho("Ceia e Oferta")).toBeVisible();
  await page.goto("/configuracoes/atividades");
  await expect(page.getByText("Separou Ceia e Oferta (podem ser pessoas diferentes)").first()).toBeVisible();
});
