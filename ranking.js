import { FATORES, ROTULO_NIVEL } from "./score.js";
import { $, esc, fmt, NOMES_FATORES } from "./ui.js";

export function renderDetalhe(lista, selecionado, norm) {
  const alvo = $("detalhe-conteudo");
  const p = lista.find((x) => x.id === selecionado);
  if (!p) {
    alvo.innerHTML = '<p class="empty-state">Selecione um ponto no mapa ou no ranking para ver a composição do Score de Risco.</p>';
    return;
  }
  const c = p.calc;
  const posicao = lista.findIndex((x) => x.id === p.id);

  const fatoresHtml = FATORES.map((k) => {
    const valor = c.fatores[k];
    const peso = c.pesos[k] * 100;
    let nota = "";
    if (k === "tempo") nota = p.diasEmAberto + " dias em aberto (referência: " + norm.diasReferencia + " dias = 100)";
    if (k === "risco") nota = "índice sintético " + p.indiceRiscoRegiao + "/100 para a região de " + p.bairro;
    if (k === "exposicao") nota = (p.proximidades && p.proximidades.length) ? "próximo de: " + p.proximidades.join(", ") : "sem proximidade relevante registrada";
    if (k === "reincidencia") nota = p.reincidencia + " chamado(s) repetido(s) (referência: " + norm.reincidenciaReferencia + " = 100)";
    return '<div class="factor">' +
      '<div class="factor-head"><span>' + NOMES_FATORES[k] + '</span><span>' + fmt(valor, 0) + "/100 × " + fmt(peso, 0) + "% = <b>" + fmt(c.contrib[k]) + "</b></span></div>" +
      '<div class="bar bar-' + k + '"><span></span></div>' +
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
      '<div class="score-badge"><span class="score-num score-' + c.nivel + '">' + fmt(c.exibido) + '</span><span class="score-max">de 100</span>' +
        '<span class="badge badge-' + c.nivel + '">' + ROTULO_NIVEL[c.nivel] + "</span></div>" +
    "</div>" +
    '<dl class="detail-meta">' +
      "<div><dt>Posição no recorte</dt><dd>#" + (posicao + 1) + " de " + lista.length + "</dd></div>" +
      "<div><dt>Zona</dt><dd>" + esc(p.zona) + "</dd></div>" +
      "<div><dt>Dias em aberto</dt><dd>" + esc(p.diasEmAberto) + " dias</dd></div>" +
      "<div><dt>Faixa horária crítica</dt><dd>" + esc(p.faixaHorariaCritica) + "</dd></div>" +
      "<div><dt>Proximidades</dt><dd>" + esc((p.proximidades && p.proximidades.length) ? p.proximidades.join(", ") : "—") + "</dd></div>" +
      "<div><dt>Status (fictício)</dt><dd>" + esc(p.status) + "</dd></div>" +
    "</dl>" +
    '<div class="factors"><h3>Composição do score</h3>' + fatoresHtml + "</div>" +
    '<p class="detail-sum">Score = ' + soma + " = <b>" + fmt(c.exibido) + "</b>. Dados fictícios de demonstração.</p>";
  alvo.querySelectorAll(".bar span").forEach((barra, i) => { barra.style.width = c.fatores[FATORES[i]] + "%"; });
}

export function renderRanking(lista, { mostrarTodos, selecionado }) {
  const corpo = $("ranking-body");
  const visiveis = mostrarTodos ? lista : lista.slice(0, 10);
  corpo.innerHTML = visiveis.map((p, i) =>
    '<tr data-id="' + esc(p.id) + '" class="' + (selecionado === p.id ? "selected" : "") + '">' +
      '<td><span class="rank-pos">' + (i + 1) + "</span></td>" +
      '<td><button type="button" class="rank-point" aria-label="Ver detalhes de ' + esc(p.id) + '" aria-controls="painel-detalhe">' + esc(p.id) + "</button>" +
      (p.simulado ? '<span class="badge badge-simulado">Simulado</span>' : "") + '<span class="cell-sub">' + esc(p.referencia) + "</span></td>" +
      "<td>" + esc(p.bairro) + '<span class="cell-sub">' + esc(p.zona) + "</span></td>" +
      "<td>" + esc(p.tipo) + "</td>" +
      '<td class="num">' + esc(p.diasEmAberto) + "</td>" +
      '<td class="num score score-' + p.calc.nivel + '">' + fmt(p.calc.exibido) + "</td>" +
      '<td><span class="badge badge-' + p.calc.nivel + '">' + ROTULO_NIVEL[p.calc.nivel] + "</span></td>" +
    "</tr>"
  ).join("");
  $("ranking-vazio").hidden = lista.length > 0;
  $("ranking-sub").textContent = (mostrarTodos ? "Exibindo todos os " + lista.length + " pontos" : "Exibindo o Top " + Math.min(10, lista.length) + " de " + lista.length + " pontos") +
    " do recorte atual, ordenados pelo Score de Risco. O CSV exporta o recorte completo.";
  const btn = $("btn-alternar-ranking");
  btn.textContent = mostrarTodos ? "Mostrar só o Top 10" : "Mostrar todos";
  btn.setAttribute("aria-pressed", String(mostrarTodos));
  btn.hidden = lista.length <= 10;
}

export function csvCelula(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
export function exportarCsv(lista, w, toast) {
  if (!lista.length) { toast("Não há pontos no recorte atual para exportar."); return; }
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
    fmt(p.calc.exibido), ROTULO_NIVEL[p.calc.nivel],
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
