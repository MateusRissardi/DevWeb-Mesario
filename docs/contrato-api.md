# Contrato da API — Portal do Mesário

API REST em JSON, servida pelo próprio Next.js (`/api/...`). Base local: `http://localhost:3000`.

## 1. Convenções

**Autenticação.** `POST /api/login` devolve um token (JWT HS256, validade de 1 hora). As demais rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`. A cada requisição o servidor confere assinatura, emissor, validade **e** relê a conta no banco (conta apagada ou papel alterado vale na hora).

**Papéis:** `mesario` (cidadão), `cartorio`, `administrador`. Na tabela de cada rota, "equipe" = cartório + administrador.

**Erros.** Sempre `{ "erro": "mensagem", "campos"?: { "campo": "mensagem" } }`.

| Código | Quando |
|---|---|
| 400 | Dados inválidos (com `campos`), identificador inválido |
| 401 | Sem token, token inválido ou expirado (`WWW-Authenticate: Bearer`) |
| 403 | Papel sem permissão para a ação |
| 404 | Recurso não existe |
| 409 | Conflito de regra (duplicado, transição não permitida, vínculo existente) |
| 429 | Muitas tentativas de login (`Retry-After`) |
| 500 | `{"erro":"Erro interno"}`, sem detalhes. O detalhe fica só no log do servidor |

**Listas do cartório** aceitam `pagina` (≥ 1, padrão 1), `limite` (1–100, padrão 10) e `q` (busca, até 100 caracteres) e respondem:
```json
{ "itens": [ ... ], "total": 30, "pagina": 1, "limite": 10, "resumo": { ... } }
```
`/api/mesarios` usa outro formato: `{ "data": [...], "total", "pagina", "limite" }` (limite até 200).
Respostas do cartório vêm com `Cache-Control: no-store`.

**Validação** feita no servidor com zod; o front só repete para dar mensagem rápida. Datas em `AAAA-MM-DD`. CPF (11 dígitos) e título (12 dígitos) aceitam pontuação e ela é removida.

## 2. Autenticação e contas

| Método e rota | Quem | Entrada | Sucesso | Erros |
|---|---|---|---|---|
| `POST /api/login` | público | `{ email, senha }` | 200 `{ token, expira_em, usuario }` | 400, 401 "E-mail ou senha inválidos", 429 |
| `POST /api/usuarios` | público (papel `mesario`) ou administrador (outros papéis) | `{ email, senha, papel?, cpf?, titulo_eleitor? }` | 201 `{ usuario }` | 400, 401/403 (papel diferente de `mesario` sem ser administrador), 409 "E-mail já cadastrado" ou "Já existe uma conta para este cadastro" |
| `GET /api/usuarios` | administrador | — | 200 `{ usuarios: [...] }` | 401, 403 |
| `GET /api/usuarios/me` | qualquer logado | — | 200 `{ usuario }` | 401 |
| `POST /api/senha/esqueci` | público | `{ email }` | 200 sempre a mesma mensagem, tenha o e-mail conta ou não | 400 |
| `POST /api/senha/redefinir` | público | `{ token, senha }` | 200 `{ mensagem }` | 400 "Link inválido ou expirado" |
| `GET /api/health` | público | — | 200 `{ status, service, timestamp }` | — |

Regras: senha com 10 a 72 bytes, com maiúscula, minúscula e número. Com `cpf` e `titulo_eleitor` a conta nasce ligada ao cadastro existente. Login bloqueia por 15 minutos após 5 falhas do mesmo e-mail ou 20 do mesmo IP. O link de redefinição vale 30 minutos, uma vez, e no máximo 3 pedidos por 15 minutos por conta.

`usuario` = `{ id, email, papel, mesario_id, criado_em }` (nunca traz o hash).

## 3. Cadastros de voluntários (`/api/mesarios`)

Recurso `mesario`: `id, cpf, titulo_eleitor, nome_civil, data_nascimento, nome_mae, nome_pai, municipio, zona_eleitoral, secao_eleitoral, local_votacao, telefone, telefone_whatsapp, email, status_interesse, status_convocacao (legado), origem, situacao_analise, criado_em`.

| Método e rota | Quem | Entrada | Sucesso | Erros |
|---|---|---|---|---|
| `GET /api/mesarios?pagina&limite` | equipe | — | 200 `{ data, total, pagina, limite }` | 401, 403 |
| `GET /api/mesarios?cpf=` | equipe | CPF com 11 dígitos | 200 `{ data }` | 400, 404 |
| `POST /api/mesarios` | logado | ver abaixo | 201 `{ data }` | 400, 401, 409 |
| `GET /api/mesarios/{id}` | equipe ou o **dono** | — | 200 `{ data }` | 400, 401, 403, 404 |
| `PUT /api/mesarios/{id}` | equipe ou o dono | ao menos um de `telefone, email, status_interesse, telefone_whatsapp`; só equipe: `data_nascimento, municipio` | 200 `{ data }` | 400, 401, 403, 404 |
| `DELETE /api/mesarios/{id}` | administrador | — | 204 | 401, 403, 404, 409 "Existe uma conta de acesso ligada" |

`POST` exige: `cpf, titulo_eleitor, nome_civil, data_nascimento, nome_mae, municipio, zona_eleitoral, secao_eleitoral, local_votacao`; opcionais `nome_pai, telefone, telefone_whatsapp, email`.
- Conta de **mesário** sem cadastro: cria e liga à conta (`origem = portal`). Se já tem cadastro: 409.
- **Cartório/administrador**: registra a manifestação de outra pessoa, sem criar conta (`origem = presencial`).
- 409 também para CPF ou título já cadastrados.

**Posse:** o cidadão só vê e altera o cadastro ligado à própria conta. Não há consulta pública por protocolo nem por CPF, e o id sozinho não dá acesso a dados de terceiros (403).

## 4. Cartório (`/api/cartorio/...`)

Todas exigem **equipe** (cartório ou administrador): sem token 401, outro papel 403.

### 4.1 Visão geral e voluntários
| Método e rota | O que faz | Sucesso | Erros |
|---|---|---|---|
| `GET /api/cartorio/resumo` | Números do painel: manifestações, disponíveis, selecionados, vagas, atenção, locais com vagas, recentes | 200 | — |
| `GET /api/cartorio/voluntarios` | Lista manifestações. Filtros: `situacao` (nova, em_analise, apta), `origem` (portal, presencial), `selecao` (disponivel, pre_selecionado, selecionado), `interesse` (ativo, retirado) | 200 lista + `resumo` | 400 |
| `GET /api/cartorio/voluntarios/{id}` | Detalhe: dados, **validações**, alocação atual e histórico | 200 `{ data }` | 400, 404 |
| `POST /api/cartorio/voluntarios/{id}/analise` | `{ acao: "iniciar" \| "marcar_apta" }` | 200 `{ data }` | 404; 409 já apta, já em análise, ou `{ erro, validacoes }` se não passou nas validações |
| `GET /api/cartorio/voluntarios/{id}/vagas` | Vagas abertas compatíveis (mesma zona; mesmo local primeiro) | 200 `{ itens, total }` | 404; 409 já alocado, não apta, interesse retirado |

### 4.2 Locais, seções e seleção (leitura e alocação)
| Método e rota | O que faz | Sucesso | Erros |
|---|---|---|---|
| `GET /api/cartorio/locais` | Lista locais. Filtro `situacao` (completo, atencao, critico, sem_secoes) | 200 lista + `resumo` | 400 |
| `GET /api/cartorio/locais/{id}` | Um local com contagem de vagas | 200 `{ data }` | 404 |
| `GET /api/cartorio/locais/{id}/secoes` | Seções do local. Filtro `situacao` (completa, com_vaga) | 200 lista + `resumo` | 404 |
| `GET /api/cartorio/secoes/{id}` | Seção com a mesa (4 funções + suplentes) | 200 `{ data }` | 404 |
| `GET /api/cartorio/secoes/{id}/candidatos?q=` | Voluntários aptos e sem alocação, os mais compatíveis primeiro | 200 `{ itens, total }` | 404 |
| `GET /api/cartorio/alocacoes` | Seleção. Filtros `selecao` (pre_selecionado, selecionado), `alerta` (com, sem) | 200 lista + `resumo` | 400 |
| `POST /api/cartorio/alocacoes` | `{ mesario_id, secao_id, funcao }` pré-seleciona e abre a convocação pendente | 201 `{ id }` | 404 voluntário/seção; 409 interesse retirado, não apta, já alocado, função ocupada |
| `POST /api/cartorio/alocacoes/confirmar` | `{ ids: [1..200] }` passa para `selecionado` | 200 `{ confirmadas, bloqueadas: [ids], ignoradas: [ids] }` | 400 |
| `DELETE /api/cartorio/alocacoes/{id}` | Remove a alocação e cancela a convocação | 200 `{ mensagem }` | 404 |

### 4.3 Convocações e pendências
| Método e rota | O que faz | Sucesso | Erros |
|---|---|---|---|
| `GET /api/cartorio/convocacoes` | Lista convocações de selecionados. Filtro `status` | 200 lista + `resumo` | 400 |
| `PUT /api/cartorio/convocacoes/{id}` | `{ status, observacao? }` registra a situação (`observacao` até 500) | 200 `{ data }` | 404; 409 "alocação removida, só pode ficar cancelada" |
| `POST /api/cartorio/convocacoes/lote` | `{ ids: [1..200] }` marca pendentes como `convocado` (registro, sem envio) | 200 `{ atualizadas, ignoradas }` | 400 |
| `GET /api/cartorio/pendencias` | Lista (sincroniza as automáticas antes). Filtros `status`, `prioridade`, `tipo` | 200 lista + `resumo` | 400 |
| `POST /api/cartorio/pendencias` | `{ mesario_id, contexto }` registra possível impedimento (`contexto` obrigatório, até 300) | 201 `{ id }` | 400, 404; 409 já existe um aberto |
| `GET /api/cartorio/pendencias/{id}` | Detalhe, histórico e, se for de seção, a mesa | 200 `{ data }` | 404 |
| `PUT /api/cartorio/pendencias/{id}` | `{ acao: "assumir" \| "resolver" }` | 200 `{ data }` | 404; 409 já resolvida, já em análise, ou "se resolve sozinha" (automáticas) |

Funções válidas: `presidente, primeiro_mesario, segundo_mesario, secretario, suplente`.
Situação de convocação: `pendente, convocado, confirmado, recusado, cancelado`.

## 5. Locais e seções — escrita (**só administrador**)
Cartório e cidadão recebem **403**.

| Método e rota | Entrada | Sucesso | Erros |
|---|---|---|---|
| `GET /api/locais-secoes` | — | 200 `{ data: locais com seções }` | 401, 403 |
| `POST /api/locais-secoes` | `{ nome, endereco, bairro?, cidade, uf, zona_eleitoral }` | 201 `{ data }` | 400; 409 "Já existe um local com esse nome nessa zona" |
| `GET /api/locais-secoes/locais/{id}` | — | 200 `{ data }` | 404 |
| `PUT /api/locais-secoes/locais/{id}` | qualquer subconjunto dos campos acima (ao menos um) | 200 `{ data }` | 400, 404, 409 duplicado |
| `DELETE /api/locais-secoes/locais/{id}` | — | 204 | 404; 409 uma ou mais seções têm mesários alocados (a exclusão apaga o local e as seções numa transação) |
| `GET /api/locais-secoes/locais/{id}/secoes` | — | 200 `{ data: seções }` | 404 |
| `POST /api/locais-secoes/locais/{id}/secoes` | `{ numero_secao }` | 201 `{ data }` | 400, 404; 409 número repetido no local |
| `GET /api/locais-secoes/{id}` | — | 200 `{ data }` | 404 |
| `PUT /api/locais-secoes/{id}` | `{ numero_secao }` | 200 `{ data }` | 400, 404, 409 |
| `DELETE /api/locais-secoes/{id}` | — | 204 | 404; 409 há alocações vinculadas |

## 6. Matriz de permissões (resumo)
| Rota | Público | Cidadão | Cartório | Administrador |
|---|:-:|:-:|:-:|:-:|
| login, criar conta, esqueci/redefinir senha, health | ✓ | ✓ | ✓ | ✓ |
| `/api/usuarios/me` | | ✓ | ✓ | ✓ |
| `GET/PUT /api/mesarios/{id}` | | só o próprio | ✓ | ✓ |
| `POST /api/mesarios` | | para si (uma vez) | ✓ (presencial) | ✓ (presencial) |
| `GET /api/mesarios` (lista/CPF) | | | ✓ | ✓ |
| `/api/cartorio/*` | | | ✓ | ✓ |
| `/api/locais-secoes/*` (escrita e listagem) | | | | ✓ |
| `DELETE /api/mesarios/{id}`, `GET /api/usuarios` | | | | ✓ |

## 7. Exemplo de sequência (fluxo mínimo)
1. Cidadão: `POST /api/usuarios` → `POST /api/login` → `POST /api/mesarios` (cria o cadastro, `situacao_analise = nova`).
2. Cartório: `POST /api/login` → `GET /api/cartorio/voluntarios?q=<nome>` → `GET /api/cartorio/voluntarios/{id}`.
3. Cartório: `POST /api/cartorio/voluntarios/{id}/analise` com `iniciar` e depois `marcar_apta`.
4. Cartório: `POST /api/cartorio/alocacoes` → `POST /api/cartorio/alocacoes/confirmar` → `POST /api/cartorio/convocacoes/lote` (registro simulado).
5. Rejeição: com o token do cidadão, `GET /api/cartorio/resumo` → **403**; sem token → **401**; `POST /api/locais-secoes` com token do cartório → **403**.

## 8. O que ainda não existe
- O cidadão **não tem** rota para ver o histórico do próprio cadastro nem a alocação e a convocação (só `GET /api/mesarios/{id}`, que traz `situacao_analise`).
- Não há consulta por protocolo. O "protocolo" exibido no comprovante é o id preenchido com zeros e, se for usado como chave pública, permite enumerar cadastros. Antes de criar essa consulta, é preciso código não sequencial mais autenticação.
- Não há limite de tentativas em `POST /api/usuarios` nem em `GET /api/mesarios?cpf=`.
- O histórico não separa estado anterior e novo.
