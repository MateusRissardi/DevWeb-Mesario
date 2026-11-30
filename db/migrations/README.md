# Migrations

Arquivos SQL numerados, aplicados em ordem. Cada migration tem um arquivo de reversão (`.down.sql`).

Procedimento (o banco do projeto é só o de produção):

1. Exportar o backup (CSV) das tabelas afetadas.
2. Revisar o SQL da migration.
3. Aplicar com autorização expressa, uma migration por vez.
4. Conferir o resultado com as consultas de verificação do relatório da etapa.

| Migration | O que faz |
| --- | --- |
| `0001_usuarios_tentativas_login` | Cria `usuarios` e `tentativas_login` |
| `0002_alocacoes_convocacoes_restricoes` | Cria `alocacoes` e `convocacoes`; acrescenta CHECKs em `mesarios`; revoga `rls_auto_enable()` de anon/authenticated |
| `0005_redefinicoes_senha` | Cria `redefinicoes_senha` ("Esqueci minha senha"; só o hash SHA-256 do token é gravado) |
| `0006_alocacao_por_secao` | Liga a alocação às tabelas de locais e seções e garante unicidade (um local por zona+nome, uma seção por local+número, um voluntário em uma alocação, uma função por seção exceto suplente, uma convocação por alocação). Exige `alocacoes` vazia. |
| `0007_fluxo_cartorio` | Fluxo do cartório: situação de análise e origem da manifestação, pendências persistentes, seleção em duas etapas e `historico_eventos`. Seguro para reaplicar. |

As migrações `0003` e `0004` não estão neste repositório: as tabelas `mesarios`, `locais_votacao` e `secoes` foram criadas antes, direto no banco. O esquema completo está descrito em [`docs/modelo-de-dados.md`](../../docs/modelo-de-dados.md).
