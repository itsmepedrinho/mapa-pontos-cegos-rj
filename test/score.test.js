import assert from "node:assert/strict";
import { test } from "node:test";
import { calcular, pesosNormalizados } from "../score.js";

const normalizacao = {
  diasReferencia: 90, reincidenciaReferencia: 5, pesosProximidade: { estação: 70, escola: 40 }
};
const ponto = { diasEmAberto: 45, indiceRiscoRegiao: 60, proximidades: ["estação", "escola"], reincidencia: 6 };

test("normaliza pesos e usa pesos iguais quando todos são zero", () => {
  assert.deepEqual(pesosNormalizados({ tempo: 6, risco: 2, exposicao: 1, reincidencia: 1 }),
    { tempo: .6, risco: .2, exposicao: .1, reincidencia: .1 });
  assert.deepEqual(pesosNormalizados({ tempo: 0, risco: 0, exposicao: 0, reincidencia: 0 }),
    { tempo: .25, risco: .25, exposicao: .25, reincidencia: .25 });
});

test("calcula fatores e contribuições, limitando fatores ao máximo de 100", () => {
  const pesos = pesosNormalizados({ tempo: 30, risco: 30, exposicao: 25, reincidencia: 15 });
  const resultado = calcular(ponto, pesos, normalizacao);
  assert.deepEqual(resultado.fatores, { tempo: 50, risco: 60, exposicao: 100, reincidencia: 100 });
  assert.deepEqual(resultado.contrib, { tempo: 15, risco: 18, exposicao: 25, reincidencia: 15 });
  assert.equal(resultado.score, 73);
  assert.equal(resultado.nivel, "alto");
});

test("o nível corresponde ao valor exibido nas duas fronteiras", () => {
  const pesos = pesosNormalizados({ tempo: 0, risco: 1, exposicao: 0, reincidencia: 0 });
  for (const [entrada, exibido, nivel] of [[74.98, 75, "critico"], [74.94, 74.9, "alto"], [49.98, 50, "alto"], [49.94, 49.9, "moderado"]]) {
    const resultado = calcular({ ...ponto, indiceRiscoRegiao: entrada }, pesos, normalizacao);
    assert.equal(resultado.exibido, exibido);
    assert.equal(resultado.nivel, nivel);
  }
});

test("usa só chaves próprias dos pesos de proximidade", () => {
  const pesos = pesosNormalizados({ tempo: 0, risco: 0, exposicao: 1, reincidencia: 0 });
  assert.equal(calcular({ ...ponto, proximidades: ["constructor", "estação"] }, pesos, normalizacao).score, 70);
});
