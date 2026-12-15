# AGENTS.md

## Objetivo do projeto

Este repositório mantém o painel web de prevenção e combate às queimadas em Rondônia, incluindo as áreas executiva, municipal, estadual, de planejamento, monitoramento, mapas, IRIQ e Rio Madeira. O app é publicado pelo GitHub Pages.

## Estrutura principal

- `queimadas/index.html` contém a navegação e a estrutura das telas do app.
- `queimadas/css/` contém os estilos das telas.
- `queimadas/*.js` contém a navegação e o comportamento da interface.
- `js/` contém os módulos de dados, gráficos, mapas e integrações.
- `dados/` contém arquivos locais carregados pelo app, inclusive séries do Rio Madeira.
- `config.js` contém a configuração das integrações. Não exponha nem copie chaves privadas em código, mensagens ou documentação.

## Orientações para alterações

- Responda em português do Brasil e preserve a terminologia institucional já usada no app.
- Antes de alterar uma tela, localize no HTML os elementos envolvidos e confira quais módulos JavaScript os utilizam.
- Preserve IDs, funções globais, filtros e integrações consumidos por outras partes do app. Se um ID precisar mudar, atualize todos os usos correspondentes.
- Ao alterar CSS, restrinja os seletores à tela ou ao componente pertinente para evitar mudanças involuntárias nas demais abas.
- Quando um arquivo JavaScript ou CSS incluído com versão de cache mudar, atualize o parâmetro de versão correspondente em `queimadas/index.html`.
- Preserve os dados e as regras fora do escopo solicitado. Não substitua dados ausentes por estimativas sem identificá-las como estimativas.
- Mantenha visíveis a fonte, o período, a unidade e as limitações relevantes dos indicadores.
- Diferencie observações, previsões e simulações. Não apresente previsões como medições realizadas.
- Não altere a fórmula oficial do IRIQ sem solicitação explícita. A fórmula vigente é 30% risco municipal, 10% IPT, 35% área queimada normalizada e 25% desmatamento normalizado.
- No Rio Madeira, preserve a identificação da estação 15400000, a atribuição das fontes ANA/CPRM-REPO e GPM/NASA conforme a série, e a distinção entre níveis observados e precipitação.
- No Painel Executivo, preserve os seis indicadores ao redor do mapa central e mantenha o ranking IRIQ separado dos focos de calor do INPE, lado a lado. Evite apresentar o mesmo ranking duas vezes.
- Mantenha o layout responsivo, legível em computador e celular, e coerente com o padrão visual institucional do app.
