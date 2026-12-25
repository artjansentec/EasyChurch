import { expect, type Page } from "@playwright/test";

// Dados fictícios de e2e/pessoas.json (nada de dado real: o repositório é público).
export const ADMIN = { usuario: "teste", senha: "senha-do-teste-123" };
export const CONSULTA = { usuario: "consulta", senha: "senha-do-teste-123" };

export async function entrar(page: Page, quem = ADMIN) {
  await page.goto("/login");
  await page.getByLabel("Usuário").fill(quem.usuario);
  await page.getByLabel("Senha", { exact: true }).fill(quem.senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/escala/);
}

/** Garante que a escala dos próximos meses existe (o botão não mexe no que foi trocado à mão). */
export async function gerarEscala(page: Page) {
  await page.goto("/escala");
  // No computador o botão é "Gerar próximos meses"; no celular, "Gerar meses".
  await page.getByRole("button", { name: /^Gerar (próximos )?meses$/ }).locator("visible=true").first().click();
  await expect(page.getByText(/domingos gerados/)).toBeVisible();
}

/** Os "Trocar" do escalado (um por função) e o do backup, no domingo aberto. */
export async function linksDeTroca(page: Page) {
  const links = page.locator('a[href^="/escala/trocar/"]:not([href*="quem=backup"])');
  await expect(links.first()).toBeAttached();
  const todos = [...new Set(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")!)))];
  return { escalado: todos[0], todos, backup: `${todos[0]}?quem=backup` };
}

/** Abre a lista "Outras pessoas" (ela já vem aberta quando a regra não sugere ninguém). */
export async function abrirOutras(page: Page) {
  const outras = page.locator("details", { hasText: "Outras pessoas" });
  await expect(outras).toBeVisible();
  if ((await outras.getAttribute("open")) === null) await outras.locator("summary").click();
  await expect(outras).toHaveAttribute("open", "");
  return outras;
}
