import { calcular, FATORES, pesosNormalizados } from "./score.js";
import { carregarBase, carregarSimulados, normalizarBusca, salvarSimulados } from "./dados.js";
import { iniciarMapa } from "./mapa.js";
import { exportarCsv, renderDetalhe, renderRanking } from "./ranking.js";
import { iniciarSimulacao } from "./simulacao.js";
import { $, fmt, NOMES_FATORES } from "./ui.js";

const IDS_FILTROS = ["zona", "bairro", "nivel", "busca"];
const NOMES_PESOS = { tempo: "tempo", risco: "risco", exposicao: "exposição", reincidencia: "reincidência" };
let base, mapa, pesosBrutos, pesos, pontosOrdenados, timerRender, timerToast;
let simulados = [];
let lista = [];
let persistido = true;
const state = { selecionado: null, mostrarTodos: false };
const filtros = Object.fromEntries(IDS_FILTROS.map((k) => [k, ""]));

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(timerToast);
  timerToast = setTimeout(() => { el.hidden = true; }, 3200);
}

function atualizarScores() {
  pontosOrdenados = [...base.pontos, ...simulados]
    .map((p) => ({
      ...p,
      calc: calcular(p, pesos, base.normalizacao),
      busca: normalizarBusca([p.id, p.bairro, p.zona, p.tipo, p.referencia, p.status, ...p.proximidades].join(" "))
    }))
    .sort((a, b) => b.calc.score - a.calc.score || b.diasEmAberto - a.diasEmAberto || a.id.localeCompare(b.id));
}

function atualizarKpis() {
  const total = lista.length;
  const somaDias = lista.reduce((s, p) => s + p.diasEmAberto, 0);
  const somaScores = lista.reduce((s, p) => s + p.calc.score, 0);
  const somaTop5 = lista.slice(0, 5).reduce((s, p) => s + p.calc.score, 0);
  $("kpi-total").textContent = total;
  $("kpi-total-hint").textContent = "de " + pontosOrdenados.length + " pontos fictícios no mapa";
  $("kpi-criticos").textContent = lista.filter((p) => p.calc.nivel === "critico").length;
  $("kpi-dias").textContent = total ? fmt(somaDias / total, 0) : "—";
  $("kpi-impacto").textContent = somaScores > 0 ? fmt(somaTop5 / somaScores * 100, 0) : "—";
}

function renderSelecao() {
  mapa?.atualizar(lista, state.selecionado);
  renderRanking(lista, state);
  renderDetalhe(lista, state.selecionado, base.normalizacao);
}

function renderRecorte(selecionarPrimeiro = false) {
  clearTimeout(timerRender);
  timerRender = null;
  if (!pontosOrdenados) atualizarScores();
  const busca = normalizarBusca(filtros.busca.trim());
  lista = pontosOrdenados.filter((p) => (!filtros.zona || p.zona === filtros.zona) &&
    (!filtros.bairro || p.bairro === filtros.bairro) && (!filtros.nivel || p.calc.nivel === filtros.nivel) &&
    (!busca || p.busca.includes(busca)));
  if (selecionarPrimeiro) state.selecionado = lista[0]?.id ?? null;
  if (!lista.some((p) => p.id === state.selecionado)) state.selecionado = null;
  atualizarKpis();
  renderSelecao();
}

function agendarRecorte() {
  clearTimeout(timerRender);
  timerRender = setTimeout(renderRecorte, 120);
}

function selecionar(id, origem) {
  if (!lista.some((p) => p.id === id)) return;
  state.selecionado = id;
  renderSelecao();
  if (origem !== "mapa") mapa?.destacar(lista.find((p) => p.id === id));
  const painel = $("painel-detalhe");
  if (origem === "teclado") painel.focus();
  else if (origem === "ranking" && window.matchMedia("(max-width: 1024px)").matches) {
    painel.scrollIntoView({ block: "start" });
  }
}

function preencherBairros() {
  const sel = $("filtro-bairro");
  sel.replaceChildren(new Option("Todos os bairros", ""));
  base.bairros.filter((b) => !filtros.zona || b.zona === filtros.zona)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .forEach((b) => sel.add(new Option(b.nome, b.nome)));
  if (![...sel.options].some((o) => o.value === filtros.bairro)) filtros.bairro = "";
  sel.value = filtros.bairro;
}

function limparFiltros() {
  IDS_FILTROS.forEach((k) => { filtros[k] = ""; $("filtro-" + k).value = ""; });
  preencherBairros();
}

function atualizarPesos() {
  pesos = pesosNormalizados(pesosBrutos);
  pontosOrdenados = null;
  for (const k of FATORES) {
    const pct = fmt(pesos[k] * 100, 0) + "%";
    $("out-" + k).textContent = pct;
    $("fw-" + k).textContent = pct;
  }
  const padrao = FATORES.every((k) => pesosBrutos[k] === base.pesosPadrao[k]);
  $("pesos-status").textContent = padrao
    ? "Pesos padrão ativos (" + FATORES.map((k) => $("out-" + k).textContent + " " + NOMES_PESOS[k]).join(" · ") + ")."
    : "Pesos personalizados ativos — os valores exibidos estão normalizados para 100%.";
}

