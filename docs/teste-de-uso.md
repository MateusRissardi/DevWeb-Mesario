# Teste de uso — roteiro e registro de validação

Objetivo: verificar com pessoas reais se o portal é compreensível e usável, em especial onde o design
diverge do esperado. Divergência estética se resolve com este teste, e não por mudança de tema.
Os testes automatizados (`tests/`) não substituem este roteiro.

## Quem participa (mínimo)
| Papel | Quantas | Observação |
|---|---|---|
| Pessoa que nunca viu o portal (perfil de mesário voluntário) | 3 | de preferência uma com mais de 50 anos e uma no celular |
| Pessoa do cartório (ou que faça o papel) | 1 | |
| Pessoa que usa leitor de tela (NVDA, VoiceOver ou TalkBack) | 1 | se não houver, registrar como "não validado" |

## Tarefas do cidadão (sem ajuda; anotar tempo e dúvidas)
1. Criar uma conta e concluir o cadastro. Perguntar: "O que aconteceu ao final?" (esperado: entende que recebeu um protocolo).
2. Achar o número do protocolo e dizer onde o anotaria.
3. Consultar o andamento depois de o cartório agir (esperado: ler situação, explicação e que a convocação é simulada).
4. Corrigir o telefone no cadastro.
5. Retirar o interesse e voltar atrás (se houver tela).

## Tarefas do cartório
1. Localizar um novo cadastro e marcá-lo como apto.
2. Selecionar uma pessoa para uma seção e registrar a convocação (simulada).
3. Achar quem fez a última ação e quando (tela Histórico).
4. Resolver uma pendência.

## O que observar
- Onde a pessoa hesita mais de 10 s, volta atrás ou pede ajuda.
- Palavras que não entendeu (por exemplo: "alocação", "pré-selecionado", "pendência").
- Se entendeu que **nenhuma mensagem real** foi enviada na convocação.
- Celular: botões difíceis de tocar, texto cortado, rolagem horizontal.
- Teclado e leitor de tela: ordem do foco, anúncio de erros, botões sem nome.

## Perguntas finais (nota de 1 a 5)
Facilidade geral · clareza das mensagens de erro · confiança de que o cadastro foi registrado · aparência (o que estranhou?).

## Registro de validação (preencher)
| Data | Participante (papel) | Dispositivo | Tarefa | Concluiu? | Tempo | Dificuldades | Ajuste decidido |
|---|---|---|---|---|---|---|---|
| | | | | | | | |

## Situação das validações
| Verificação | Como | Situação |
|---|---|---|
| WCAG 2.1 A/AA automatizado (axe) | `tests/e2e/apresentacao.js` | feito; 0 ocorrências no desktop, 1 no celular (modal do gov.br) |
| Teclado, formulários, rótulos | roteiro automatizado | feito |
| Leitor de tela real | pessoa | **pendente** |
| Aparelho celular real | pessoa | **pendente** |
| Zoom de 200 % e alto contraste | pessoa | **pendente** |
| Pessoa do cartório | pessoa | **pendente** |
