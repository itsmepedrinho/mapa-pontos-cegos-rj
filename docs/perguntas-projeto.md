# Entendimento do projeto — Mapa de Pontos Cegos RJ — Zeladoria Priorizada por Risco

[← Apresentação do projeto](../README.md)

## 1. O que me motivou a fazer esse projeto?

Escolhi um problema de Segurança Pública que passa por algo aparentemente simples: **a manutenção da cidade**. Poste apagado, passarela escura, ponto de ônibus isolado ou terreno sem visibilidade mudam a experiência de quem caminha à noite, principalmente no trecho entre a estação de trem, metrô ou ponto de ônibus e casa.

A motivação vem da observação do dia a dia de quem depende do transporte público no Rio de Janeiro, como eu, que uso o trem da TrensRJ no trajeto diário. Em horários de saída do trabalho ou de cursos noturnos, um trecho mal iluminado pesa na sensação de segurança, mesmo quando o problema poderia ser resolvido com manutenção.

No Rio de Janeiro, as solicitações de manutenção da iluminação pública são feitas por meio da Central de Atendimento 1746, e entre os serviços estão o reparo de luminária e o reparo de poste alto apagado, conforme a referência B4. Os chamados feitos ao 1746 também são publicados como dados abertos no Data.Rio, conforme a referência B3. Isso mostra que existe uma demanda registrada de zeladoria, mas a ordem de atendimento de uma fila não considera, necessariamente, o **contexto de segurança** de cada local.

Por isso, o problema merece atenção: se a manutenção é um recurso limitado, **escolher onde consertar primeiro** pode ser uma forma de prevenção. A proposta é aproximar zeladoria urbana e segurança pública com uma priorização transparente, sem expor pessoas e sem transformar o mapa em um "mapa do medo".

## 2. Qual o impacto social desse projeto?

O impacto social do projeto é transformar a manutenção da iluminação e da zeladoria urbana em uma ferramenta prática e transparente de prevenção, priorizando os pontos onde o abandono mais expõe quem circula à noite.

**Quem é afetado:** pessoas que circulam a pé à noite, como trabalhadores, estudantes de cursos noturnos e usuários de transporte público, especialmente no caminho entre estações, pontos de ônibus e casa.

**Quem usaria a solução:**

- equipes de zeladoria e de manutenção da iluminação pública, que precisam organizar a ordem de atendimento;
- gestores municipais, que precisam justificar prioridades com critérios claros;
- moradores, associações e coletivos de bairro, que acompanham a manutenção da região e podem cobrar prioridades com base em critérios públicos.

**O que muda:** em vez de olhar apenas a ordem de chegada dos chamados, a equipe passa a enxergar quais pontos combinam mais tempo sem manutenção, maior contexto de risco da região, maior circulação noturna e mais reincidência. Como a fórmula é aberta e os pesos podem ser ajustados, a priorização pode ser discutida e auditada, e não fica escondida em uma "caixa-preta". O ranking exportado em CSV pode ser levado para o planejamento da equipe.

**Como verificar se o impacto está acontecendo:**

1. **SLA dos pontos críticos:** comparar o tempo médio entre a abertura e o atendimento dos 10 pontos mais críticos antes e depois de adotar a priorização por risco.
2. **Cobertura da prioridade:** medir quantos dos pontos classificados como críticos foram atendidos dentro de um prazo definido pelo órgão responsável.
3. **Indicadores agregados de contexto:** acompanhar indicadores agregados de segurança por CISP/AISP no entorno dos pontos atendidos, antes e depois, usando as estatísticas públicas do ISP (conforme as referências B1 e B2) e a divisão territorial de segurança pública, que relaciona circunscrições e áreas integradas a bairros (conforme a referência B5). Essa comparação serve para acompanhamento e não permite atribuir causa isoladamente à iluminação.
4. **Percepção:** pesquisa agregada e anônima, conduzida pelo órgão responsável, sobre a percepção de segurança de quem circula pelos trechos atendidos.

**Como o projeto pode crescer (escalabilidade):**

- **Mais bairros:** a base de dados é um arquivo JSON simples com bairro, zona, coordenadas aproximadas e os fatores do score. Incluir novos bairros é acrescentar registros, sem mudar o código.
- **Outras cidades:** a lógica não depende do Rio de Janeiro. Qualquer cidade que registre chamados de zeladoria ou iluminação pode adaptar os fatores, as proximidades relevantes (estações, terminais, escolas) e os pesos.
- **Outras instituições:** o simulador de pesos permite que cada órgão ou comunidade ajuste a importância de cada fator à sua realidade, e o CSV facilita o uso por equipes que já trabalham com planilhas.
- **Dados reais agregados:** em uma evolução, a base fictícia pode ser trocada por dados públicos agregados de chamados do 1746 (conforme a referência B3) e por indicadores agregados do ISP (conforme a referência B1), sempre sem dados pessoais.
- **Baixo custo técnico:** por ser um site estático, pode ser publicado em qualquer hospedagem simples.