function montarPesos() {
  const hints = {
    tempo: "Dias em aberto (satura em " + base.normalizacao.diasReferencia + " dias)",
    risco: "Escala sintética 0–100, inspirada em manchas agregadas",
    exposicao: "Proximidade de estação, ponto de ônibus, escola noturna ou unidade de saúde",
    reincidencia: "Chamados repetidos (satura em " + base.normalizacao.reincidenciaReferencia + ")"
  };
  for (const k of FATORES) {
    const slider = $("modelo-slider").content.cloneNode(true);
    const input = slider.querySelector("input");
    const label = slider.querySelector("label");
    const output = slider.querySelector("output");
    input.id = "peso-" + k;
    label.htmlFor = input.id;
    label.textContent = NOMES_FATORES[k];
    output.id = "out-" + k;
    output.htmlFor.add(input.id);
    slider.querySelector(".slider-hint").textContent = hints[k];
    input.value = pesosBrutos[k];
    input.addEventListener("input", () => {
      pesosBrutos[k] = Number(input.value);
      atualizarPesos();
      agendarRecorte();
    });
    $("controles-pesos").append(slider);
  }
  $("metodo-dias").textContent = base.normalizacao.diasReferencia;
  $("metodo-reincidencia").textContent = base.normalizacao.reincidenciaReferencia;
  $("metodo-proximidades").textContent = Object.entries(base.normalizacao.pesosProximidade)
    .map(([k, v]) => k + ": " + fmt(v, 0)).join("; ");
  const padrao = pesosNormalizados(base.pesosPadrao);
  $("metodo-pesos").textContent = FATORES.map((k) => fmt(padrao[k] * 100, 0) + "% " + NOMES_PESOS[k]).join(" · ");
  atualizarPesos();
}

function atualizarAvisoSimulacao() {
  const aviso = $("aviso-simulacao");
  const n = simulados.length;
  $("btn-resetar-simulacao").hidden = n === 0;
  aviso.hidden = n === 0 && persistido;
  aviso.textContent = n
    ? "Simulação local ativa: " + n + (n === 1 ? " ponto fictício." : " pontos fictícios.") +
      (persistido ? " A simulação fica neste navegador." : " Não foi possível salvar; a alteração vale apenas nesta visita.") +
      " Nenhuma denúncia real é enviada."
    : "A simulação foi removida desta página, mas não foi possível apagá-la do armazenamento deste navegador.";
}

function adicionarSimulado(ponto) {
  const ids = new Set(simulados.map((p) => p.id));
  const formatarId = (n) => "SIM-" + String(n).padStart(2, "0");
  let n = 1;
  while (ids.has(formatarId(n))) n++;
  ponto.id = formatarId(n);
  simulados.push(ponto);
  persistido = salvarSimulados(simulados);
  atualizarAvisoSimulacao();
  pontosOrdenados = null;
  limparFiltros();
  state.selecionado = ponto.id;
  renderRecorte();
  mapa?.destacar(ponto);
  toast(ponto.id + " adicionado à simulação local (fictício).");
}

function ligarEventos() {
  for (const k of IDS_FILTROS) {
    $("filtro-" + k).addEventListener(k === "busca" ? "input" : "change", (e) => {
      filtros[k] = e.target.value;
      if (k === "zona") preencherBairros();
      if (k === "busca") agendarRecorte();
      else renderRecorte();
    });
  }
  $("btn-limpar-filtros").addEventListener("click", () => { limparFiltros(); renderRecorte(); });
  $("btn-restaurar-pesos").addEventListener("click", () => {
    pesosBrutos = { ...base.pesosPadrao };
    FATORES.forEach((k) => { $("peso-" + k).value = pesosBrutos[k]; });
    atualizarPesos();
    renderRecorte();
    toast("Pesos padrão restaurados.");
  });
  $("ranking-body").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (tr) selecionar(tr.dataset.id, e.detail === 0 ? "teclado" : "ranking");
  });
  $("btn-alternar-ranking").addEventListener("click", () => {
    state.mostrarTodos = !state.mostrarTodos;
    renderRanking(lista, state);
  });
  $("btn-exportar-csv").addEventListener("click", () => {
    if (timerRender) renderRecorte();
    exportarCsv(lista, pesos, toast);
  });
  $("btn-resetar-simulacao").addEventListener("click", () => {
    simulados = [];
    persistido = salvarSimulados(simulados);
    pontosOrdenados = null;
    renderRecorte();
    atualizarAvisoSimulacao();
    if (persistido) toast("Simulação removida. A base fictícia foi restaurada.");
  });
}

async function iniciar() {
  const retry = $("btn-tentar-novamente");
  retry.disabled = true;
  try {
    base = await carregarBase();
  } catch {
    $("erro-carregamento").hidden = false;
    retry.disabled = false;
    return;
  }
  $("erro-carregamento").hidden = true;
  pesosBrutos = { ...base.pesosPadrao };
  simulados = carregarSimulados(base);
  const zonas = new Set(base.bairros.map((b) => b.zona));
  zonas.forEach((z) => $("filtro-zona").add(new Option(z, z)));
  preencherBairros();
  montarPesos();
  mapa = iniciarMapa(selecionar);
  iniciarSimulacao(base, (ponto) => calcular(ponto, pesos, base.normalizacao), adicionarSimulado);
  ligarEventos();
  atualizarAvisoSimulacao();
  renderRecorte(true);
  for (const id of ["btn-abrir-simulacao", "btn-limpar-filtros", "btn-restaurar-pesos", "btn-exportar-csv"]) $(id).disabled = false;

  if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    window.MapaPontosCegos = { calcular: (ponto) => calcular(ponto, pesos, base.normalizacao), pontosFiltrados: () => lista };
  }
}

$("btn-tentar-novamente").addEventListener("click", async () => {
  await iniciar();
  if (base) $("btn-abrir-simulacao").focus();
});
iniciar();
