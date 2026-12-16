# Autoavaliação (5 linhas)

1. Os 8 itens do checklist do slide 33 estão completos, com evidência no README, e os dois bônus também foram feitos.
2. As quatro rotas usam SQL parametrizado (`.prepare()` com `?`), e nenhum `fetch` ficou fora de `api.js`.
3. A IA foi usada em modo agente, e não só em chat como a atividade pedia. Está declarado em IA.md.
4. Operação que entendi melhor de primeira, ao revisar o código: **Listar**, porque repete o padrão da Semana 01 (SELECT, tradução para camelCase e o ciclo evento → ação → estado → render).
5. Operação que custou mais: **Obter um**, porque junta path param, 404 de verdade, um estado de detalhe com carregamento e erro, delegação de evento e a regra de buscar de novo na API em vez de reaproveitar a lista.

## Pergunta de saída

**Qual das quatro operações vocês entenderam melhor de primeira, e qual custou mais?**
Ao revisar, entendi melhor **Listar**, porque é o mesmo padrão da Semana 01. A que custou mais foi **Obter um**, porque é a única que tem um estado próprio de detalhe (carregando, erro, aberto e fechado) e exige tratar o 404 na tela. **Remover** parecia a mais curta, mas tem a pegadinha do 204 sem corpo.

**Uma linha sobre IA:** usei o Claude em modo agente para implementar e testar os 5 passos, porque a entrega estava atrasada. Depois revisei o código para conseguir explicar cada parte. Os detalhes estão em IA.md.
