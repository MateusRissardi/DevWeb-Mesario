// Define uma nova senha para uma conta JÁ EXISTENTE (uso local, contas de teste).
// A senha NÃO vai na linha de comando: o script pede e não mostra o que você digita.
//
//   node scripts/redefinir-senha.mjs admin@teste.com
//
// Usa o mesmo .env.local do projeto (DATABASE_URL e DATABASE_CA_CERT) e o mesmo bcrypt (custo 12).
import { createRequire } from "node:module";
import readline from "node:readline";
const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());
const bcrypt = require("bcryptjs");
const pg = require("pg");

const falhar = (m) => { console.error(m); process.exit(1); };
const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!email) falhar("Uso: node scripts/redefinir-senha.mjs <e-mail>");
if (!process.env.DATABASE_URL) falhar("DATABASE_URL não carregada. Rode na raiz do projeto, onde está o .env.local.");

// Um único leitor para as duas perguntas; o que você digita não aparece na tela.
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: Boolean(process.stdin.isTTY) });
let mudo = false;
const escreverOriginal = rl._writeToOutput?.bind(rl);
if (escreverOriginal) rl._writeToOutput = (t) => { if (!mudo) escreverOriginal(t); };
const linhas = [];
let pendente = null;
rl.on("line", (l) => { if (pendente) { const r = pendente; pendente = null; r(l); } else linhas.push(l); });
rl.on("close", () => { if (pendente) { const r = pendente; pendente = null; r(""); } });
function perguntaOculta(texto) {
  process.stdout.write(texto);
  mudo = true;
  return new Promise((resolve) => {
    const pronto = (l) => { mudo = false; process.stdout.write("\n"); resolve(l); };
    if (linhas.length) pronto(linhas.shift()); else pendente = pronto;
  });
}

const senha = await perguntaOculta("Nova senha (10+ caracteres, maiúscula, minúscula e número): ");
const confirma = await perguntaOculta("Repita a senha: ");
rl.close();
if (senha !== confirma) falhar("As senhas não conferem. Nada foi alterado.");
if (senha.length < 10 || Buffer.byteLength(senha, "utf8") > 72 || !/[a-z]/.test(senha) || !/[A-Z]/.test(senha) || !/[0-9]/.test(senha))
  falhar("A senha deve ter de 10 a 72 bytes, com minúscula, maiúscula e número. Nada foi alterado.");

const url = new URL(process.env.DATABASE_URL);
for (const p of ["ssl","sslmode","sslcert","sslkey","sslrootcert","sslnegotiation","uselibpqcompat"]) url.searchParams.delete(p);
const ca = process.env.DATABASE_CA_CERT;
const pool = new pg.Pool({ connectionString: url.toString(), ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) } });
try {
  const hash = await bcrypt.hash(senha, 12);
  const r = await pool.query("UPDATE usuarios SET senha_hash = $1 WHERE email = $2 RETURNING id, papel", [hash, email]);
  if (r.rowCount === 0) falhar(`Não existe conta com o e-mail ${email}. Nada foi alterado.`);
  await pool.query("DELETE FROM tentativas_login WHERE email = $1", [email]).catch(() => {});
  console.log(`Senha de ${email} (${r.rows[0].papel}) atualizada.`);
} finally {
  await pool.end();
}
