# Mapa de Pontos Cegos RJ

> Zeladoria urbana priorizada por risco de exposição — protótipo interativo criado para o **Hackathon de Natal Papo de Dev RJ 2026** (Tema: Segurança Pública).

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white)
![Licença MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-blue?style=flat-square)

**Demo online (HostGator):** [Acessar a demonstração](https://pedrohenriquelemosfe1796844861937.1330400.meusitehostgator.com.br/) · **Documentação e pitch:** [docs/perguntas-projeto.md](docs/perguntas-projeto.md)

![Mapa do Rio de Janeiro e detalhamento do score no desktop](docs/imagens/desktop.png)

![Ruas e marcadores do mapa do Rio no celular em modo retrato](docs/imagens/mobile-mapa.png)

![Tabela Top prioridades para manutenção com as sete colunas visíveis no celular em modo paisagem](docs/imagens/mobile-ranking.png)

*A tabela **Top prioridades para manutenção** está em modo paisagem para exibir todas as colunas. No modo retrato, role a tabela para os lados dentro do cartão para ver as demais colunas.*

---

## O problema e a proposta

Postes apagados, passarelas sem iluminação e pontos de ônibus isolados aumentam a exposição de quem circula a pé à noite, principalmente no trajeto entre estações de transporte público e casa. No Rio de Janeiro, os pedidos de manutenção de iluminação pública entram pela Central 1746 (conforme a referência B4), mas uma fila tradicional nem sempre destaca quais pontos ficam em áreas de maior circulação noturna ou maior vulnerabilidade.

O **Mapa de Pontos Cegos RJ** propõe priorizar a zeladoria pelo **Score de Risco (0 a 100)** em vez de apenas pela ordem de chegada — ajudando equipes de manutenção, gestores municipais e moradores a enxergar onde agir primeiro.

> **Aviso de dados:** todos os 24 pontos, valores e status exibidos na aplicação são **fictícios**, criados para demonstração. Nenhum dado pessoal ou denúncia real é coletado.

---

## Funcionalidades

- **Mapa interativo do Rio de Janeiro (`Leaflet`):** 24 pontos fictícios em 20 bairros reais, com marcadores coloridos pela urgência do score exibido (**Crítico** ≥ 75, **Alto** de 50 a menos de 75 e **Moderado** < 50).
- **Score de Risco transparente:** ao clicar em qualquer ponto no mapa ou no ranking, um painel detalha exatamente quanto cada fator pesou na nota final.
- **Simulador de pesos em tempo real:** 4 controles deslizantes (*tempo sem manutenção*, *risco contextual da região*, *exposição/fluxo noturno* e *reincidência*), normalizados automaticamente para 100%, que recalculam mapa, KPIs e ranking instantaneamente.
- **Ranking priorizado e exportação CSV:** filtros por zona, bairro, nível de urgência e busca por texto, além de download em **CSV UTF-8 com BOM** (`;`) pronto para abrir no Excel.
- **Simulação local:** formulário identificado como demonstração fictícia para testar a entrada de um novo ponto no mapa e no ranking, com opção de limpar a simulação.
- **Metodologia e privacidade na própria tela:** explica a fórmula, o uso de coordenadas aproximadas e as limitações do protótipo.

```mermaid
flowchart LR
    F["Tempo, risco contextual, exposição e reincidência"] --> N["Fatores na escala 0–100"]
    N --> S["Soma ponderada"]
    P["Pesos normalizados"] --> S
    S --> U["Score exibido e nível de urgência"]
```

---

## Como executar localmente

O projeto é **100% estático** (sem framework, sem build e sem variáveis de ambiente ou credenciais):

```bash
git clone https://github.com/itsmepedrinho/mapa-pontos-cegos-rj.git
cd mapa-pontos-cegos-rj
python3 -m http.server 8000
```

Depois, abra `http://localhost:8000` no navegador.

*(Use um servidor HTTP local em vez de abrir `index.html` por `file://`, para o navegador permitir a leitura do arquivo `data/pontos-cegos.json`.)*

### Testes

Com Node.js 22+, npm e Python 3:

```bash
npm ci
npm test
npx playwright install chromium
npm run test:browser
```

O GitHub Actions executa os testes de cálculo e validação da base e os testes de navegador. Não há etapa de build.

### Publicação na HostGator

Envie apenas `index.html`, `styles.css`, os módulos JavaScript da aplicação (`app.js`, `dados.js`, `mapa.js`, `ranking.js`, `score.js`, `simulacao.js` e `ui.js`), `data/` e `.htaccess`. Não publique `.git/`, `docs/` nem arquivos de teste; mantenha o e-mail pessoal fora do repositório público. Confira os cabeçalhos HTTP depois da publicação; o `.htaccess` requer `mod_headers` e permissão para a diretiva `Header`.

---

## Estrutura do repositório

```text
.
├── index.html                      # Interface principal
├── styles.css                      # Estilos (tema escuro responsivo)
├── app.js                          # Inicialização, estado e filtros
├── dados.js                        # Validação da base e armazenamento
├── mapa.js                         # Mapa Leaflet e reaproveitamento de marcadores
├── ranking.js                      # Ranking, painel de detalhe e CSV
├── score.js                        # Cálculo puro do score
├── simulacao.js                    # Modal e formulário de simulação
├── ui.js                           # Utilitários de interface
├── data/
│   └── pontos-cegos.json           # Base fictícia (24 pontos e parâmetros padrão)
├── docs/
│   ├── perguntas-projeto.md        # 4 perguntas obrigatórias, pitch e bibliografia (B1–B7)
│   └── imagens/                    # Capturas desktop e mobile
├── test/                           # Testes Node.js e Playwright
├── .github/workflows/testes.yml
├── .htaccess
├── .gitignore
├── LICENSE
└── README.md
```

---

## Tecnologias

- **HTML5, CSS3 e JavaScript puro**
- **[Leaflet 1.9.4](https://leafletjs.com/)** via CDN com SRI (referência B7) + [tiles padrão © OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)
- **Inter**, fonte do catálogo Google Fonts via Fontsource, com versão fixada e SRI no CSS
- **`localStorage`** para persistência local da simulação
- **HostGator** para hospedagem estática

### Uso de IA

O projeto contou com assistência do Devin (agente de IA da Cognition AI) na revisão e refatoração do código, nas melhorias de acessibilidade, nos testes, na documentação e na conferência das regras do Hackathon. Pedro Henrique Lemos Ferreira definiu a ideia, os dados fictícios e as prioridades do projeto, e revisou e aprovou as alterações.

---

## Limitações e próximos passos

**Limitações atuais:**
- Os dados são integralmente fictícios; o protótipo ainda não consome bases reais do 1746 ou do ISP.
- Os pesos padrão e limites de saturação (90 dias e 5 reincidências) são parâmetros iniciais de demonstração.
- O ranking serve como apoio à priorização e não substitui vistoria técnica em campo.

**Próximos passos/Melhorias futuras:**
- Integrar dados públicos agregados de chamados do 1746 via Data.Rio (referência B3) e estatísticas agregadas do ISP por CISP/AISP (referências B1 e B2), sem qualquer dado pessoal.
- Calibrar os pesos da fórmula em conjunto com equipes de zeladoria.
- Adicionar recortes por faixa horária e exportação de relatórios por região.

---

## Informações da submissão — Hackathon de Natal Papo de Dev RJ 2026

| Campo | Detalhe |
| --- | --- |
| **Participante** | Pedro Henrique Lemos Ferreira — Analista de Sistemas Júnior (.NET / Web) |
| **Tema / Formato** | Segurança Pública · Aplicação web estática publicada na HostGator |
| **Aplicação online** | [Acessar na HostGator](https://pedrohenriquelemosfe1796844861937.1330400.meusitehostgator.com.br/) |
| **Versão no repositório** | [Branch main](https://github.com/itsmepedrinho/mapa-pontos-cegos-rj/tree/main) *(registre o commit exato no e-mail de submissão)* |
| **Pitch** | Descritivo em [docs/perguntas-projeto.md](docs/perguntas-projeto.md) |
| **Perfil para divulgação** | `[INSERIR LINK DO PERFIL]` |

### Roteiro rápido para avaliação

1. Confira o aviso de **dados fictícios** no topo e os 4 indicadores dinâmicos.
2. Clique em qualquer ponto no mapa ou no ranking para ver o **detalhamento do Score de Risco**.
3. Ajuste os controles do **Simulador de pesos** (e depois clique em **Restaurar pesos padrão**).
4. Teste os filtros por zona/bairro e clique em **Exportar ranking (CSV)**.
5. Adicione um ponto em **Simular ponto cego (demo local)** e clique em **Limpar simulação**.
6. Consulte as respostas completas e a bibliografia (`B1–B7`) em [docs/perguntas-projeto.md](docs/perguntas-projeto.md).

## Licença

Código sob a [Licença MIT](LICENSE). Os tiles e a atribuição do mapa seguem os termos do provedor.
