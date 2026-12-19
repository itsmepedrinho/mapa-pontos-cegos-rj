# Mapa de Pontos Cegos RJ — Zeladoria Priorizada por Risco

**Hackathon de Natal — Papo de Dev RJ · 2026**  
**Tema:** Segurança Pública  
**Participante:** Pedro Henrique Lemos Ferreira  
**Área de atuação:** Analista de Sistemas Júnior / Desenvolvimento de Software (.NET / Web)  
**Formato da entrega:** Aplicação web estática (site publicado na HostGator)  
**Pitch:** descritivo no documento complementar  
**Perfil para divulgação em caso de premiação:** [INSERIR LINK DO PERFIL]

## Sobre o projeto

Poste apagado, passarela sem luz e ponto de ônibus isolado aumentam a sensação de insegurança de quem circula a pé, principalmente à noite, no caminho entre estações de trem, metrô ou pontos de ônibus e casa. Os pedidos de manutenção de iluminação pública no Rio de Janeiro são feitos pela Central de Atendimento 1746 (conforme a referência B4), mas uma fila de chamados não mostra, por si só, quais pontos estão em locais de maior circulação noturna ou de maior contexto de risco.

O **Mapa de Pontos Cegos RJ** propõe um olhar diferente: usar a **zeladoria urbana como ferramenta de prevenção** e priorizar a manutenção pelo **risco de exposição** de cada ponto, e não apenas pela ordem de chegada. A entrega é um site estático com mapa interativo do Rio de Janeiro, um **Score de Risco transparente (0 a 100)**, um simulador de pesos, ranking priorizado exportável em CSV e uma simulação local de ponto fictício. Todo o conteúdo exibido é **fictício** e identificado como tal.

**Público:** equipes de zeladoria e iluminação pública, gestores municipais e moradores ou coletivos que acompanham a manutenção do seu bairro.

## Acesso à entrega

**Aplicação publicada na HostGator:** [INSERIR LINK NA HOSTGATOR]

**Código-fonte:** https://github.com/itsmepedrinho/mapa-pontos-cegos-rj

## Versão entregue

**Identificação da versão:** [INSERIR LINK DO COMMIT]

Esta é a versão que acompanha o primeiro e-mail de submissão. Ela corresponde à aplicação publicada na HostGator e aos materiais apresentados. A entrega será preservada após o envio e o repositório será mantido acessível à organização de 21 a 25/12/2026, inclusive.

## Funcionalidades e resultados

- **Aviso de demonstração** fixo no topo: "Demonstração com dados fictícios • Nenhum dado pessoal ou denúncia real é coletado".
- **Indicadores (KPIs)** que se atualizam conforme filtros, pesos e simulação: pontos no recorte, pontos críticos (Score ≥ 75), tempo médio sem iluminação (dias) e impacto estimado ao priorizar o Top 5 (parcela do score acumulado concentrada nos 5 primeiros pontos).
- **Mapa interativo do Rio de Janeiro** (Leaflet + mapa base CARTO/OpenStreetMap) com 24 pontos fictícios em bairros reais, com marcadores coloridos por nível: **Crítico** (vermelho, ≥ 75), **Alto** (âmbar, 50–74) e **Moderado** (verde, < 50).
- **Painel de detalhamento** aberto ao clicar em um marcador ou em uma linha do ranking, mostrando cada fator, seu valor de 0 a 100, o peso aplicado e a contribuição para o score, além de tipo de problema, faixa horária crítica, proximidades, dias em aberto e status fictício.
- **Simulador de pesos do Score**: 4 controles deslizantes (tempo sem manutenção, risco da região, exposição/fluxo noturno e reincidência), com normalização automática para somar 100% e botão "Restaurar pesos padrão". Mapa, KPIs e ranking recalculam na hora.
- **Ranking "Top prioridades para manutenção"** (Top 10, com opção de mostrar todos), com filtros por zona, bairro e nível de urgência e busca por texto.
- **Exportar ranking (CSV)**: baixa o recorte atual na ordem priorizada, em UTF-8 com BOM e separador ponto e vírgula, para abrir corretamente no Excel em português.
- **Simular ponto cego (demo local)**: formulário explicitamente rotulado como simulação fictícia salva apenas no `localStorage` do navegador, sem envio a servidor. Botão "Resetar simulação" volta à base inicial de 24 pontos.
- **Seção "Metodologia, privacidade e limitações"** na própria página, com a fórmula, a separação entre observação, hipótese e conclusão, os cuidados de privacidade e os indicadores sugeridos de impacto.

## Tecnologias utilizadas

