"use client";

import { useRouter } from "next/navigation";

import { useAutenticacao } from "@/lib/api/auth";

import StatusBadge, {
    StatusBadgeType,
} from "./StatusBadge";

import styles from "./LocationsAttentionCard.module.css";

export interface LocationAttentionRow {
    id: number;
    name: string;
    filled: number;
    total: number;
    vacancies: number;
}

interface LocationsAttentionCardProps {
    rows: readonly LocationAttentionRow[];
}

export default function LocationsAttentionCard({
    rows,
}: Readonly<LocationsAttentionCardProps>) {
    const router = useRouter();
    const auth = useAutenticacao();
    const titleId = "locations-attention-title";

    return (
        <section
            className={styles.card}
            aria-labelledby={titleId}
        >
            <header className={styles.header}>
                <h2 className={styles.title} id={titleId}>
                    Locais que precisam de atenção
                </h2>

                {auth?.usuario.papel === "administrador" && (
                    <div className={styles.actions}>
                        <button
                            className={`br-button circle small ${styles.iconButton}`}
                            type="button"
                            aria-label="Pesquisar locais"
                            onClick={() => router.push("/cartorio/locais-secoes#busca-locais")}
                        >
                            <img
                                className={styles.icon}
                                src="/assets/icons/search.svg"
                                alt=""
                                aria-hidden="true"
                            />
                        </button>

                        <button
                            className={`br-button circle small ${styles.iconButton}`}
                            type="button"
                            aria-label="Gerenciar locais e seções"
                            onClick={() => router.push("/cartorio/locais-secoes")}
                        >
                            <img
                                className={styles.icon}
                                src="/assets/icons/footer/more.svg"
                                alt=""
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                )}
            </header>

            <div className={styles.tableViewport}>
                <table className={styles.table}>
                    <colgroup>
                        <col className={styles.localColumn} />
                        <col className={styles.filledColumn} />
                        <col className={styles.vacanciesColumn} />
                        <col className={styles.statusColumn} />
                    </colgroup>

                    <thead>
                        <tr>
                            <th scope="col">Local</th>
                            <th scope="col">Preenchidos</th>
                            <th scope="col">Vagas</th>
                            <th className={styles.sortedHeader} scope="col">
                                Situação
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={4}>Nenhum local com vagas abertas.</td>
                            </tr>
                        )}
                        {rows.map((location) => (
                            <tr key={location.id}>
                                <td className={styles.locationName}>
                                    {location.name}
                                </td>

                                <td className={styles.centered}>
                                    {location.filled}/{location.total}
                                </td>

                                <td className={styles.centered}>
                                    {location.vacancies}
                                </td>

                                <td className={styles.centered}>
                                    <StatusBadge
                                        status={StatusBadgeType.LocalCritico}
                                        label="Atenção"
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {auth?.usuario.papel === "administrador" && (
                <footer className={styles.footer}>
                    <button
                        className={`br-button primary small ${styles.viewAllButton}`}
                        type="button"
                        onClick={() => router.push("/cartorio/locais-secoes")}
                    >
                        Ver todos os locais
                    </button>
                </footer>
            )}
        </section>
    );
}