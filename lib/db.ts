import { Pool } from 'pg';

const certificadoCa = process.env.DATABASE_CA_CERT;
let connectionString = process.env.DATABASE_URL;

if (connectionString) {
  const url = new URL(connectionString);
  for (const parametro of [
    'ssl',
    'sslmode',
    'sslcert',
    'sslkey',
    'sslrootcert',
    'sslnegotiation',
    'uselibpqcompat',
  ]) {
    url.searchParams.delete(parametro);
  }
  connectionString = url.toString();
}

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: true,
    ...(certificadoCa ? { ca: certificadoCa } : {}),
  },
});

// Conexão ociosa derrubada pelo servidor (reinício, limite do pooler): sem este
// tratador o Node derruba o processo e despeja o objeto da conexão no log.
pool.on('error', (erro) => {
  console.error('[pg] erro em conexão ociosa:', erro.message);
});

export default pool;