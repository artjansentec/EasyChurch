import { expect, test } from "@playwright/test";
import { entrar } from "./ajuda";

/** Próximo domingo depois de hoje (horário de Brasília), em "AAAA-MM-DD". */
function proximoDomingo() {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + (7 - d.getUTCDay() || 7));
  return { iso: d.toISOString().slice(0, 10), dia: d.getUTCDate(), mudaMes: d.toISOString().slice(0, 7) !== hoje.slice(0, 7) };
}

test("data que a pessoa não pode aparece no domingo da Agenda", async ({ page }) => {
  const domingo = proximoDomingo();
  await entrar(page);

  // Bartolomeu (sem preferências) marca o próximo domingo como "não pode".
  await page.goto("/pessoas");
  await page.getByRole("link", { name: /Bartolomeu/ }).locator("visible=true").first().click();
  await page.getByRole("button", { name: "+ Adicionar" }).click();
  await page.getByRole("button", { name: "Dia ou período" }).click();
  if (domingo.mudaMes) await page.getByRole("button", { name: /próximo mês/i }).click();
  await page.getByRole("button", { name: new RegExp(`^domingo, ${domingo.dia} de `) }).click();
  await page.getByRole("button", { name: "Pronto" }).click();
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await expect(page.getByText(`${domingo.iso.slice(8, 10)}/${domingo.iso.slice(5, 7)}`).first()).toBeVisible();

  await page.goto(`/agenda?mes=${domingo.iso.slice(0, 7)}`);
  await expect(page.getByTitle(/Não pode neste domingo: .*Bartolomeu/)).toBeVisible();
});