Esses caminhos de crescimento são propostas; a entrega atual demonstra o fluxo com dados fictícios em bairros do Rio de Janeiro.

## 3. Como o projeto funciona?

O sistema é uma aplicação web estática que cruza quatro fatores de zeladoria e contexto urbano para gerar um Score de Risco (0 a 100), exibindo os pontos em um mapa interativo e em um ranking exportável em CSV.

**Percurso principal:**

1. A página carrega a base fictícia `data/pontos-cegos.json` e calcula o Score de Risco de cada ponto.
2. O mapa mostra os pontos coloridos por nível de urgência, e os indicadores resumem o recorte.
3. Ao clicar em um ponto no mapa ou no ranking, o painel de detalhamento mostra a contribuição de cada fator.
4. O avaliador pode ajustar os pesos no simulador, filtrar por zona, bairro, nível ou texto, e ver tudo recalcular.
5. O ranking priorizado pode ser exportado em CSV.
6. Opcionalmente, é possível simular um ponto fictício local e depois limpar a simulação.

**Tecnologias e métodos:** usei HTML, CSS e JavaScript puros porque o site precisa ser publicado na HostGator como arquivos estáticos, sem backend nem etapa de build. O mapa usa a biblioteca Leaflet, uma biblioteca JavaScript de código aberto para mapas interativos (conforme a referência B7), com mapa base do OpenStreetMap. A escolha também facilita a avaliação: basta abrir o link publicado.

Os 34 pontos iniciais aparecem em 30 bairros; o catálogo tem 31 bairros porque inclui Santa Cruz como opção adicional no simulador.

Jacarepaguá, Barra da Tijuca, Recreio dos Bandeirantes, Taquara e Vargem Grande aparecem como **Zona Sudoeste** no catálogo, no filtro, no ranking e no CSV, conforme a Lei Complementar municipal nº 286/2025 (referência B8). O agrupamento **Centro** no filtro inclui Gamboa e Imperial de São Cristóvão, ambos na Área de Planejamento 1. Na Ilha do Governador, o bairro representado é Jardim Guanabara (**Zona Norte**, AP3), conforme a divisão municipal (referência B9).

**Score de Risco (0 a 100):** média ponderada de quatro fatores, cada um convertido para a escala de 0 a 100:

| Fator | Como é convertido para 0–100 | Peso padrão |
| --- | --- | --- |
| Tempo sem manutenção / iluminação | (dias em aberto ÷ 90) × 100, limitado a 100 | 30% |
| Índice contextual de risco da região | escala sintética de 0 a 100 | 30% |
| Exposição / fluxo noturno | soma das proximidades: Estação TrensRJ, Estação Metrô ou Terminal BRT = 40 cada; Ponto de ônibus = 30; Escola noturna = 30; Hospital / unidade de saúde = 20; limitado a 100 | 25% |
| Reincidência de chamados | (chamados repetidos ÷ 5) × 100, limitado a 100 | 15% |

Níveis pelo score exibido (uma casa decimal): **Crítico** ≥ 75, **Alto** de 50 a menos de 75, **Moderado** abaixo de 50. No simulador, os valores dos controles são normalizados para somar 100%, então o avaliador pode testar cenários como "priorizar apenas o tempo em aberto" e comparar o resultado.

**De onde vêm os dados e como foram criados:** todos os dados da aplicação são **fictícios**. Criei manualmente 34 pontos distribuídos em bairros reais do Rio de Janeiro, como Madureira, Jardim Guanabara, Catete, Gamboa, Guaratiba e Vargem Grande. Para cada ponto, defini um tipo de problema de zeladoria, dias em aberto, um índice sintético de risco da região, proximidades, reincidência, faixa horária crítica e um status fictício. As coordenadas são aproximadas, deslocadas a partir do centro da região ou de corredores próximos a estações, e as referências descrevem apenas o entorno ("saída da estação", "passarela de pedestres"), nunca endereços residenciais ou nomes de pessoas. Usei dados fictícios para respeitar as regras do evento, evitar qualquer dado pessoal e porque o objetivo da entrega é demonstrar o método de priorização, não medir a situação real de um local. Os dados fictícios não representam chamados, ocorrências ou estatísticas reais.

