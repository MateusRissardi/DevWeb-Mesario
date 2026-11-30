# Modelo de dados — Portal do Mesário

Banco: PostgreSQL (Supabase). O acesso é só pelo servidor (`DATABASE_URL`); todas as tabelas têm RLS ligado e sem políticas, e `anon`/`authenticated` não têm permissão alguma.
Migrations em `db/migrations/` (numeradas, cada uma com `.down.sql`). Os dados de demonstração são fictícios.

## 1. Visão geral

```mermaid
erDiagram
  USUARIOS ||--o| MESARIOS : "conta liga a 1 cadastro (opcional)"
  USUARIOS ||--o{ REDEFINICOES_SENHA : "pede"
  MESARIOS ||--o| ALOCACOES : "tem no máximo 1"
  LOCAIS_VOTACAO ||--o{ SECOES : "tem"
  SECOES ||--o{ ALOCACOES : "recebe"
  ALOCACOES ||--o| CONVOCACOES : "gera 1 (ativa)"
  MESARIOS ||--o{ CONVOCACOES : "recebe"
  MESARIOS ||--o{ PENDENCIAS : "origina"
  SECOES ||--o{ PENDENCIAS : "origina"
  USUARIOS ||--o{ HISTORICO_EVENTOS : "autor"
  USUARIOS ||--o{ PENDENCIAS : "responsável / resolveu"
  USUARIOS ||--o{ CONVOCACOES : "registrou"
  USUARIOS ||--o{ ALOCACOES : "confirmou"
```

| Conceito do domínio | Tabela | Observação |
|---|---|---|
| Voluntário / Manifestação | `mesarios` | Um cadastro por CPF e por título. A "manifestação de interesse" é o próprio cadastro (`status_interesse`, `situacao_analise`). |
| Usuário (cidadão, cartório, administrador) | `usuarios` | Papel em `papel`. O cidadão liga a conta ao cadastro por `mesario_id`. |
| Local / Seção | `locais_votacao`, `secoes` | Um local tem várias seções. |
| Seleção (vaga numa seção) | `alocacoes` | Duas etapas: `pre_selecionado` → `selecionado`. |
| Convocação | `convocacoes` | Só registro da situação. Nenhuma mensagem é enviada. |
| Pendência | `pendencias` | Automáticas (abertas e encerradas pelo sistema) e manual (possível impedimento). |
| Histórico | `historico_eventos` | Quem fez o quê e quando, por manifestação, pendência ou seção. |
| Redefinição de senha | `redefinicoes_senha` | Guarda só o hash do token. |
| Segurança de login | `tentativas_login` | Falhas recentes por e-mail e IP. |

## 2. Tabelas

Convenção: `PK` chave primária, `FK` chave estrangeira, `UQ` único, `NN` não nulo.

### 2.1 `usuarios` (migration 0001)
| Campo | Tipo | Regras |
|---|---|---|
| id | integer identity | PK |
| email | varchar(254) | NN, UQ, sempre minúsculo (`CHECK email = lower(email)`) |
| senha_hash | varchar(100) | NN. Hash bcrypt (custo 12). A senha nunca é gravada. |
| papel | varchar(20) | NN. `mesario`, `cartorio` ou `administrador` |
| mesario_id | integer | FK `mesarios(id)` `ON DELETE RESTRICT`. UQ: no máximo uma conta por cadastro |
| criado_em | timestamptz | NN, padrão `now()` |

### 2.2 `mesarios` — voluntário e manifestação
| Campo | Tipo | Regras |
|---|---|---|
| id | integer | PK |
| cpf | varchar | NN, UQ, só 11 dígitos (`CHECK`) |
| titulo_eleitor | varchar | NN, UQ, só 12 dígitos (`CHECK`) |
| nome_civil, nome_mae | varchar | NN |
| nome_pai | varchar | opcional |
| data_nascimento | date | NN |
| municipio | varchar | NN |
| zona_eleitoral, secao_eleitoral | integer | NN, > 0. Dados eleitorais **do próprio voluntário** (onde ele vota), em texto livre. Não são a alocação. |
| local_votacao | varchar | NN. Onde o voluntário vota (texto). |
| telefone, email | varchar | opcionais |
| telefone_whatsapp | boolean | NN, padrão `false` (0007) |
| status_interesse | boolean | padrão `true`. `false` = interesse retirado |
| situacao_analise | varchar(20) | NN, padrão `nova`. `nova`, `em_analise` ou `apta` (0007) |
| origem | varchar(20) | NN, padrão `portal`. `portal` ou `presencial` (0007) |
| criado_em | timestamp | padrão agora |
| status_convocacao, codigo_titulo | varchar | **Legados**, sem uso na API atual |

