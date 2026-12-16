# Uso de IA nesta atividade

## Formato usado

**Agente (Claude), não chat.** A atividade pedia IA só em modo chat. Como a entrega estava atrasada e foi feita fora do laboratório, pedi ao Claude que implementasse os 5 passos e os bônus a partir do projeto-base e do PDF da atividade. O código foi escrito e testado pela IA, e eu revisei o resultado. Declaro isso aqui para que a avaliação considere o que de fato aconteceu.

## O que foi pedido

- **Contexto:** o projeto-base (`01-projeto-base-medicacao`) e o PDF "Atividade B — Painel de Medicação".
- **Restrições:** as do próprio enunciado. Nada de ORM nem de bibliotecas extras, SQL sempre parametrizado, JS puro, nenhum `fetch` fora de `api.js` e nenhuma decisão em `render.js`.
- **Pronto quando:** o checklist do slide 33 estivesse completo.

## Evidência

`npm run check` passou sem erros, e `npm run checklist` terminou com **CHECKLIST VERDE** (a saída completa está no README). A tela foi testada num navegador automatizado: listar, cadastrar, o erro de validação, o detalhe por nova chamada, Fechar, o 404 no painel e Suspender.

## Pontos que conferi e sei explicar

- `toMedicationJson`: por que o banco usa snake_case e a API usa camelCase.
- Por que o `DELETE` responde `204` com `.send()`, e por que o frontend não chama `.json()` nesse caso.
- Por que o botão Cadastrar fica desabilitado durante o envio: o POST não é idempotente.
- Por que a delegação de evento fica no `<ul>` e no `#detail-panel`, e não um listener em cada cartão.
- Por que o detalhe faz uma nova chamada (`GET /:id`) em vez de reaproveitar a lista.

## Sugestões que a IA fez além do roteiro

- **Aceito:** validar `route` contra a lista Oral, Intravenosa e Intramuscular, já que o enunciado diz quais são as vias.
- **Aceito:** abrir o cartão com Enter ou Espaço, porque o template já tinha `tabindex` e `role="button"`.
- **Aceito:** o script `scripts/checklist.sh`, que gera a evidência do checklist.
