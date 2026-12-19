/* ==========================================================================
   Mapa de Pontos Cegos RJ — Zeladoria Priorizada por Risco
   Aplicação 100% estática (HTML + CSS + JS puro). Todos os dados são fictícios.
   ========================================================================== */
(function () {
  "use strict";

  const DATA_URL = "data/pontos-cegos.json";
  const STORAGE_KEY = "mapaPontosCegosRJ.simulacao.v1";
  const FATORES = ["tempo", "risco", "exposicao", "reincidencia"];
  const NOMES_FATORES = {
    tempo: "Tempo sem manutenção / iluminação",
    risco: "Índice contextual de risco da região",
    exposicao: "Exposição / fluxo noturno",
    reincidencia: "Reincidência de chamados"
  };
  const CORES = { critico: "#ef4444", alto: "#f59e0b", moderado: "#22c55e" };

  const state = {
    base: null,
    simulados: [],
    pesosBrutos: { tempo: 30, risco: 30, exposicao: 25, reincidencia: 15 },
    pesosPadrao: { tempo: 30, risco: 30, exposicao: 25, reincidencia: 15 },
    norm: { diasReferencia: 90, reincidenciaReferencia: 5, pesosProximidade: {} },
    filtros: { zona: "", bairro: "", nivel: "", busca: "" },
    selecionado: null,
    mostrarTodos: false,
    mapa: null,
    camadaMarcadores: null,
    marcadores: {}
  };

  const $ = (id) => document.getElementById(id);

  /* ------------------------------ Utilidades ------------------------------ */
  function esc(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[c]);
  }
  function fmt(n, casas = 1) {
    return Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }
  function limitar(v, min, max) { return Math.max(min, Math.min(max, v)); }

  let toastTimer = null;
  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  /* ------------------------------ Pontuação ------------------------------- */
  function fatoresDoPonto(p) {
    const diasRef = state.norm.diasReferencia || 90;
    const reincRef = state.norm.reincidenciaReferencia || 5;
    const pesosProx = state.norm.pesosProximidade || {};
    const exposicao = limitar((p.proximidades || []).reduce((s, k) => s + (pesosProx[k] || 0), 0), 0, 100);
    return {
      tempo: limitar((p.diasEmAberto / diasRef) * 100, 0, 100),
      risco: limitar(Number(p.indiceRiscoRegiao) || 0, 0, 100),
      exposicao,
      reincidencia: limitar((p.reincidencia / reincRef) * 100, 0, 100)
    };
  }

  function pesosNormalizados() {
    const soma = FATORES.reduce((s, f) => s + (Number(state.pesosBrutos[f]) || 0), 0);
    const out = {};
    FATORES.forEach((f) => { out[f] = soma > 0 ? (Number(state.pesosBrutos[f]) || 0) / soma : 0.25; });
    return out;
  }

  function nivelDoScore(score) {
    if (score >= 75) return "critico";
    if (score >= 50) return "alto";
    return "moderado";
  }
  const ROTULO_NIVEL = { critico: "Crítico", alto: "Alto", moderado: "Moderado" };

  function calcular(p) {
    const f = fatoresDoPonto(p);
    const w = pesosNormalizados();
    const contrib = {};
    let score = 0;
    FATORES.forEach((k) => { contrib[k] = f[k] * w[k]; score += contrib[k]; });
    score = limitar(score, 0, 100);
    return { fatores: f, pesos: w, contrib, score, nivel: nivelDoScore(score) };
  }

  function todosOsPontos() {
    return state.base.pontos.concat(state.simulados);
  }

  function pontosFiltrados() {
    const { zona, bairro, nivel, busca } = state.filtros;
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return todosOsPontos()
      .map((p) => Object.assign({}, p, { calc: calcular(p) }))
      .filter((p) => !zona || p.zona === zona)
      .filter((p) => !bairro || p.bairro === bairro)
      .filter((p) => !nivel || p.calc.nivel === nivel)
      .filter((p) => {
        if (!termo) return true;
        const alvo = [p.id, p.bairro, p.zona, p.tipo, p.referencia, p.status, (p.proximidades || []).join(" ")]
          .join(" ").toLocaleLowerCase("pt-BR");
        return alvo.includes(termo);
      })
      .sort((a, b) => b.calc.score - a.calc.score || b.diasEmAberto - a.diasEmAberto || a.id.localeCompare(b.id));
  }

  /* ------------------------------ Persistência ---------------------------- */
  function carregarSimulados() {
    try {
      const bruto = localStorage.getItem(STORAGE_KEY);
      if (!bruto) return [];
      const lista = JSON.parse(bruto);
      return Array.isArray(lista) ? lista.filter((p) => p && p.simulado === true) : [];
    } catch (e) {
      return [];
    }
  }
  function salvarSimulados() {
    try {
      if (state.simulados.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(state.simulados));
      else localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      toast("Não foi possível salvar a simulação neste navegador (armazenamento indisponível).");
    }
  }

  /* ------------------------------ KPIs ------------------------------------ */
  function atualizarKpis(lista) {
    const total = lista.length;
    const criticos = lista.filter((p) => p.calc.nivel === "critico").length;
    const mediaDias = total ? lista.reduce((s, p) => s + p.diasEmAberto, 0) / total : 0;
    const somaScores = lista.reduce((s, p) => s + p.calc.score, 0);
    const somaTop5 = lista.slice(0, 5).reduce((s, p) => s + p.calc.score, 0);
    const impacto = somaScores > 0 ? (somaTop5 / somaScores) * 100 : 0;
    const simuladosNoRecorte = lista.filter((p) => p.simulado).length;

    $("kpi-total").textContent = total;
    $("kpi-total-hint").textContent = "de " + todosOsPontos().length + " pontos no mapa" +
      (state.simulados.length ? " (" + state.simulados.length + " simulado" + (state.simulados.length > 1 ? "s" : "") + ")" : " (base fictícia)") +
      (simuladosNoRecorte !== state.simulados.length ? "" : "");
    $("kpi-criticos").textContent = criticos;
    $("kpi-dias").textContent = total ? fmt(mediaDias, 0) : "—";
    $("kpi-impacto").textContent = total ? fmt(impacto, 0) : "—";
  }

  /* ------------------------------ Mapa ------------------------------------ */
  function iniciarMapa() {
    if (typeof L === "undefined") {
      $("map").innerHTML = '<p class="empty-state" style="margin:1rem">Não foi possível carregar a biblioteca do mapa (Leaflet). Verifique a conexão com a internet. O ranking e os indicadores continuam funcionando.</p>';
      return;
    }
    state.mapa = L.map("map", { scrollWheelZoom: false }).setView([-22.9068, -43.35], 11);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      maxZoom: 19,
      subdomains: "abcd",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(state.mapa);
    state.camadaMarcadores = L.layerGroup().addTo(state.mapa);
  }

  function iconeMarcador(p, posicao) {
    const selecionado = state.selecionado === p.id ? " marker-selected" : "";
    const simulado = p.simulado ? " marker-simulado" : "";
    return L.divIcon({
      className: "marker-wrap",
      html: '<div class="marker marker-' + p.calc.nivel + simulado + selecionado + '" title="' + esc(p.id) + '">' + posicao + "</div>",
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -16]
    });
  }

  function popupHtml(p, posicao) {
    return '<div class="popup-title">' + esc(p.id) + " · " + esc(p.bairro) + "</div>" +
      '<div>' + esc(p.tipo) + (p.simulado ? ' <span class="badge badge-simulado">Simulado</span>' : "") + "</div>" +
      '<div class="popup-meta">#' + posicao + " no ranking · Score " + fmt(p.calc.score) + " · " + ROTULO_NIVEL[p.calc.nivel] + "</div>";
  }

  function atualizarMapa(lista) {
    if (!state.mapa) return;
    state.camadaMarcadores.clearLayers();
    state.marcadores = {};
    lista.forEach((p, i) => {
      const m = L.marker([p.lat, p.lng], {
        icon: iconeMarcador(p, i + 1),
        keyboard: true,
        title: p.id + " — " + p.bairro + " — " + p.tipo,
        alt: "Ponto " + p.id + " em " + p.bairro
      });
      m.bindPopup(popupHtml(p, i + 1));
      m.on("click", () => selecionar(p.id, { origem: "mapa" }));
      m.addTo(state.camadaMarcadores);
      state.marcadores[p.id] = m;
    });
  }

  /* ------------------------------ Detalhe --------------------------------- */
  function renderDetalhe(lista) {
    const alvo = $("detalhe-conteudo");
    if (!state.selecionado) {
      alvo.innerHTML = '<p class="empty-state">Selecione um ponto no mapa ou no ranking para ver a composição do Score de Risco.</p>';
      return;
    }
    const p = todosOsPontos().find((x) => x.id === state.selecionado);
    if (!p) { state.selecionado = null; return renderDetalhe(lista); }
    const c = calcular(p);
    const posicao = lista.findIndex((x) => x.id === p.id);

    const fatoresHtml = FATORES.map((k) => {
      const valor = c.fatores[k];
      const peso = c.pesos[k] * 100;
      let nota = "";
      if (k === "tempo") nota = p.diasEmAberto + " dias em aberto (referência: " + state.norm.diasReferencia + " dias = 100)";
      if (k === "risco") nota = "índice sintético " + p.indiceRiscoRegiao + "/100 para a região de " + p.bairro;
      if (k === "exposicao") nota = (p.proximidades && p.proximidades.length) ? "próximo de: " + p.proximidades.join(", ") : "sem proximidade relevante registrada";
      if (k === "reincidencia") nota = p.reincidencia + " chamado(s) repetido(s) (referência: " + state.norm.reincidenciaReferencia + " = 100)";
      return '<div class="factor">' +
        '<div class="factor-head"><span>' + NOMES_FATORES[k] + '</span><span>' + fmt(valor, 0) + "/100 × " + fmt(peso, 0) + "% = <b>" + fmt(c.contrib[k]) + "</b></span></div>" +
        '<div class="bar bar-' + k + '"><span style="width:' + limitar(valor, 0, 100) + '%"></span></div>' +
        '<div class="factor-note">' + esc(nota) + "</div>" +
        "</div>";
    }).join("");

    const soma = FATORES.map((k) => fmt(c.contrib[k])).join(" + ");

    alvo.innerHTML =
      '<div class="detail-top">' +
        "<div>" +
          '<div class="detail-id">' + esc(p.id) + (p.simulado ? '<span class="badge badge-simulado">Simulado (demo local)</span>' : "") + "</div>" +
          '<p class="detail-name">' + esc(p.tipo) + " · " + esc(p.bairro) + "</p>" +
          '<p class="detail-ref">' + esc(p.referencia) + "</p>" +
        "</div>" +
        '<div class="score-badge"><span class="score-num" style="color:' + CORES[c.nivel] + '">' + fmt(c.score) + '</span><span class="score-max">de 100</span>' +
          '<span class="badge badge-' + c.nivel + '">' + ROTULO_NIVEL[c.nivel] + "</span></div>" +
      "</div>" +
      '<dl class="detail-meta">' +
        "<div><dt>Posição no recorte</dt><dd>" + (posicao >= 0 ? "#" + (posicao + 1) + " de " + lista.length : "Fora do filtro atual") + "</dd></div>" +
        "<div><dt>Zona</dt><dd>" + esc(p.zona) + "</dd></div>" +
        "<div><dt>Dias em aberto</dt><dd>" + p.diasEmAberto + " dias</dd></div>" +
        "<div><dt>Faixa horária crítica</dt><dd>" + esc(p.faixaHorariaCritica) + "</dd></div>" +
        "<div><dt>Proximidades</dt><dd>" + esc((p.proximidades && p.proximidades.length) ? p.proximidades.join(", ") : "—") + "</dd></div>" +
        "<div><dt>Status (fictício)</dt><dd>" + esc(p.status) + "</dd></div>" +
      "</dl>" +
      '<div class="factors"><h3>Composição do score</h3>' + fatoresHtml + "</div>" +
      '<p class="detail-sum">Score = ' + soma + " = <b>" + fmt(c.score) + "</b>. Dados fictícios de demonstração.</p>";
  }

  /* ------------------------------ Ranking --------------------------------- */
  function renderRanking(lista) {
    const corpo = $("ranking-body");
    const visiveis = state.mostrarTodos ? lista : lista.slice(0, 10);
    corpo.innerHTML = visiveis.map((p, i) =>
      '<tr data-id="' + esc(p.id) + '" tabindex="0" class="' + (state.selecionado === p.id ? "selected" : "") + '" aria-label="Ver detalhes de ' + esc(p.id) + '">' +
        '<td><span class="rank-pos">' + (i + 1) + "</span></td>" +
        "<td><b>" + esc(p.id) + "</b>" + (p.simulado ? '<span class="badge badge-simulado">Simulado</span>' : "") + '<span class="cell-sub">' + esc(p.referencia) + "</span></td>" +
        "<td>" + esc(p.bairro) + '<span class="cell-sub">' + esc(p.zona) + "</span></td>" +
        "<td>" + esc(p.tipo) + "</td>" +
        '<td class="num">' + p.diasEmAberto + "</td>" +
        '<td class="num score" style="color:' + CORES[p.calc.nivel] + '">' + fmt(p.calc.score) + "</td>" +
        '<td><span class="badge badge-' + p.calc.nivel + '">' + ROTULO_NIVEL[p.calc.nivel] + "</span></td>" +
      "</tr>"
    ).join("");
    $("ranking-vazio").hidden = lista.length > 0;
    $("ranking-sub").textContent = (state.mostrarTodos ? "Exibindo todos os " + lista.length + " pontos" : "Exibindo o Top " + Math.min(10, lista.length) + " de " + lista.length + " pontos") +
      " do recorte atual, ordenados pelo Score de Risco. O CSV exporta o recorte completo.";
    const btn = $("btn-alternar-ranking");
    btn.textContent = state.mostrarTodos ? "Mostrar só o Top 10" : "Mostrar todos";
    btn.setAttribute("aria-pressed", String(state.mostrarTodos));
    btn.hidden = lista.length <= 10;
  }

  /* ------------------------------ Pesos ----------------------------------- */
  function renderPesos() {
    const w = pesosNormalizados();
    FATORES.forEach((k) => {
      const pct = fmt(w[k] * 100, 0) + "%";
      $("out-" + k).textContent = pct;
      $("fw-" + k).textContent = pct;
    });
    const padrao = FATORES.every((k) => Number(state.pesosBrutos[k]) === Number(state.pesosPadrao[k]));
    $("pesos-status").textContent = padrao
      ? "Pesos padrão ativos (30% tempo · 30% risco · 25% exposição · 15% reincidência)."
      : "Pesos personalizados ativos — os valores exibidos já estão normalizados para 100%.";
  }

  /* ------------------------------ Render geral ---------------------------- */
  function render() {
    const lista = pontosFiltrados();
    if (state.selecionado && !todosOsPontos().some((p) => p.id === state.selecionado)) state.selecionado = null;
    atualizarKpis(lista);
    atualizarMapa(lista);
    renderRanking(lista);
    renderDetalhe(lista);
    renderPesos();
    atualizarAvisoSimulacao();
  }

  function atualizarAvisoSimulacao() {
    const aviso = $("aviso-simulacao");
    const n = state.simulados.length;
    $("btn-resetar-simulacao").hidden = n === 0;
    if (!n) { aviso.hidden = true; return; }
    aviso.hidden = false;
    aviso.innerHTML = "<strong>Simulação local ativa:</strong> " + n + " ponto" + (n > 1 ? "s" : "") +
      " fictício" + (n > 1 ? "s" : "") + " adicionado" + (n > 1 ? "s" : "") +
      " e salvo" + (n > 1 ? "s" : "") + " apenas no <code>localStorage</code> deste navegador. Nenhuma denúncia real é enviada.";
  }

  function selecionar(id, opts) {
    opts = opts || {};
    state.selecionado = id;
    render();
    const p = todosOsPontos().find((x) => x.id === id);
    if (p && state.mapa && opts.origem !== "mapa") {
      state.mapa.panTo([p.lat, p.lng]);
    }
    if (p && state.marcadores[id] && opts.origem !== "mapa") state.marcadores[id].openPopup();
    if (opts.origem === "ranking" && window.matchMedia("(max-width: 1024px)").matches) {
      $("painel-detalhe").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  /* ------------------------------ Filtros --------------------------------- */
  function preencherFiltros() {
    const zonas = Array.from(new Set(state.base.bairros.map((b) => b.zona)));
    const selZona = $("filtro-zona");
    zonas.forEach((z) => selZona.add(new Option(z, z)));
    preencherBairros();
    const selSim = $("sim-bairro");
    state.base.bairros.forEach((b) => selSim.add(new Option(b.nome + " (" + b.zona + ")", b.nome)));
  }
  function preencherBairros() {
    const sel = $("filtro-bairro");
    const atual = state.filtros.bairro;
    sel.innerHTML = '<option value="">Todos os bairros</option>';
    state.base.bairros
      .filter((b) => !state.filtros.zona || b.zona === state.filtros.zona)
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .forEach((b) => sel.add(new Option(b.nome, b.nome)));
    if (Array.from(sel.options).some((o) => o.value === atual)) sel.value = atual;
    else { sel.value = ""; state.filtros.bairro = ""; }
  }

  /* ------------------------------ CSV ------------------------------------- */
  function csvCelula(v) {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function exportarCsv() {
    const lista = pontosFiltrados();
    if (!lista.length) { toast("Não há pontos no recorte atual para exportar."); return; }
    const w = pesosNormalizados();
    const cab = ["Posição", "ID", "Bairro", "Zona", "Referência aproximada", "Tipo de problema", "Dias em aberto",
      "Índice de risco da região (0-100)", "Proximidades", "Reincidência", "Faixa horária crítica", "Status (fictício)",
      "Fator tempo (0-100)", "Fator exposição (0-100)", "Fator reincidência (0-100)",
      "Peso tempo (%)", "Peso risco (%)", "Peso exposição (%)", "Peso reincidência (%)",
      "Score de risco (0-100)", "Nível de urgência", "Origem"];
    const linhas = lista.map((p, i) => [
      i + 1, p.id, p.bairro, p.zona, p.referencia, p.tipo, p.diasEmAberto,
      p.indiceRiscoRegiao, (p.proximidades || []).join(" | "), p.reincidencia, p.faixaHorariaCritica, p.status,
      fmt(p.calc.fatores.tempo), fmt(p.calc.fatores.exposicao), fmt(p.calc.fatores.reincidencia),
      fmt(w.tempo * 100, 0), fmt(w.risco * 100, 0), fmt(w.exposicao * 100, 0), fmt(w.reincidencia * 100, 0),
      fmt(p.calc.score), ROTULO_NIVEL[p.calc.nivel],
      p.simulado ? "Simulado (demo local, fictício)" : "Base fictícia de demonstração"
    ]);
    const csv = "\uFEFF" + [cab].concat(linhas).map((l) => l.map(csvCelula).join(";")).join("\r\n") + "\r\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const d = new Date();
    const data = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    a.href = url;
    a.download = "ranking-pontos-cegos-rj-" + data + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("CSV exportado com " + lista.length + " ponto(s) do recorte atual (dados fictícios).");
  }

  /* ------------------------------ Simulação ------------------------------- */
  let focoAnterior = null;
  function abrirModal() {
    focoAnterior = document.activeElement;
    $("modal-simulacao").hidden = false;
    atualizarPreviewSimulacao();
    $("sim-bairro").focus();
  }
  function fecharModal() {
    $("modal-simulacao").hidden = true;
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }
  function dadosFormulario() {
    const bairroNome = $("sim-bairro").value;
    const bairro = state.base.bairros.find((b) => b.nome === bairroNome) || state.base.bairros[0];
    const proximidades = Array.from(document.querySelectorAll('#form-simulacao input[name="prox"]:checked')).map((i) => i.value);
    return {
      bairro,
      tipo: $("sim-tipo").value,
      diasEmAberto: Number($("sim-dias").value),
      reincidencia: Number($("sim-reincidencia").value),
      proximidades,
      faixaHorariaCritica: $("sim-faixa").value
    };
  }
  function atualizarPreviewSimulacao() {
    $("sim-dias-out").textContent = $("sim-dias").value;
    const d = dadosFormulario();
    const fake = {
      diasEmAberto: d.diasEmAberto,
      indiceRiscoRegiao: d.bairro.indiceRiscoBase,
      proximidades: d.proximidades,
      reincidencia: d.reincidencia
    };
    const c = calcular(fake);
    $("sim-preview").innerHTML = "Prévia com os pesos atuais: Score <b>" + fmt(c.score) + "</b> · nível <b>" + ROTULO_NIVEL[c.nivel] +
      "</b>. O índice de risco da região (" + d.bairro.indiceRiscoBase + "/100) é o valor-base fictício do bairro escolhido.";
  }
  function proximoIdSimulado() {
    const nums = state.simulados.map((p) => Number(String(p.id).replace(/\D/g, "")) || 0);
    const n = (nums.length ? Math.max.apply(null, nums) : 0) + 1;
    return "SIM-" + String(n).padStart(2, "0");
  }
  function adicionarSimulado(ev) {
    ev.preventDefault();
    const d = dadosFormulario();
    const jitter = () => (Math.random() - 0.5) * 0.006;
    const ponto = {
      id: proximoIdSimulado(),
      bairro: d.bairro.nome,
      zona: d.bairro.zona,
      referencia: "Ponto hipotético simulado na região de " + d.bairro.nome + " (demo local)",
      lat: Math.round((d.bairro.lat + jitter()) * 1e5) / 1e5,
      lng: Math.round((d.bairro.lng + jitter()) * 1e5) / 1e5,
      tipo: d.tipo,
      diasEmAberto: d.diasEmAberto,
      indiceRiscoRegiao: d.bairro.indiceRiscoBase,
      proximidades: d.proximidades,
      reincidencia: d.reincidencia,
      faixaHorariaCritica: d.faixaHorariaCritica,
      status: "Simulado (fictício)",
      simulado: true
    };
    state.simulados.push(ponto);
    salvarSimulados();
    fecharModal();
    // garante que o novo ponto apareça mesmo com filtros ativos
    state.filtros = { zona: "", bairro: "", nivel: "", busca: "" };
    $("filtro-zona").value = ""; preencherBairros(); $("filtro-bairro").value = "";
    $("filtro-nivel").value = ""; $("filtro-busca").value = "";
    selecionar(ponto.id, { origem: "simulacao" });
    toast(ponto.id + " adicionado à simulação local (fictício).");
  }
  function resetarSimulacao() {
    state.simulados = [];
    salvarSimulados();
    if (state.selecionado && String(state.selecionado).startsWith("SIM-")) state.selecionado = null;
    render();
    toast("Simulação resetada: voltou à base inicial de " + state.base.pontos.length + " pontos fictícios.");
  }

  /* ------------------------------ Eventos --------------------------------- */
  function ligarEventos() {
    $("filtro-zona").addEventListener("change", (e) => { state.filtros.zona = e.target.value; preencherBairros(); render(); });
    $("filtro-bairro").addEventListener("change", (e) => { state.filtros.bairro = e.target.value; render(); });
    $("filtro-nivel").addEventListener("change", (e) => { state.filtros.nivel = e.target.value; render(); });
    $("filtro-busca").addEventListener("input", (e) => { state.filtros.busca = e.target.value; render(); });
    $("btn-limpar-filtros").addEventListener("click", () => {
      state.filtros = { zona: "", bairro: "", nivel: "", busca: "" };
      $("filtro-zona").value = ""; preencherBairros(); $("filtro-bairro").value = "";
      $("filtro-nivel").value = ""; $("filtro-busca").value = "";
      render();
    });

    FATORES.forEach((k) => {
      $("peso-" + k).addEventListener("input", (e) => { state.pesosBrutos[k] = Number(e.target.value); render(); });
    });
    $("btn-restaurar-pesos").addEventListener("click", () => {
      FATORES.forEach((k) => { state.pesosBrutos[k] = state.pesosPadrao[k]; $("peso-" + k).value = state.pesosPadrao[k]; });
      render();
      toast("Pesos padrão restaurados.");
    });

    const corpo = $("ranking-body");
    corpo.addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-id]");
      if (tr) selecionar(tr.dataset.id, { origem: "ranking" });
    });
    corpo.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const tr = e.target.closest("tr[data-id]");
      if (tr) { e.preventDefault(); selecionar(tr.dataset.id, { origem: "ranking" }); }
    });
    $("btn-alternar-ranking").addEventListener("click", () => { state.mostrarTodos = !state.mostrarTodos; render(); });
    $("btn-exportar-csv").addEventListener("click", exportarCsv);

    $("btn-abrir-simulacao").addEventListener("click", abrirModal);
    $("btn-resetar-simulacao").addEventListener("click", resetarSimulacao);
    $("btn-fechar-modal").addEventListener("click", fecharModal);
    $("btn-cancelar-modal").addEventListener("click", fecharModal);
    $("modal-simulacao").addEventListener("click", (e) => { if (e.target === $("modal-simulacao")) fecharModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("modal-simulacao").hidden) fecharModal(); });
    $("form-simulacao").addEventListener("input", atualizarPreviewSimulacao);
    $("form-simulacao").addEventListener("submit", adicionarSimulado);
  }

  /* ------------------------------ Início ---------------------------------- */
  async function iniciar() {
    try {
      const resp = await fetch(DATA_URL, { cache: "no-cache" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      state.base = await resp.json();
    } catch (e) {
      const erro = $("erro-carregamento");
      erro.hidden = false;
      erro.innerHTML = "<strong>Não foi possível carregar <code>data/pontos-cegos.json</code>.</strong> " +
        "Se você abriu o arquivo <code>index.html</code> direto do disco (file://), alguns navegadores bloqueiam a leitura do JSON. " +
        "Sirva a pasta por HTTP, por exemplo com <code>python3 -m http.server 8000</code>, ou acesse a versão publicada na HostGator.";
      return;
    }
    if (state.base.pesosPadrao) state.pesosPadrao = Object.assign({}, state.base.pesosPadrao);
    state.pesosBrutos = Object.assign({}, state.pesosPadrao);
    FATORES.forEach((k) => { $("peso-" + k).value = state.pesosPadrao[k]; });
    if (state.base.normalizacao) state.norm = Object.assign(state.norm, state.base.normalizacao);
    state.simulados = carregarSimulados();

    preencherFiltros();
    iniciarMapa();
    ligarEventos();
    render();
    if (!state.selecionado) {
      const lista = pontosFiltrados();
      if (lista.length) { state.selecionado = lista[0].id; render(); }
    }
  }

  document.addEventListener("DOMContentLoaded", iniciar);

  // Exposto apenas para verificação/testes locais.
  window.MapaPontosCegos = { state, calcular, pontosFiltrados, pesosNormalizados };
})();
