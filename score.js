export const FATORES = ["tempo", "risco", "exposicao", "reincidencia"];
export const ROTULO_NIVEL = { critico: "Crítico", alto: "Alto", moderado: "Moderado" };
export const limitar = (v, min, max) => Math.max(min, Math.min(max, v));

export function pesosNormalizados(pesos) {
  const soma = FATORES.reduce((s, k) => s + pesos[k], 0);
  return Object.fromEntries(FATORES.map((k) => [k, soma ? pesos[k] / soma : 1 / FATORES.length]));
}

export function calcular(ponto, pesos, normalizacao) {
  const { diasReferencia, reincidenciaReferencia, pesosProximidade } = normalizacao;
  const fatores = {
    tempo: limitar(ponto.diasEmAberto / diasReferencia * 100, 0, 100),
    risco: limitar(ponto.indiceRiscoRegiao, 0, 100),
    exposicao: limitar(ponto.proximidades.reduce((s, k) => s +
      (Object.hasOwn(pesosProximidade, k) ? pesosProximidade[k] : 0), 0), 0, 100),
    reincidencia: limitar(ponto.reincidencia / reincidenciaReferencia * 100, 0, 100)
  };
  const contrib = Object.fromEntries(FATORES.map((k) => [k, fatores[k] * pesos[k]]));
  const score = limitar(FATORES.reduce((s, k) => s + contrib[k], 0), 0, 100);
  const exibido = Math.round(score * 10) / 10;
  const nivel = exibido >= 75 ? "critico" : exibido >= 50 ? "alto" : "moderado";
  return { fatores, pesos, contrib, score, exibido, nivel };
}
