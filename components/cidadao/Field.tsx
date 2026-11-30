import { useState, type InputHTMLAttributes, type ReactNode } from "react";

import styles from "./Field.module.css";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  obrigatorio?: boolean;
  dica?: string;
  erro?: string;
}

export function TextField({
  id,
  label,
  obrigatorio,
  dica,
  erro,
  ...input
}: Readonly<TextFieldProps>) {
  const [visivel, setVisivel] = useState(false);
  const ehSenha = input.type === "password";
  const dicaId = `${id}-dica`;
  const erroId = `${id}-erro`;
  const descricao =
    [dica && dicaId, erro && erroId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {obrigatorio && (
          <span className={styles.required} aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>

      <div className={styles.inputWrap}>
        <input
          {...input}
          id={id}
          type={ehSenha && visivel ? "text" : input.type}
          className={`${styles.input} ${erro ? styles.inputInvalid : ""} ${ehSenha ? styles.inputSenha : ""}`}
          aria-required={obrigatorio || undefined}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao}
        />
        {ehSenha && (
          <button
            type="button"
            className={styles.olho}
            aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={visivel}
            onClick={() => setVisivel((v) => !v)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
              <circle cx="12" cy="12" r="3" />
              {visivel && <path d="M3 3l18 18" />}
            </svg>
          </button>
        )}
      </div>

      {dica && (
        <p className={styles.hint} id={dicaId}>
          {dica}
        </p>
      )}

      {erro && (
        <p className={styles.error} id={erroId} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}

interface CheckboxFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> {
  id: string;
  children: ReactNode;
}

export function CheckboxField({
  id,
  children,
  ...input
}: Readonly<CheckboxFieldProps>) {
  return (
    <div className={styles.checkbox}>
      <input {...input} id={id} type="checkbox" className={styles.checkboxInput} />
      <label htmlFor={id}>{children}</label>
    </div>
  );
}
