import { $, fmt } from "./ui.js";
import { ROTULO_NIVEL } from "./score.js";

export function iniciarSimulacao(base, calcular, adicionar) {
  const modal = $("modal-simulacao");
  const bairroSelect = $("sim-bairro");
  base.bairros.forEach((b) => bairroSelect.add(new Option(b.nome + " (" + b.zona + ")", b.nome)));
  for (const nome of Object.keys(base.normalizacao.pesosProximidade)) {
    const label = document.createElement("label");
    label.className = "check";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = "prox";
    input.value = nome;
    input.checked = nome === base.normalizacao.proximidadePadrao;
    label.append(input, nome);
    $("sim-proximidades").append(label);
  }

  function lerFormulario() {
    const bairro = base.bairros.find((b) => b.nome === bairroSelect.value);
    return {
      bairro,
      tipo: $("sim-tipo").value,
      diasEmAberto: Number($("sim-dias").value),
      reincidencia: Number($("sim-reincidencia").value),
      proximidades: [...modal.querySelectorAll('input[name="prox"]:checked')].map((i) => i.value),
      faixaHorariaCritica: $("sim-faixa").value
    };
  }

  function atualizarPrevia() {
    const { bairro, ...dados } = lerFormulario();
    $("sim-dias-out").textContent = dados.diasEmAberto;
    const indiceRiscoRegiao = bairro.indiceRiscoBase;
    const c = calcular({ ...dados, indiceRiscoRegiao });
    $("sim-preview").textContent = "Prévia com os pesos atuais: Score " + fmt(c.exibido) + " · nível " +
      ROTULO_NIVEL[c.nivel] + ". O índice de risco da região (" + indiceRiscoRegiao +
      "/100) é o valor-base fictício do bairro escolhido.";
  }

  $("btn-abrir-simulacao").addEventListener("click", () => {
    atualizarPrevia();
    modal.showModal();
  });
  for (const id of ["btn-fechar-modal", "btn-cancelar-modal"]) {
    $(id).addEventListener("click", () => modal.close());
  }
  modal.addEventListener("click", (e) => {
    if (e.target !== modal) return;
    const { left, right, top, bottom } = modal.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) modal.close();
  });
  modal.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const controles = modal.querySelectorAll("button:enabled, input:enabled, select:enabled");
    const primeiro = controles[0];
    const ultimo = controles[controles.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  });
  $("form-simulacao").addEventListener("input", atualizarPrevia);
  $("form-simulacao").addEventListener("submit", (e) => {
    e.preventDefault();
    const { bairro, ...dados } = lerFormulario();
    const aproximar = (valor) => Math.round((valor + (Math.random() - 0.5) * 0.006) * 1e5) / 1e5;
    modal.close();
    adicionar({
      ...dados,
      bairro: bairro.nome,
      zona: bairro.zona,
      referencia: "Ponto hipotético simulado na região de " + bairro.nome + " (demo local)",
      lat: aproximar(bairro.lat),
      lng: aproximar(bairro.lng),
      indiceRiscoRegiao: bairro.indiceRiscoBase,
      status: "Simulado (fictício)",
      simulado: true
    });
  });
}