### 2.3 `locais_votacao`
| Campo | Tipo | Regras |
|---|---|---|
| id | integer | PK |
| nome | varchar | NN. UQ junto com a zona (`locais_votacao_zona_nome_key`, 0006) |
| endereco | varchar | NN |
| bairro | varchar | opcional |
| cidade | varchar | NN |
| uf | varchar | NN, padrão `SC` |
| zona_eleitoral | integer | NN, > 0 |
| criado_em | timestamp | padrão agora |

### 2.4 `secoes`
| Campo | Tipo | Regras |
|---|---|---|
| id | integer | PK |
| numero_secao | integer | NN, > 0. UQ junto com `local_id` (`secoes_local_numero_key`, 0006) |
| local_id | integer | NN, FK `locais_votacao(id)` |
| criado_em | timestamp | padrão agora |

Cada seção tem **4 vagas fixas** (presidente, 1º mesário, 2º mesário, secretário) e suplentes sem limite.

### 2.5 `alocacoes` — seleção (0002, 0006, 0007)
| Campo | Tipo | Regras |
|---|---|---|
| id | integer identity | PK |
| mesario_id | integer | NN, FK `mesarios`, `ON DELETE RESTRICT`. **UQ**: um voluntário em uma única alocação |
| secao_id | integer | NN, FK `secoes`, `ON DELETE RESTRICT` (não se apaga seção com alocação) |
| funcao | varchar(30) | NN. `presidente`, `primeiro_mesario`, `segundo_mesario`, `secretario`, `suplente` |
| situacao | varchar(20) | NN, padrão `pre_selecionado`. `pre_selecionado` ou `selecionado` |
| confirmada_em | timestamptz | preenchida na confirmação |
| confirmada_por | integer | FK `usuarios`, `ON DELETE SET NULL` |
| criado_em | timestamptz | padrão `now()` |

Índice único parcial `alocacoes_secao_funcao_key (secao_id, funcao) WHERE funcao <> 'suplente'`: cada função (menos suplente) tem uma pessoa por seção.

### 2.6 `convocacoes` (0002, 0006)
| Campo | Tipo | Regras |
|---|---|---|
| id | integer identity | PK |
| mesario_id | integer | NN, FK `mesarios` |
| alocacao_id | integer | FK `alocacoes` `ON DELETE SET NULL`. Índice único parcial: uma convocação por alocação |
| status | varchar(20) | NN, padrão `pendente`. `pendente`, `convocado`, `confirmado`, `recusado`, `cancelado` |
| observacao | varchar(500) | opcional |
| registrado_por | integer | FK `usuarios`, `ON DELETE SET NULL` |
| criada_em, atualizada_em | timestamptz | padrão `now()` |

### 2.7 `pendencias` (0007)
| Campo | Tipo | Regras |
|---|---|---|
| id | integer identity | PK |
| tipo | varchar(30) | NN. `secao_incompleta`, `possivel_impedimento`, `falha_contato`, `interesse_retirado`, `dados_incompletos`, `sem_alocacao` |
| prioridade | varchar(20) | NN. `critica`, `atencao`, `informativa` |
| status | varchar(20) | NN, padrão `aberta`. `aberta`, `em_analise`, `resolvida` |
| mesario_id, secao_id | integer | FK, `ON DELETE CASCADE`. `CHECK`: pelo menos um dos dois |
| contexto | varchar(300) | NN. Explicação mostrada na tela |
| responsavel_id, resolvida_por | integer | FK `usuarios`, `ON DELETE SET NULL` |
| criada_em, atualizada_em | timestamptz | padrão `now()` |
| resolvida_em | timestamptz | preenchida ao resolver |

Índice único parcial `pendencias_aberta_unica`: no máximo uma pendência **não resolvida** por tipo e alvo.

### 2.8 `historico_eventos` (0007)
| Campo | Tipo | Regras |
|---|---|---|
| id | integer identity | PK |
| entidade | varchar(20) | NN. `manifestacao`, `pendencia`, `secao` |
| entidade_id | integer | NN. Id da entidade citada (sem FK) |
| texto | varchar(300) | NN. Descrição da ação |
| usuario_id | integer | FK `usuarios`, `ON DELETE SET NULL`. Autor |
| criado_em | timestamptz | NN, padrão `now()` |

> Limitação conhecida: o histórico guarda **texto livre**, não "estado anterior → novo estado" em campos separados.

