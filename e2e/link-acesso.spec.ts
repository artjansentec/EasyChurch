import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test("administrador gera o link de acesso e quem esqueceu a senha entra por ele", async ({ page, browser }) => {
  await entrar(page);
  await page.goto("/configuracoes");
  const gerar = page.getByRole("button", { name: "Gerar link de acesso para Esquecido Teste" });

  // Gerar duas vezes: só o último link vale.
  await gerar.click();
  const campo = page.getByLabel("Link de acesso de Esquecido Teste");
  await expect(campo).toHaveValue(/\/login\/link\/[A-Za-z0-9_-]{43}$/);
  const primeiro = await campo.inputValue();
  await gerar.click();
  await expect(campo).not.toHaveValue(primeiro);
  const link = await campo.inputValue();
  await expect(page.getByRole("link", { name: "Mandar no WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);

  // Quem recebe não está logado.
  const outro = await browser.newContext();
  const pessoa = await outro.newPage();
  await pessoa.goto(primeiro);
  await expect(pessoa.getByText(/Este link não vale mais/)).toBeVisible();

  await pessoa.goto(link);
  await expect(pessoa.getByRole("heading", { name: "Olá, Esquecido!" })).toBeVisible();
  // Abrir de novo (como a prévia do WhatsApp) não gasta o link.
  await pessoa.reload();
  const nova = `senha-nova-${Date.now()}`;
  await pessoa.getByLabel("Nova senha", { exact: true }).fill(nova);
  await pessoa.getByLabel("Repita a nova senha").fill("outra-coisa-123");
  await pessoa.getByRole("button", { name: "Criar senha e entrar" }).click();
  await expect(pessoa.getByText("As duas senhas não são iguais.")).toBeVisible();
  // O formulário limpa as senhas depois do erro: digita as duas de novo.
  await pessoa.getByLabel("Nova senha", { exact: true }).fill(nova);
  await pessoa.getByLabel("Repita a nova senha").fill(nova);
  await pessoa.getByRole("button", { name: "Criar senha e entrar" }).click();
  await expect(pessoa).toHaveURL(/\/escala/);

  // Depois de usado, o link não vale mais; a senha nova, sim.
  await pessoa.context().clearCookies();
  await pessoa.goto(link);
  await expect(pessoa.getByText(/Este link não vale mais/)).toBeVisible();
  await entrar(pessoa, { usuario: "esquecido", senha: nova });
  await outro.close();

  // O registro mostra o que aconteceu, mas nunca o link.
  await page.goto("/configuracoes/atividades");
  await expect(page.getByText("Entrou pelo link de acesso e criou uma senha nova").first()).toBeVisible();
  await expect(page.getByText(/Gerou um link de acesso para Esquecido Teste/).first()).toBeVisible();
  expect(await page.content()).not.toContain(link.split("/").pop());
});
