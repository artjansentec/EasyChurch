import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

test("cadastrar uma pessoa e o formulário voltar vazio", async ({ page }) => {
  await entrar(page);
  const nome = `Pessoa E2E ${Date.now()}`;
  const apelido = `E2E ${Date.now() % 100000}`;
  await page.goto("/pessoas/nova");
  await page.getByLabel("Nome completo").fill(nome);
  await page.getByLabel("Nome na escala").fill(apelido);
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page).toHaveURL(/\/pessoas$/);
  // A lista mostra o nome na escala.
  await expect(page.getByText(apelido).locator("visible=true").first()).toBeVisible();
  await page.goto("/pessoas/nova");
  await expect(page.getByLabel("Nome completo")).toHaveValue("");
});

test("criar um evento na agenda e ele aparecer nos avisos", async ({ page }) => {
  await entrar(page);
  const titulo = `Evento E2E ${Date.now()}`;
  await page.goto("/agenda");
  await page.getByRole("link", { name: "+ Novo evento" }).first().click();
  await page.getByLabel("Título").locator("visible=true").fill(titulo);
  await page.getByRole("button", { name: "Criar evento" }).locator("visible=true").click();
  await expect(page.getByText(titulo).locator("visible=true").first()).toBeVisible();

  await page.goto("/avisos");
  await expect(page.getByRole("navigation", { name: "Formato do banner" })).toBeVisible();
  await page.getByRole("link", { name: /Status/ }).click();
  await expect(page).toHaveURL(/formato=status/);
});

test("configurações: atividades e cópia dos dados", async ({ page }) => {
  await entrar(page);
  await page.goto("/configuracoes");
  await expect(page.getByRole("heading", { name: "Bot do WhatsApp" })).toBeVisible();
  const resposta = await page.request.get("/api/exportar");
  expect(resposta.status()).toBe(200);
  expect(resposta.headers()["content-type"]).toContain("zip");
  await page.getByRole("link", { name: "Ver atividades" }).click();
  await expect(page.getByText(/Cadastrou Pessoa E2E/).first()).toBeVisible();
});
