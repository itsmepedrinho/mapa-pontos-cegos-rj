import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { normalizarBusca, validarBase, validarSimulados } from "../dados.js";
import { csvCelula } from "../ranking.js";

const base = JSON.parse(readFileSync(new URL("../data/pontos-cegos.json", import.meta.url), "utf8"));

test("o JSON do repositório contém um catálogo e pontos válidos", () => {
  assert.equal(validarBase(base), true);
});

test("a base tem 34 pontos em 30 bairros e mantém Santa Cruz apenas no catálogo", () => {
  assert.equal(base.pontos.length, 34);
  assert.equal(base.bairros.length, 31);
  const atendidos = new Set(base.pontos.map((p) => p.bairro));
  assert.equal(atendidos.size, 30);
  assert.deepEqual(base.bairros.filter((b) => !atendidos.has(b.nome)).map((b) => b.nome), ["Santa Cruz"]);
});

test("rejeita base vazia, IDs duplicados, campos ausentes e coordenadas fora do Rio", () => {
  assert.equal(validarBase(null), false);
  assert.equal(validarBase({ ...base, pontos: [], meta: { ...base.meta, totalPontos: 0 } }), false);
  const [primeiro, segundo, ...resto] = base.pontos;
  for (const invalido of [{ ...primeiro, id: segundo.id }, { ...primeiro, status: undefined }, { ...primeiro, lat: 0 }]) {
    assert.equal(validarBase({ ...base, pontos: [invalido, segundo, ...resto] }), false);
  }
});

test("ignora simulações malformadas sem descartar os demais pontos válidos", () => {
  const valido = { ...base.pontos[0], id: "SIM-01", simulado: true };
  for (const campos of [
    { diasEmAberto: "74" }, { diasEmAberto: 181 }, { reincidencia: -1 }, { indiceRiscoRegiao: 101 },
    { lat: 0 }, { proximidades: ["constructor"] }, { proximidades: [null] },
    { bairro: "Desconhecido" }, { id: base.pontos[0].id }, { simulado: false }, { zona: null }
  ]) {
    assert.deepEqual(validarSimulados([{ ...valido, ...campos }, valido], base), [valido]);
  }
  assert.deepEqual(validarSimulados([valido, valido], base), [valido]);
  assert.deepEqual(validarSimulados({}, base), []);
});

test("mantém simulações de Jacarepaguá salvas com a zona anterior", () => {
  const ponto = base.pontos.find((p) => p.id === "PC-23");
  assert.equal(ponto.bairro, "Jacarepaguá");
  assert.equal(ponto.zona, "Zona Sudoeste");
  const simulado = { ...ponto, id: "SIM-01", simulado: true };
  assert.deepEqual(validarSimulados([{ ...simulado, zona: "Zona Oeste" }], base), [simulado]);
});

test("normaliza diacríticos e protege células CSV", () => {
  assert.equal(normalizarBusca("Méier"), "meier");
  for (const prefixo of ["=", "+", "-", "@", "\t", "\r", "\n"]) assert.equal(csvCelula(prefixo + "valor"), '"' + "'" + prefixo + 'valor"');
  assert.equal(csvCelula('texto com "aspas"'), '"texto com ""aspas"""');
});
