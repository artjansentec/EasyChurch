import { defineConfig, devices } from "@playwright/test";

// Testes de fluxo (e2e): abrem o site de verdade num banco de teste.
// Preparar o banco: npm run e2e:preparar (com DATABASE_URL de um banco só para teste).
// Com E2E_URL, usa um site que já está no ar (ex.: npm run dev); sem ela, sobe `next start` (precisa do build).
const url = process.env.E2E_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  // Um teste por vez: todos usam o mesmo banco.
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: url,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } }, testIgnore: /celular/ },
    { name: "celular", use: { ...devices["Pixel 7"] }, testMatch: /celular/ },
  ],
  webServer: process.env.E2E_URL
    ? undefined
    : { command: "npm run start -- -p 3100", url: `${url}/login`, reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
