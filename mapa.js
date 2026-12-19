import { ROTULO_NIVEL } from "./score.js";
import { $, esc, fmt } from "./ui.js";

function iconeMarcador(L, p, posicao, ativo) {
  const selecionado = ativo ? " marker-selected" : "";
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
    '<div class="popup-meta">#' + posicao + " no ranking · Score " + fmt(p.calc.exibido) + " · " + ROTULO_NIVEL[p.calc.nivel] + "</div>";
}

export function iniciarMapa(selecionar) {
  const L = window.L;
  if (!L) {
    const msg = document.createElement("p");
    msg.className = "empty-state";
    msg.textContent = "Não foi possível carregar o mapa. Verifique a conexão. O ranking e os indicadores continuam disponíveis.";
    $("map").append(msg);
    return null;
  }

  const mapa = L.map("map", { scrollWheelZoom: false }).setView([-22.9068, -43.35], 11);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);
  const camada = L.layerGroup().addTo(mapa);
  const marcadores = Object.create(null);

  function atualizar(lista, selecionado) {
    const visiveis = new Set(lista.map((p) => p.id));
    for (const id of Object.keys(marcadores)) {
      if (!visiveis.has(id)) {
        camada.removeLayer(marcadores[id].marker);
        delete marcadores[id];
      }
    }
    lista.forEach((p, i) => {
      const posicao = i + 1;
      const ativo = selecionado === p.id;
      const icone = [posicao, ativo, p.calc.nivel, p.simulado].join(":");
      const popup = popupHtml(p, posicao);
      if (!Object.hasOwn(marcadores, p.id)) {
        const marker = L.marker([p.lat, p.lng], {
          icon: iconeMarcador(L, p, posicao, ativo),
          title: p.id
        }).bindPopup(popup).addTo(camada);
        marker.on("click", () => selecionar(p.id, "mapa"));
        marcadores[p.id] = { marker, icone, popup };
      } else {
        const atual = marcadores[p.id];
        if (atual.icone !== icone) {
          atual.marker.setIcon(iconeMarcador(L, p, posicao, ativo));
          atual.icone = icone;
        }
        if (atual.popup !== popup) {
          atual.marker.setPopupContent(popup);
          atual.popup = popup;
        }
      }
    });
  }

  function destacar(p) {
    if (!Object.hasOwn(marcadores, p.id)) return;
    mapa.panTo([p.lat, p.lng]);
    marcadores[p.id].marker.openPopup();
  }

  return { atualizar, destacar };
}
