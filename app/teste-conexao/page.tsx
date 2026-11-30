"use client";

import { useState } from "react";
import styles from "./page.module.css";

type HealthResponse = {
  status: "ok" | "degradado";
  service: string;
  banco: "ok" | "indisponivel";
  autenticacao: "configurada" | "nao_configurada";
  timestamp: string;
};

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const response = value as Record<string, unknown>;

  return (
    (response.status === "ok" || response.status === "degradado") &&
    typeof response.service === "string" &&
    typeof response.banco === "string" &&
    typeof response.autenticacao === "string" &&
    typeof response.timestamp === "string"
  );
}

export default function TesteConexaoPage() {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function checkConnection() {
    setIsChecking(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch("/api/health", { cache: "no-store" });

      const payload: unknown = await response.json().catch(() => null);

      if (!isHealthResponse(payload)) {
        throw new Error(`O servidor respondeu com HTTP ${response.status}.`);
      }

      setResult(payload);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Não foi possível conectar ao servidor.",
      );
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="page-title">
        <p className={styles.eyebrow}>Diagnóstico</p>
        <h1 id="page-title">Teste de conexão</h1>
        <p>
          Esta verificação consulta o servidor do Portal do Mesário, o banco de
          dados e a configuração da autenticação.
        </p>

        <button
          className={styles.button}
          type="button"
          onClick={checkConnection}
          disabled={isChecking}
        >
          {isChecking ? "Verificando..." : "Verificar conexão"}
        </button>

        {result && (
          <div
            className={result.status === "ok" ? styles.success : styles.error}
            role="status"
            aria-live="polite"
          >
            <strong>
              {result.status === "ok"
                ? "Servidor, banco e autenticação funcionando."
                : "Servidor respondeu, mas há um problema."}
            </strong>
            <span>Servidor: {result.service}</span>
            <span>
              Banco de dados:{" "}
              {result.banco === "ok" ? "respondendo" : "indisponível"}
            </span>
            <span>
              Autenticação (JWT):{" "}
              {result.autenticacao === "configurada"
                ? "configurada"
                : "não configurada"}
            </span>
            <span>
              Resposta recebida em{" "}
              {new Date(result.timestamp).toLocaleString("pt-BR")}
            </span>
          </div>
        )}

        {error && (
          <p className={styles.error} role="alert">
            Falha na conexão: {error}
          </p>
        )}
      </section>
    </main>
  );
}
