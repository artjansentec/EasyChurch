import { expect, test } from "@playwright/test";

test("rotas públicas e protegidas", async ({ request }) => {
  expect((await request.get("/api/health")).status()).toBe(200);
  expect((await request.get("/api/exportar")).status()).toBe(401);
  // Bot: sem o token certo, a Meta não confirma o webhook; sem assinatura, nada entra.
  expect((await request.get("/api/whatsapp?hub.mode=subscribe&hub.verify_token=x&hub.challenge=1")).status()).toBe(403);
  expect([401, 503]).toContain((await request.post("/api/whatsapp", { data: {} })).status());
  const banner = await request.get("/api/banner/aniversariantes/01?formato=quadrado");
  expect(banner.status()).toBe(200);
  expect(banner.headers()["content-type"]).toContain("image/png");
});
