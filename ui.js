export const $ = (id) => document.getElementById(id);

export function esc(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

export function fmt(n, casas = 1) {
  return Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

export const NOMES_FATORES = {
  tempo: "Tempo sem manutenção / iluminação",
  risco: "Índice contextual de risco da região",
  exposicao: "Exposição / fluxo noturno",
  reincidencia: "Reincidência de chamados"
};
