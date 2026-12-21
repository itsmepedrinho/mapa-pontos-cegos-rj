import { FATORES } from "./score.js";

const STORAGE_KEY = "mapaPontosCegosRJ.simulacao.v1";
const objeto = (valor) => valor !== null && typeof valor === "object" && !Array.isArray(valor);
const texto = (valor) => typeof valor === "string" && valor.trim().length > 0 && valor.length <= 300;
const faixa = (valor, min, max) => Number.isFinite(valor) && valor >= min && valor <= max;
const inteiro = (valor, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(valor) && faixa(valor, min, max);
const coordenadasRJ = ({ lat, lng }) => faixa(lat, -23.10, -22.72) && faixa(lng, -43.80, -43.10);
const unicos = (lista) => new Set(lista).size === lista.length;

function pontoValido(p, bairros, pesosProximidade, simulado) {
  if (!objeto(p) || p.simulado !== simulado || typeof p.id !== "string" ||
    !(simulado ? /^SIM-[0-9]{2,}$/ : /^PC-[0-9]{2,}$/).test(p.id) ||
    (simulado && !inteiro(Number(p.id.slice(4)), 1, Number.MAX_SAFE_INTEGER - 1))) return false;
  return bairros.some((b) => b.nome === p.bairro && b.zona === p.zona) && coordenadasRJ(p) &&
    [p.referencia, p.tipo, p.faixaHorariaCritica, p.status].every(texto) &&
    inteiro(p.diasEmAberto, 0, simulado ? 180 : undefined) && faixa(p.indiceRiscoRegiao, 0, 100) &&
    inteiro(p.reincidencia, 0, simulado ? 5 : undefined) && Array.isArray(p.proximidades) &&
    p.proximidades.every((k) => texto(k) && Object.hasOwn(pesosProximidade, k)) && unicos(p.proximidades);
}

export function validarBase(base) {
  if (!objeto(base)) return false;
  const { pesosPadrao, normalizacao, bairros, pontos, meta } = base;
  if (!objeto(meta) || !texto(meta.titulo) || typeof meta.aviso !== "string" || !meta.aviso.trim() ||
    !objeto(pesosPadrao) || !FATORES.every((k) => Object.hasOwn(pesosPadrao, k) && inteiro(pesosPadrao[k], 0, 100)) ||
    !FATORES.some((k) => pesosPadrao[k] > 0) || !objeto(normalizacao) ||
    !inteiro(normalizacao.diasReferencia, 1) || !inteiro(normalizacao.reincidenciaReferencia, 1)) return false;
  const { pesosProximidade, proximidadePadrao } = normalizacao;
  return objeto(pesosProximidade) && Object.entries(pesosProximidade).every(([k, peso]) => texto(k) && faixa(peso, 0, 100)) &&
    texto(proximidadePadrao) && Object.hasOwn(pesosProximidade, proximidadePadrao) &&
    Array.isArray(bairros) && bairros.length > 0 && bairros.every((b) => objeto(b) &&
      texto(b.nome) && texto(b.zona) && coordenadasRJ(b) && faixa(b.indiceRiscoBase, 0, 100)) &&
    unicos(bairros.map((b) => b.nome)) &&
    Array.isArray(pontos) && pontos.length > 0 && pontos.length === meta.totalPontos &&
    pontos.every((p) => pontoValido(p, bairros, pesosProximidade, false)) && unicos(pontos.map((p) => p.id));
}

export async function carregarBase() {
  const resposta = await fetch("data/pontos-cegos.json", { cache: "no-cache" });
  if (!resposta.ok) throw new Error("HTTP " + resposta.status);
  const base = await resposta.json();
  if (!validarBase(base)) throw new Error("Base de demonstração inválida");
  return base;
}

export function validarSimulados(lista, base) {
  if (!Array.isArray(lista)) return [];
  const ids = new Set(base.pontos.map((p) => p.id));
  const zonasPorBairro = new Map(base.bairros.map((b) => [b.nome, b.zona]));
  const validos = [];
  for (const p of lista) {
    if (!objeto(p) || !texto(p.zona) || !zonasPorBairro.has(p.bairro)) continue;
    const ponto = { ...p, zona: zonasPorBairro.get(p.bairro) };
    if (!pontoValido(ponto, base.bairros, base.normalizacao.pesosProximidade, true) || ids.has(ponto.id)) continue;
    ids.add(ponto.id);
    validos.push(ponto);
  }
  return validos;
}

export function carregarSimulados(base) {
  try {
    const bruto = localStorage.getItem(STORAGE_KEY);
    return validarSimulados(JSON.parse(bruto), base);
  } catch {
    return [];
  }
}

export function salvarSimulados(lista) {
  try {
    if (lista.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    else localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export const normalizarBusca = (texto) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
