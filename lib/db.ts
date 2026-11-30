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

export default pool;