**Privacidade by design:** a aplicação não tem cadastro, não recebe denúncias e não envia dados a nenhum servidor. A simulação de novo ponto é identificada como fictícia e fica salva apenas no `localStorage` do navegador. A LGPD define dado pessoal como informação relacionada a pessoa natural identificada ou identificável e estabelece o princípio da necessidade, que limita o tratamento ao mínimo necessário (conforme a referência B6). Por isso, o projeto trabalha só com locais e atributos de zeladoria, e a proposta para dados reais é usar apenas dados agregados e localização aproximada por raio ou geohash.

**O que já está funcionando:** mapa interativo, marcadores por nível, painel de detalhamento, KPIs dinâmicos, simulador de pesos com normalização, filtros e busca, ranking Top 10 (com opção de ver todos), exportação CSV, simulação local com reset e seção de metodologia.

**Limitações atuais:**

- A base é fictícia; não há integração com dados reais do 1746 ou do ISP.
- Pesos padrão e limites de saturação são escolhas de projeto para a demonstração.
- O índice de risco da região é sintético.
- O ranking é uma sugestão de apoio à triagem e não substitui vistoria técnica nem critérios oficiais.
- O mapa depende de recursos carregados pela internet (Leaflet, mapa base e fonte).

## 4. Faça o pitch do seu projeto

> Quem volta para casa à noite no Rio de Janeiro conhece a cena: a estação fica para trás, e o caminho até em casa passa por um poste apagado, uma passarela escura ou um ponto de ônibus isolado. Pedidos de manutenção de iluminação existem, mas a fila não diz quais pontos deixam mais pessoas expostas.
>
> O **Mapa de Pontos Cegos RJ** olha para a zeladoria como prevenção. Ele calcula um **Score de Risco de 0 a 100** para cada ponto, combinando quatro fatores: tempo sem manutenção, contexto de risco da região, fluxo noturno perto de estações, pontos de ônibus e escolas noturnas, e reincidência de chamados. O resultado aparece em um mapa por nível de urgência e em um ranking de prioridades para manutenção, que pode ser exportado em CSV para a equipe de zeladoria.
>
> O diferencial é a transparência: qualquer pessoa pode abrir um ponto e ver exatamente como o score foi calculado, e o avaliador pode ajustar os pesos e ver o ranking mudar na hora. Assim, a prioridade deixa de ser uma caixa-preta e vira uma conversa pública.
>
> A solução é para equipes de zeladoria e iluminação, gestores municipais e moradores que acompanham o bairro. Ela é um site estático, leve e fácil de replicar para outros bairros e cidades, bastando trocar a base de pontos. E respeita a privacidade: nesta demonstração todos os dados são fictícios, não há cadastro e nenhuma denúncia ou dado pessoal é coletado.
>
> Para medir o impacto, a proposta é acompanhar o tempo de atendimento dos 10 pontos mais críticos e os indicadores agregados da região antes e depois da priorização. Consertar primeiro onde mais gente passa no escuro é uma forma simples e concreta de cuidar da segurança pública.

### Capturas de tela da demonstração

![Mapa do Rio de Janeiro e detalhamento do score no desktop](imagens/desktop.png)

![Ruas e marcadores do mapa do Rio no celular em modo retrato](imagens/mobile-mapa.png)

![Tabela Top prioridades para manutenção com as sete colunas visíveis no celular em modo paisagem](imagens/mobile-ranking.png)

*A tabela **Top prioridades para manutenção** está em modo paisagem para exibir todas as colunas. No modo retrato, role a tabela para os lados dentro do cartão para ver as demais colunas.*

![Arquivo CSV exportado pelo ranking de prioridades aberto no LibreOffice Calc, com os dados fictícios distribuídos em colunas](imagens/exportacao-csv.png)

*CSV de prioridades exportado pela aplicação e aberto no LibreOffice Calc. A captura mostra as principais colunas da planilha, com um ponto fictício por linha.*

## Bibliografia

### B1 — Portal de Dados Abertos do Estado do Rio de Janeiro — conjuntos de dados da organização ISP

- **Autor ou instituição:** Governo do Estado do Rio de Janeiro — organização Instituto de Segurança Pública (ISP)
- **Publicação:** não informada
- **Link ou identificação da fonte:** https://www.dadosabertos.rj.gov.br/dataset/?_organization_limit=0&organization=isp
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** existência de conjuntos de dados públicos do ISP, incluindo estatísticas de segurança pública e divisão territorial, citados como fonte possível para indicadores agregados em uma evolução do projeto.
- **Onde foi utilizada:** Pergunta 2 (impacto social e escalabilidade) e README.

### B2 — Estatísticas de Segurança Pública do Estado do Rio de Janeiro

