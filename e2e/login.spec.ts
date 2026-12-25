import { expect, test } from "@playwright/test";
import { ADMIN, entrar } from "./ajuda";

test("sem login, o painel manda para o login", async ({ page }) => {
  await page.goto("/escala");
  await expect(page).toHaveURL(/\/login/);
});

test("senha errada mostra o erro e a certa entra", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Usuário").fill(ADMIN.usuario);
  await page.getByLabel("Senha", { exact: true }).fill("senha-errada-000");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Usuário ou senha incorretos.")).toBeVisible();
  await entrar(page);
});

test("o olho mostra a senha digitada", async ({ page }) => {
  await page.goto("/login");
  const senha = page.getByLabel("Senha", { exact: true });
  await senha.fill("abc");
  await expect(senha).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar senha" }).click();
  await expect(senha).toHaveAttribute("type", "text");
});
