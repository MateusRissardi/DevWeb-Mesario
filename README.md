# Portal do Mesário Voluntário

Sistema web para o cidadão se manifestar como **mesário voluntário** e para o **cartório eleitoral** analisar, selecionar e convocar essas pessoas para as seções de votação. Projeto da disciplina de Desenvolvimento Web (UDESC, 2026/2), no padrão visual do [Design System GOV.BR](https://www.gov.br/ds/).

**Alunos:** Arthur Velho Cristiano, Jaqueline Mondini e Mateus Rissardi.

> Projeto acadêmico. Não há integração com sistemas da Justiça Eleitoral: o TSE/TRE são a referência de regras e linguagem. **A convocação é simulada**: o cartório a registra no sistema, mas nenhuma mensagem é enviada ao cidadão.

## O que o sistema faz

Há três perfis, cada um com sua área:

| Perfil | Quem é | O que faz |
| --- | --- | --- |
| **Cidadão** (`mesario`) | Quem quer ser mesário | Cria conta, preenche o cadastro (dados pessoais, dados eleitorais, contato), aceita os termos, consulta e atualiza seus dados e retira o interesse. |
| **Cartório** (`cartorio`) | Equipe do cartório eleitoral | Vê o painel, analisa as manifestações (nova → em análise → apta), trata pendências, pré-seleciona e confirma a seleção por seção e função, registra convocações. |
| **Administrador** (`administrador`) | Responsável pelo sistema | Tudo o que o cartório faz, mais o cadastro de **locais de votação e suas seções**. |

O mesmo registro percorre as duas jornadas: o cadastro criado pelo cidadão aparece no painel do cartório, e o que o cartório decide é gravado nas mesmas tabelas.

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
- **Esqueceu a senha de uma conta de teste?** `node scripts/redefinir-senha.mjs <e-mail>`. O script pede a nova senha sem mostrá-la e só altera contas que já existem.

Contas de teste do ambiente de demonstração: `admin@teste.com`, `cartorio@teste.com`, `mesario1@teste.com` e `mesario2@teste.com`. As senhas ficam com o grupo, nunca no repositório.

## Roteiro da demonstração

1. **Cidadão** (`/criar-conta`): cria a conta, preenche os dados, o contato e aceita os termos. A tela de sucesso confirma o registro e "Meus dados" mostra o cadastro.
2. **Cartório** (`/login` com a conta de cartório): em *Manifestações*, a pessoa que acabou de se cadastrar aparece. Abra o detalhe, conclua as quatro validações, marque como **apta**.
3. Em *Voluntários*, use **Encontrar vaga**, escolha uma seção e uma função e **pré-selecione**.
4. Em *Seleção*, revise e **confirme** as pré-seleções.
5. Em *Convocações*, registre a convocação (simulada).
6. *Pendências* mostra o que precisa de atenção (dados incompletos, seção incompleta, possível impedimento). O histórico de cada manifestação registra quem fez cada passo e quando.
7. **Administrador:** em *Locais e seções*, cadastre, edite e exclua locais e seções.

> Em desenvolvimento: o acompanhamento do andamento pelo próprio cidadão (situação, seção, função, data e histórico).

## Verificar se está funcionando

- `GET /api/health` responde `200` com `{ "status": "ok" }` quando o servidor responde, o banco aceita uma consulta e o `JWT_SECRET` está configurado. Se o banco ou a autenticação falharem, responde `503` com `"status": "degradado"` e indica qual parte falhou, sem expor detalhes de erro.
- A página `/teste-conexao` mostra o mesmo resultado no navegador.
- Se o login retornar erro 500 com `SELF_SIGNED_CERT_IN_CHAIN`, o `DATABASE_CA_CERT` está ausente, cortado ou é de outro projeto.

## API

Rotas em `app/api`, com respostas de erro no formato `{ "erro": "mensagem", "campos": { ... } }`. O contrato completo (recursos, campos, códigos de erro e permissões por perfil) está em [`docs/contrato-api.md`](docs/contrato-api.md).

| Grupo | Caminho | Quem acessa |
| --- | --- | --- |
| Contas e sessão | `/api/usuarios`, `/api/login`, `/api/senha/*` | público (com limite de tentativas no login) |
| Cadastro do voluntário | `/api/mesarios` | o próprio cidadão (só o seu cadastro) |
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