- **Autor ou instituição:** Instituto de Segurança Pública (ISP)
- **Publicação:** não informada
- **Link ou identificação da fonte:** https://www.dadosabertos.rj.gov.br/dataset/isp-estatisticas-de-seguranca-publica
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** o conjunto reúne bases de estatísticas de segurança pública do Estado do Rio de Janeiro com séries históricas, com metodologia disponível no portal ISPDados; referência para acompanhar indicadores agregados. Nenhum número desse conjunto foi usado na aplicação.
- **Onde foi utilizada:** Pergunta 2 (forma de verificar o impacto).

### B3 — Data.Rio — Administração de Serviços Públicos: Chamados feitos ao 1746

- **Autor ou instituição:** Prefeitura da Cidade do Rio de Janeiro — Data.Rio
- **Publicação:** não informada
- **Link ou identificação da fonte:** https://www.data.rio/documents/52b6bd003abf4b8995ec9860e65a82c5
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** existência de base pública de chamados feitos ao 1746 desde março de 2011, com campos como prazo e situação do chamado; referência para a evolução com dados reais agregados.
- **Onde foi utilizada:** Perguntas 1 e 2, e README (próximos passos).

### B4 — Termo de Uso — Manutenção da Iluminação Pública

- **Autor ou instituição:** RIOLUZ — Companhia Municipal de Energia e Iluminação
- **Publicação:** 2025 (arquivo publicado em março de 2025)
- **Link ou identificação da fonte:** https://rioluz.prefeitura.rio/wp-content/uploads/sites/54/2025/03/TERMO-DE-USO-DA-MANUTENCAO-DA-ILUMINACAO-PUBLICA-v3.pdf
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** na cidade do Rio de Janeiro, as solicitações de serviços de manutenção da iluminação pública são feitas por meio da Central de Atendimento 1746; a lista de serviços inclui reparo de luminária e reparo de poste alto apagado; a Central 1746 foi criada pelo Decreto RIO 33.530, de 22 de março de 2011.
- **Onde foi utilizada:** Pergunta 1 (motivação), README e seção de metodologia da aplicação.

### B5 — Divisão Territorial de Segurança Pública — ISPdados Abertos

- **Autor ou instituição:** Instituto de Segurança Pública (ISP)
- **Publicação:** não informada
- **Link ou identificação da fonte:** https://www.ispdados.rj.gov.br/Conteudo.html
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** a divisão territorial de segurança pública relaciona regiões, áreas (AISP) e circunscrições (CISP) integradas de segurança pública a bairros/distritos e municípios; base para o acompanhamento por área agregada.
- **Onde foi utilizada:** Pergunta 2 (forma de verificar o impacto).

### B6 — Lei nº 13.709, de 14 de agosto de 2018 — Lei Geral de Proteção de Dados Pessoais (LGPD)

- **Autor ou instituição:** Presidência da República
- **Publicação:** 14/08/2018
- **Link ou identificação da fonte:** https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** definição de dado pessoal (art. 5º, I) e princípio da necessidade, que limita o tratamento ao mínimo necessário (art. 6º, III).
- **Onde foi utilizada:** Pergunta 3 (privacidade by design).

### B7 — Leaflet — a JavaScript library for interactive maps

- **Autor ou instituição:** Leaflet
- **Publicação:** não informada
- **Link ou identificação da fonte:** https://leafletjs.com/
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** o Leaflet é uma biblioteca JavaScript de código aberto para mapas interativos, usada no mapa da aplicação.
- **Onde foi utilizada:** Pergunta 3 (tecnologias) e README.

### B8 — Lei Complementar nº 286/2025 — Zona Sudoeste do Rio de Janeiro

- **Autor ou instituição:** Município do Rio de Janeiro
- **Publicação:** 09/09/2025, Diário Oficial do Município, edição nº 120, p. 3.
- **Link ou identificação da fonte:** https://doweb.rio.rj.gov.br/apifront/portal/edicoes/pdf_diario/7586/3
- **Data de acesso:** 20/12/2026
- **Informação utilizada:** o art. 1º inclui Jacarepaguá na Zona Sudoeste, que abrange bairros das Regiões Administrativas XVI, XXXIV e XXIV na Área de Planejamento 4.
- **Onde foi utilizada:** Pergunta 3 (classificação territorial) e README.

### B9 — Áreas de Planejamento, Regiões Administrativas e Bairros do Rio de Janeiro

- **Autor ou instituição:** Prefeitura da Cidade do Rio de Janeiro
- **Publicação:** não informada
- **Link ou identificação da fonte:** https://www.rio.rj.gov.br/documents/91362/4760583/ANEXO+I+-+%C3%81reas+de+Planejamento.pdf
- **Data de acesso:** 20/12/2026
- **Informação utilizada:** Gamboa e Imperial de São Cristóvão pertencem à AP1; Jardim Guanabara é um bairro da Região Administrativa da Ilha do Governador, na AP3.
- **Onde foi utilizada:** Pergunta 3 (classificação territorial).