- HTML5, CSS3 e JavaScript puro (sem framework, sem etapa de build e sem backend).
- [Leaflet 1.9.4](https://leafletjs.com/) via CDN, com verificação de integridade (SRI), para o mapa interativo (conforme a referência B7).
- Mapas base CARTO "dark_all" com dados © OpenStreetMap.
- Fonte Inter (Google Fonts), com fallback `system-ui`.
- `localStorage` do navegador para a simulação local.
- Hospedagem: HostGator (arquivos estáticos em `public_html/`).

## Como executar e testar

**Online:** acesse [INSERIR LINK NA HOSTGATOR].

**Localmente:**

1. Baixe ou clone o repositório: `git clone https://github.com/itsmepedrinho/mapa-pontos-cegos-rj.git`.
2. Entre na pasta do projeto: `cd mapa-pontos-cegos-rj`.
3. Sirva a pasta por HTTP (não é necessário instalar nada além do Python 3): `python3 -m http.server 8000`.
4. Abra `http://localhost:8000` no navegador.

Observação: abrir o `index.html` diretamente pelo disco (`file://`) pode impedir a leitura do arquivo JSON em alguns navegadores. Por isso, use um servidor HTTP local ou a versão publicada. É necessária conexão com a internet para carregar o Leaflet, o mapa base e a fonte.

**Publicação na HostGator:** envie `index.html`, `styles.css`, `app.js` e a pasta `data/` (com `pontos-cegos.json`) para `public_html/` (ou para a subpasta desejada), mantendo essa estrutura.

## Percurso para avaliação

1. Abra a aplicação e confira o aviso de **demonstração com dados fictícios** no topo e os quatro indicadores.
2. Clique em um marcador do mapa ou em uma linha do ranking: o painel **Detalhamento do score** mostra como o valor foi calculado.
3. Em **Simulador de pesos**, mova um controle (por exemplo, "Tempo sem manutenção" para 100 e os demais para 0) e observe mapa, indicadores e ranking recalcularem; depois clique em **Restaurar pesos padrão**.
4. Use os filtros (por exemplo, Zona = Zona Oeste) e clique em **Exportar ranking (CSV)** para baixar a lista priorizada.
5. Clique em **Simular ponto cego (demo local)**, adicione um ponto hipotético e veja-o entrar no mapa e no ranking; depois clique em **Resetar simulação**.
6. Leia a seção **Metodologia, privacidade e limitações** no fim da página.

Todos os pontos, valores e status exibidos são **fictícios**, criados para a demonstração. Não há resultados baseados em dados públicos carregados na aplicação; as fontes públicas citadas fundamentam apenas o contexto do problema e a proposta de evolução.

## Configuração e variáveis de ambiente

Não há variáveis de ambiente, chaves de API, credenciais ou configuração de servidor. Basta publicar os arquivos estáticos.

## Organização do projeto

```text
README.md                      Apresentação do projeto
index.html                     Página principal da aplicação
styles.css                     Estilos (tema escuro, layout responsivo)
app.js                         Lógica: score, mapa, filtros, ranking, CSV e simulação
data/
  pontos-cegos.json            Base fictícia com 24 pontos, bairros e parâmetros do score
docs/
  perguntas-projeto.md         Respostas às quatro perguntas e bibliografia
  email-submissao-rascunho.md  Rascunho do e-mail de submissão
  imagens/                     Prints do pitch (opcional)
.gitignore
```

## Documentação complementar

Consulte o documento de [entendimento do projeto](docs/perguntas-projeto.md), com as respostas às quatro perguntas obrigatórias (motivação, impacto social, funcionamento e pitch), além da bibliografia com as fontes que fundamentam as informações apresentadas.

## Limitações e próximos passos

**Limitações atuais:**

- Todos os dados são fictícios; a aplicação não consulta bases reais do 1746 ou do ISP.
- Os pesos padrão e os limites de saturação (90 dias e 5 reincidências) são escolhas de projeto para a demonstração, não parâmetros oficiais.
- O índice contextual de risco da região é sintético, inspirado na ideia de manchas agregadas de ocorrências.
- O ranking é uma sugestão de priorização e não substitui vistoria técnica nem critérios oficiais.

**Próximos passos (ideias futuras, não implementadas):**

- Substituir a base fictícia por dados públicos agregados: chamados do 1746 publicados no Data.Rio (conforme a referência B3) e estatísticas agregadas do ISP por CISP/AISP (conforme as referências B1 e B2), após conferir campos e remover qualquer dado pessoal.
- Calibrar pesos e limites com equipes de zeladoria.
- Permitir recortes por faixa de horário e exportar relatórios por região.
