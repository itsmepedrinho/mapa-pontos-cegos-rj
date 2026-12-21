import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
});

test("390 px: só a tabela rola horizontalmente e o foco do ranking vai para o detalhe", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#ranking-body tr")).toHaveCount(10);
  const tabela = page.locator(".table-wrap");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(await tabela.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await tabela.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => tabela.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  const ponto = page.locator(".rank-point").nth(1);
  const id = await ponto.textContent();
  await ponto.press("Enter");
  await expect(page.locator("#painel-detalhe")).toBeFocused();
  await expect(page.locator(".detail-id")).toHaveText(id);
  await page.locator("#filtro-busca").fill("meier");
  await expect(page.locator("#ranking-body")).toContainText("Méier");
  await page.locator("#filtro-busca").fill("nenhum resultado");
  await expect(page.locator("#ranking-vazio")).toBeVisible();
  await expect(page.locator("#detalhe-conteudo .empty-state")).toBeVisible();
});

test("classifica Jacarepaguá na Zona Sudoeste nos filtros, ranking, simulador e CSV", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const zona = page.locator("#filtro-zona");
  const bairros = page.locator("#filtro-bairro option");
  const ranking = page.locator("#ranking-body");
  await zona.selectOption("Zona Oeste");
  await expect(bairros).not.toContainText(["Jacarepaguá"]);
  await zona.selectOption("Zona Sudoeste");
  await expect(bairros).toHaveText(["Todos os bairros", "Barra da Tijuca", "Jacarepaguá", "Recreio dos Bandeirantes", "Taquara", "Vargem Grande"]);
  await expect(page.locator("#kpi-total")).toHaveText("5");
  await page.locator("#filtro-bairro").selectOption("Jacarepaguá");
  await expect(page.locator("#kpi-total")).toHaveText("1");
  await expect(ranking.locator("tr")).toHaveCount(1);
  await expect(ranking).toContainText("PC-23");
  await expect(ranking).toContainText("Zona Sudoeste");

  const [csv] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exportar ranking (CSV)" }).click()
  ]);
  const linhas = (await readFile(await csv.path(), "utf8")).trimEnd().split("\r\n");
  expect(linhas).toHaveLength(2);
  expect(linhas[1]).toContain('"PC-23";"Jacarepaguá";"Zona Sudoeste"');

  await page.getByRole("button", { name: /Simular ponto cego/ }).click();
  await expect(page.locator('#sim-bairro option[value="Jacarepaguá"]')).toHaveText("Jacarepaguá (Zona Sudoeste)");
});

test("encontra Imperial de São Cristóvão e Jardim Guanabara pela busca", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const busca = page.locator("#filtro-busca");
  const linhas = page.locator("#ranking-body tr");
  await busca.fill("São Cristóvão");
  await expect(linhas).toHaveCount(1);
  await expect(linhas.first()).toContainText("Imperial de São Cristóvão");
  await expect(linhas.first()).toContainText("Centro");
  await busca.fill("Ilha do Governador");
  await expect(linhas).toHaveCount(1);
  await expect(linhas.first()).toContainText("Jardim Guanabara");
  await expect(linhas.first()).toContainText("Zona Norte");
});

test("modal contém o foco nos dois sentidos, fecha com Escape e avisa se não consegue salvar", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException("Quota exceeded", "QuotaExceededError"); };
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const abrir = page.getByRole("button", { name: /Simular ponto cego/ });
  const fechar = page.getByRole("button", { name: "Fechar", exact: true });
  const adicionar = page.getByRole("button", { name: "Adicionar ponto simulado" });
  await abrir.click();
  await expect(page.locator("#sim-bairro")).toBeFocused();
  await fechar.press("Shift+Tab");
  await expect(adicionar).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(fechar).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(abrir).toBeFocused();
  await abrir.click();
  await expect(page.getByRole("checkbox", { name: "Ponto de ônibus" })).toBeChecked();
  await page.getByRole("checkbox", { name: "Estação TrensRJ" }).check();
  await adicionar.click();
  await expect(page.locator("#kpi-total")).toHaveText("35");
  await expect(page.locator("#detalhe-conteudo")).toContainText("Estação TrensRJ");
  await expect(page.locator("#aviso-simulacao")).toContainText("Não foi possível salvar");
  await page.getByRole("button", { name: "Limpar simulação" }).click();
  await expect(page.locator("#kpi-total")).toHaveText("34");
});

test("permite tentar novamente após receber uma base inválida", async ({ page }) => {
  await page.route("**/data/pontos-cegos.json", (route) => route.fulfill({ json: {} }), { times: 1 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("alert")).toContainText("Não foi possível carregar os dados");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.locator("#kpi-total")).toHaveText("34");
  await expect(page.getByRole("alert")).toBeHidden();
  await expect(page.locator("#peso-tempo")).toHaveValue("30");
  await page.locator("#peso-tempo").fill("100");
  await expect(page.locator("#pesos-status")).toContainText("Pesos personalizados ativos");
  await page.getByRole("button", { name: "Restaurar pesos padrão" }).click();
  await expect(page.locator("#peso-tempo")).toHaveValue("30");
});
