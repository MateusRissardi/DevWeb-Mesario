import pool from "@/lib/db";

export const dynamic = "force-dynamic";

const LIMITE_BANCO_MS = 3000;

async function bancoRespondendo(): Promise<boolean> {
  try {
    await Promise.race([
      pool.query("SELECT 1"),
      new Promise((_, rejeitar) =>
        setTimeout(() => rejeitar(new Error("tempo esgotado")), LIMITE_BANCO_MS),
      ),
    ]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Saúde do serviço: confirma que o servidor responde, que o banco aceita uma
 * consulta e que o segredo de autenticação (JWT) está configurado.
 * Não expõe detalhes de erro nem valores de configuração.
 */
export async function GET() {
  const banco = await bancoRespondendo();
  const autenticacao = (process.env.JWT_SECRET?.length ?? 0) >= 32;
  const ok = banco && autenticacao;

  return Response.json(
    {
      status: ok ? "ok" : "degradado",
      service: "Portal do Mesário",
      banco: banco ? "ok" : "indisponivel",
      autenticacao: autenticacao ? "configurada" : "nao_configurada",
      timestamp: new Date().toISOString(),
    },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
