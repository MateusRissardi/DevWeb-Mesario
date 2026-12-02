# Portal do Mesário Voluntário

Sistema web para o cidadão se manifestar como **mesário voluntário** e para o **cartório eleitoral** analisar, selecionar e convocar essas pessoas para as seções de votação. Projeto da disciplina de Desenvolvimento Web (UDESC, 2026/2), no padrão visual do [Design System GOV.BR](https://www.gov.br/ds/).

**Alunos:** Arthur Velho Cristiano, Jaqueline Mondini e Mateus Rissardi.

> Projeto acadêmico. Não há integração com sistemas da Justiça Eleitoral: o TSE/TRE são a referência de regras e linguagem. **A convocação é simulada**: o cartório a registra no sistema, mas nenhuma mensagem é enviada ao cidadão.

## O que o sistema faz

Há três perfis, cada um com sua área:

| Perfil | Quem é | O que faz |
| --- | --- | --- |
| **Cidadão** (`mesario`) | Quem quer ser mesário | Cria conta, preenche o cadastro (dados pessoais, dados eleitorais, contato), aceita os termos, acompanha o andamento, atualiza seus dados e retira o interesse. |
| **Cartório** (`cartorio`) | Equipe do cartório eleitoral | Vê o painel, analisa as manifestações (nova → em análise → apta), trata pendências, pré-seleciona e confirma a seleção por seção e função, registra convocações. |
| **Administrador** (`administrador`) | Responsável pelo sistema | Tudo o que o cartório faz, mais o cadastro de **locais de votação e suas seções**. |

O mesmo registro percorre as duas jornadas: o cadastro criado pelo cidadão aparece no painel do cartório, e o que o cartório decide é gravado nas mesmas tabelas.

## Estado do projeto (dezembro de 2026)

| Área | Situação |
| --- | --- |
| Jornada do cidadão (conta, cadastro, aceite, meus dados, atualizar, retirar interesse, acompanhar andamento) | Pronta e integrada ao banco |
| Painel do cartório: visão geral, manifestações, pendências, voluntários, seleção, convocações, histórico | Pronto e integrado ao banco |
| Locais e seções (cadastro, edição, exclusão) | Pronto, só para o administrador |
| Convocação | **Simulada**: registra a situação, não envia mensagem |
| **Histórico** | Mínimo: texto com autor e horário, por manifestação, pendência e seção.|
| Treinamentos e Relatórios (cartório) | **Não implementados**: telas reservadas, aguardam definição do ponto focal |
| Teste de uso com pessoas, leitor de tela e aparelho real | **Não feitos** (roteiro pronto em [`docs/teste-de-uso.md`](docs/teste-de-uso.md)) |
| Integração com sistemas da Justiça Eleitoral, e-Título, biometria, mensagens reais | Fora do escopo |

## Tecnologias

- **Next.js 16** (App Router) com **React 19** e **TypeScript**
- **Design System GOV.BR** (`@govbr-ds/core` e `@govbr-ds/webcomponents-react`) e CSS Modules
- **PostgreSQL** (Supabase), acessado direto pela biblioteca `pg`
- **Autenticação própria**: senhas com `bcryptjs`, sessão em JWT (`jose`, 1 hora), validação de entrada com `zod`
- E-mail de redefinição de senha por SMTP (`nodemailer`)
- Hospedagem na **Vercel**

## Como rodar localmente

Requisitos: **Node.js 20.9 ou superior**, npm e um banco PostgreSQL (o do projeto fica no Supabase).

```bash
git clone <url-do-repositorio>
cd DevWeb-Mesario
npm install
cp .env.example .env.local     # no Windows: copy .env.example .env.local
# preencha o .env.local (próxima seção)
npm run dev
```

Abra `http://localhost:3000`.

### Variáveis de ambiente (`.env.local`)

| Variável | Obrigatória | Para que serve |
| --- | --- | --- |
| `DATABASE_URL` | sim | Conexão Postgres do Supabase. Use a do **Session pooler** (`...pooler.supabase.com`); o host direto (`db.<projeto>.supabase.co`) só tem IPv6 e falha em redes sem IPv6, como a da UDESC. |
| `DATABASE_CA_CERT` | sim | Certificado raiz do Supabase (conteúdo PEM). O sistema **verifica** o certificado do banco. Baixe em *Project Settings → Database → SSL Configuration*. No `.env.local`, coloque o PEM entre aspas duplas, numa linha só, com `\n` no lugar das quebras de linha. |
| `JWT_SECRET` | sim | Segredo da sessão, com 32 caracteres ou mais. Gere com `openssl rand -base64 48`. |
| `APP_URL` | não | Endereço público do site, usado nos links do e-mail. Na Vercel, se vazio, usa o domínio de produção. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | não | E-mail do "Esqueci minha senha". Sem eles o e-mail não é enviado. |
| `ADMIN_EMAIL`, `ADMIN_SENHA` | só no script | Usadas apenas por `scripts/criar-admin.mjs`. Remova depois de usar. |

Nunca faça commit do `.env.local` nem de valores reais.

### Banco de dados

As alterações de esquema ficam em [`db/migrations`](db/migrations/README.md), numeradas, cada uma com seu arquivo de reversão (`.down.sql`). Aplique em ordem, uma por vez, depois de um backup. Há detalhes e a tabela de migrações no README daquela pasta.

O modelo de dados (tabelas, campos, relacionamentos, estados) está em [`docs/modelo-de-dados.md`](docs/modelo-de-dados.md), com o diagrama em [`docs/modelo-de-dados-er.png`](docs/modelo-de-dados-er.png).

### Contas de usuário

- **Cidadão:** cria a própria conta em `/criar-conta`.
- **Primeiro administrador:** `ADMIN_EMAIL=... ADMIN_SENHA=... node scripts/criar-admin.mjs` (a senha precisa de 10 a 72 caracteres, com maiúscula, minúscula e número).
- **Cartório:** contas com papel `cartorio` são criadas diretamente no banco pela equipe.

### Passo a passo

1. **Cidadão** (`/criar-conta`): cria a conta, preenche os dados, o contato e aceita os termos. A tela de sucesso confirma o registro e "Meus dados" mostra o cadastro.
2. **Cartório** (`/login` com a conta de cartório): em *Manifestações*, a pessoa que acabou de se cadastrar aparece. Abra o detalhe, conclua as quatro validações, marque como **apta**.
3. Em *Voluntários*, use **Encontrar vaga**, escolha uma seção e uma função e **pré-selecione**.
4. Em *Seleção*, revise e **confirme** as pré-seleções.
5. Em *Convocações*, registre a convocação (simulada).
6. *Pendências* mostra o que precisa de atenção (dados incompletos, seção incompleta, possível impedimento). O histórico de cada manifestação, e a tela geral *Histórico*, registram quem fez cada passo e quando.
7. **Administrador:** em *Locais e seções*, cadastre, edite e exclua locais e seções.
8. **Cidadão de novo:** a tela de sucesso confirma o registro. Em *Acompanhar andamento* (`/acompanhar`) ele vê a situação, as etapas, a seção e a função (só depois da seleção confirmada), a data da convocação simulada e o histórico.

## Verificar se está funcionando

- `GET /api/health` responde `200` com `{ "status": "ok" }` quando o servidor responde, o banco aceita uma consulta e o `JWT_SECRET` está configurado. Se o banco ou a autenticação falharem, responde `503` com `"status": "degradado"` e indica qual parte falhou, sem expor detalhes de erro.
- A página `/teste-conexao` mostra o mesmo resultado no navegador.
- Se o login retornar erro 500 com `SELF_SIGNED_CERT_IN_CHAIN`, o `DATABASE_CA_CERT` está ausente, cortado ou é de outro projeto.

## API

Rotas em `app/api`, com respostas de erro no formato `{ "erro": "mensagem", "campos": { ... } }`. O contrato completo (recursos, campos, códigos de erro e permissões por perfil) está em [`docs/contrato-api.md`](docs/contrato-api.md).

| Grupo | Caminho | Quem acessa |
| --- | --- | --- |
| Contas e sessão | `/api/usuarios`, `/api/login`, `/api/senha/*` | público (com limite de tentativas no login) |
| Cadastro e andamento do voluntário | `/api/mesarios`, `/api/mesarios/{id}/andamento` | o próprio cidadão (só o seu cadastro) |
| Cartório | `/api/cartorio/*` | cartório e administrador |
| Locais e seções (escrita) | `/api/locais-secoes/*` | somente administrador |
| Saúde | `/api/health` | público |

## Estrutura do projeto

```
app/
  (cidadao)/        telas do cidadão (criar-conta, cadastro/*, meus-dados, ...)
  (cartorio)/       telas do cartório e do administrador
  api/              rotas da API
components/         componentes de interface (cidadao/, cartorio/, auth/, govbr/)
lib/
  api/              chamadas da interface à API
  server/           regras de negócio, acesso ao banco, autenticação e validação
db/migrations/      migrações SQL numeradas, com reversão
tests/              roteiro de interface e acessibilidade (Playwright + axe-core)
docs/               modelo de dados, contrato da API e materiais de design
scripts/            criar-admin.mjs e redefinir-senha.mjs
```

## Publicação (Vercel)

1. Importe o repositório em [vercel.com/new](https://vercel.com/new) (framework **Next.js**, raiz `.`, build `npm run build`).
2. Em *Settings → Environment Variables*, cadastre as mesmas variáveis do `.env.local` (para `DATABASE_CA_CERT`, cole o PEM completo, com quebras de linha reais).
3. Faça o deploy e confira `https://SEU-DOMINIO/api/health`.

## Segurança em resumo

- Senhas com bcrypt (custo 12); sessão JWT de 1 hora; o usuário é lido de novo no banco a cada requisição, então perfil e exclusão valem na hora.
- Limite de tentativas de login (por e-mail e por IP) e redefinição de senha por link de uso único, com validade de 30 minutos, guardado só como hash.
- Conexão com o banco com verificação de certificado.
- O título de eleitor aparece mascarado para o cartório.

## Convenções do código (para quem continuar)

- **Padrão visual:** componentes do GOV.BR (`@govbr-ds/webcomponents-react`) e CSS Modules. Não troque o tema sem passar por teste de uso: a divergência estética entre colegas deve ser decidida com usuários.
- **Acessibilidade:** cada página tem seu `metadata.title` (o modelo "Tela — Portal do Mesário" está em `app/layout.tsx`); há link "Pular para o conteúdo" e `<main id="conteudo-principal">` nos dois layouts; estilos globais de foco e alvos mínimos de 24 px em `app/acessibilidade.css`. As cores das etiquetas de situação (`components/cartorio/StatusBadge.module.css`) têm contraste de pelo menos 4,5:1: ao criar uma nova, meça antes. Tabelas usam `DataTable`, que já corrige os papéis ARIA do `br-table`.
- **API:** toda rota do cartório passa por `comEquipe`/`autorizar`, valida a entrada com `zod` (`lib/server/validation`) e responde erro no formato `{ erro, campos? }`.
- **Banco:** SQL direto com `pg`, em `lib/server/db`. Mudou o esquema? Crie uma migração numerada com `.down.sql` e atualize `docs/modelo-de-dados.md`.
- **Estados:** a análise vai de nova a em análise e a apta (a aptidão exige as quatro validações); a alocação vai de `pre_selecionado` a `selecionado`; a convocação nasce `pendente` e passa a `convocado` (ou `cancelado`). Os estados exatos estão em `docs/modelo-de-dados.md`.

## Passagem para a próxima equipe

### Como começar
1. Rode o projeto (seção "Como rodar localmente") e confira `/api/health`.
2. Prepare o local e a seção (SQL acima) e percorra o roteiro da demonstração uma vez, inteiro.
3. Leia [`docs/modelo-de-dados.md`](docs/modelo-de-dados.md) e [`docs/contrato-api.md`](docs/contrato-api.md) antes de mexer na API.
4. Rode o roteiro automatizado ([`tests/README.md`](tests/README.md)) num **banco local de teste** antes e depois de cada mudança grande. Nunca aponte o script de preparo para o banco de produção: ele apaga dados.

### Decisões já tomadas
- A **convocação é simulada**. Enviar mensagem real é uma decisão nova: exige canal (e-mail ou SMS), consentimento e tratamento de falha.
- **Só o administrador** gerencia locais e seções; o cartório apenas consulta e aloca.
- O **protocolo numérico** do cadastro foi retirado: não havia consulta pública que o justificasse. O cidadão acompanha o andamento logado, pela própria conta.
- O cabeçalho do cartório mostra "Eleições Gerais 2026 · 14ª Zona Eleitoral" fixo, sem seletor. Se o sistema atender mais zonas, derive isso do local cadastrado.
- Os dados eleitorais do cidadão (município, zona, seção, local) são **texto livre**, porque dizem onde ele vota, não onde será alocado.

### Próximos passos, em ordem sugerida
1. **Teste de uso** com 3 pessoas sem contato com o portal, 1 do cartório e 1 que use leitor de tela (NVDA, VoiceOver ou TalkBack). Registre na tabela de [`docs/teste-de-uso.md`](docs/teste-de-uso.md) e ajuste o que aparecer. Verificar também aparelho real, zoom de 200 % e alto contraste.
2. **Treinamentos e Relatórios:** definir com o ponto focal o que o cartório precisa ver e implementar (as telas existem, mas só exibem um aviso de espera: `components/cartorio/AwaitingFocalPoint.tsx`).
3. **Segurança** (ainda não feito):
   - cabeçalhos de segurança (CSP, `X-Frame-Options`, etc.) em `next.config.ts`;
   - limite de tentativas em `POST /api/usuarios` e na verificação de CPF (hoje só o login tem);
   - revogação de sessão (o JWT vale 1 hora e não há logout no servidor);
   - definir o tamanho máximo do pool de conexões (`lib/db.ts`) conforme o plano do Supabase;
   - se alguma senha ou chave de banco já foi exposta (chat, print, commit), **rotacione-a** no Supabase e na Vercel.
4. **Histórico mais rico:** hoje é texto livre. Guardar estado anterior e novo, e o motivo, exige migração em `historico_eventos`.
5. **Contas de cartório pela interface:** hoje são criadas direto no banco. Uma tela do administrador para criar e desativar contas evita acesso manual ao banco.
6. **Dados eleitorais por seleção:** oferecer os locais cadastrados (com a opção "outro") no cadastro do cidadão, para evitar variações como "Ibirama" e "ibirama/SC".
7. **Convocação real** (se a decisão for essa): envio por canal oficial, com registro de entrega e de erro.
8. **Consulta de andamento sem login** (se necessária): exige um identificador não sequencial e limite de consultas, para não permitir enumeração.

### Débitos técnicos conhecidos
- As tabelas `mesarios`, `locais_votacao` e `secoes` foram criadas antes das migrações, direto no banco (não existem as migrações `0003` e `0004`). Para recriar o banco do zero, use `docs/modelo-de-dados.md` como referência ou gere o esquema a partir do Supabase.
- Há componentes sem uso depois da troca da tela de Locais e seções: `LocalFormModal`, `SecaoFormModal`, `CandidatosModal` e `SelectField`. Remova ou reaproveite.
- Os testes automatizados são um roteiro de ponta a ponta (Playwright e axe-core). Não há testes unitários nem integração contínua.
- O Lighthouse não foi refeito depois das correções de acessibilidade.
- No celular, o axe ainda aponta o corpo rolável do modal de detalhe da manifestação: ele fica dentro do `br-modal` do GOV.BR e não aceita foco de fora. Vale acompanhar novas versões do componente.
- A versão do Next.js e das dependências do GOV.BR deve ser atualizada com cuidado: o `br-table` e o `br-modal` têm comportamentos que contornamos (ver `DataTable.tsx`).

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [`docs/modelo-de-dados.md`](docs/modelo-de-dados.md) | Tabelas, campos, relacionamentos e estados |
| [`docs/contrato-api.md`](docs/contrato-api.md) | Rotas, campos, códigos de erro e permissões |
| [`db/migrations/README.md`](db/migrations/README.md) | Migrações e como aplicá-las |
| [`docs/teste-de-uso.md`](docs/teste-de-uso.md) | Roteiro do teste com pessoas e registro de validação |
| [`tests/README.md`](tests/README.md) | Como rodar o roteiro automatizado |