### 2.9 `redefinicoes_senha` (0005) e `tentativas_login` (0001)
- `redefinicoes_senha`: `usuario_id` FK (`ON DELETE CASCADE`), `token_hash` (char 64, UQ, SHA-256), `expira_em`, `usada_em`, `criada_em`. O token só existe no e-mail.
- `tentativas_login`: `email`, `ip`, `criada_em`. Apagadas após 1 dia e a cada login com sucesso.

### 2.10 Tabelas legadas sem uso
`ocorrencias` e `presenca_mesarios` existem no banco, mas nenhuma rota as usa. Estão previstas para etapas futuras (ocorrências no dia da eleição e presença).

## 3. Estados e transições

### 3.1 Manifestação (`mesarios.situacao_analise`)
```
nova ──iniciar──▶ em_analise ──marcar_apta──▶ apta
 └──────────────marcar_apta───────────────────▶ apta
```
| Transição | Quem | Condições |
|---|---|---|
| `nova` → `em_analise` | cartório, administrador | Recusa se já está em análise ou apta |
| `nova`/`em_analise` → `apta` | cartório, administrador | Exige 4 validações: cadastro localizado, **interesse ativo**, **telefone informado**, **nenhum impedimento aberto**. Se falhar, 409 com a lista de validações |
| `apta` | — | Estado final. Só `apta` pode ser pré-selecionada |

### 3.2 Interesse (`mesarios.status_interesse`)
- O próprio voluntário pode **retirar e declarar de novo** o interesse; o cartório também edita.
- Interesse retirado: bloqueia pré-seleção e confirmação, e gera a pendência `interesse_retirado` se já houver alocação.

### 3.3 Alocação (`alocacoes.situacao`)
```
(sem alocação) ──pré-selecionar──▶ pre_selecionado ──confirmar──▶ selecionado
        ▲                                  │                           │
        └──────────── remover ─────────────┴───────────────────────────┘
```
| Transição | Quem | Condições |
|---|---|---|
| criar → `pre_selecionado` | cartório, administrador | Voluntário **apto**, com interesse ativo, sem outra alocação; seção existente; função livre na seção. Abre a convocação `pendente` |
| `pre_selecionado` → `selecionado` | cartório, administrador | Interesse ativo. Quem retirou o interesse fica na lista de bloqueadas. Em lote, até 200 |
| remover | cartório, administrador | Apaga a alocação e muda a convocação para `cancelado` ("Alocação removida") |

### 3.4 Convocação (`convocacoes.status`)
`pendente`, `convocado`, `confirmado`, `recusado`, `cancelado`. O cartório registra a situação manualmente (também em lote: `pendente` → `convocado`).
Regra: sem alocação (foi removida), a convocação só pode ficar `cancelado`. **Nenhuma mensagem é enviada**: é o registro de um contato feito fora do sistema (simulado na demonstração).

### 3.5 Pendência (`pendencias.status`)
`aberta` → `em_analise` ("assumir") → `resolvida`.
- As automáticas (`secao_incompleta`, `falha_contato`, `interesse_retirado`, `dados_incompletos`, `sem_alocacao`) são abertas e **encerradas pelo sistema** quando a causa some. Não podem ser resolvidas à mão (409).
- A manual (`possivel_impedimento`) é registrada e resolvida pelo cartório. Enquanto aberta, impede marcar o voluntário como apto.

## 4. Quem pode o quê (resumo)
| Ação | Cidadão (`mesario`) | Cartório | Administrador |
|---|---|---|---|
| Criar a própria conta e cadastro | sim | — | — |
| Ver/atualizar contato e interesse do **próprio** cadastro | sim | — | — |
| Ver/atualizar qualquer cadastro, cadastrar presencialmente | não | sim | sim |
| Analisar, selecionar, convocar, tratar pendências | não | sim | sim |
| Criar/editar/excluir locais e seções | não | **não** | sim |
| Excluir cadastro de voluntário, listar usuários, criar contas de cartório/administrador | não | não | sim |

A proteção é feita **no servidor** (token + papel em cada rota). Esconder botões na tela não é a barreira.

## 5. Integridade e segurança dos dados
- CPF e título só com dígitos (`CHECK`); e-mail minúsculo; papéis e situações com `CHECK`.
- `ON DELETE RESTRICT` nas chaves que ligam a dados de pessoas e seções, para não apagar histórico sem querer.
- Senha com bcrypt (custo 12); token de redefinição só como hash SHA-256, uso único, validade de 30 minutos.
- Logs de erro registram contexto e código, nunca o corpo da requisição nem dados pessoais.
- O histórico mostra do autor só a parte local do e-mail.
