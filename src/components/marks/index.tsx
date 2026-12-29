import type { CSSProperties } from 'react';

/**
 * Le petit jeu d'icônes MÉTIER : ce que lucide ne dessine pas parce que c'est
 * le vocabulaire des cartes marines — rose des vents, point observé, aiguille,
 * jauge de sonde. Même trait que lucide (1,75 sur une grille de 24) pour que
 * les deux familles se côtoient sans se distinguer.
 *
 * Toutes décoratives : `aria-hidden`. L'information qu'elles portent est
 * toujours écrite à côté.
 */

type MarkProps = { className?: string; style?: CSSProperties };

/**
 * Rose des vents à huit pointes : les cardinales pleines, les intercardinales
 * au trait. Le logo et le favicon. La pointe nord prend `north` — le magenta,
 * la couleur que les cartes réservent à la navigation.
 */
export function RoseMark({ className, style, north = 'var(--accent)' }: MarkProps & { north?: string }) {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className={className} style={style}>
            <path
                d="M12 12 16.6 7.4M12 12l4.6 4.6M12 12l-4.6 4.6M12 12 7.4 7.4"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                fill="none"
            />
            <path d="M12 12 14 14 12 22.5 10 14ZM12 12 14 10 22.5 12 14 14ZM12 12 10 14 1.5 12 10 10Z" fill="currentColor" />
            <path d="M12 1.5 14 10 12 12 10 10Z" fill={north} />
            <circle cx="12" cy="12" r="1.4" fill="var(--surface)" />
        </svg>
    );
}

/**
 * Symbole de point observé (« fix ») : un cercle et un point central. Le
 * numéro d'essai est un numéro de POINT, comme sur une carte où l'on reporte
 * ses relèvements.
 */
export function FixMark({
    className,
    style,
    dot = 'currentColor',
    ring = 'currentColor',
    dashed = false,
    filled = false,
}: MarkProps & { dot?: string; ring?: string; dashed?: boolean; filled?: boolean }) {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className={className} style={style}>
            <circle
                cx="12"
                cy="12"
                r="9"
                fill={filled ? dot : 'none'}
                stroke={ring}
                strokeWidth="1.5"
                strokeDasharray={dashed ? '2.4 2.6' : undefined}
            />
            {!filled && !dashed && <circle cx="12" cy="12" r="3.4" fill={dot} />}
        </svg>
    );
}

/** Carré hachuré à 45° : la légende « non trouvé » du registre. */
export function HatchSwatch({ className }: MarkProps) {
    return (
        <span
            aria-hidden="true"
            className={`hatch inline-block border border-line-strong ${className ?? ''}`}
        />
    );
}

/** Petite jauge de sonde à cinq segments, pour les légendes. */
export function SoundingMark({ level, className }: MarkProps & { level: number }) {
    return (
        <span aria-hidden="true" className={`inline-flex gap-[2px] ${className ?? ''}`}>
            {Array.from({ length: 5 }, (_, i) => (
                <span
                    key={i}
                    className="h-1 w-2.5"
                    style={{
                        background: i < level ? `var(--depth-${level})` : 'var(--line)',
                        boxShadow: i < level ? 'inset 0 0 0 1px rgb(19 35 58 / 0.25)' : undefined,
                    }}
                />
            ))}
        </span>
    );
}

/** Une côte et un pavillon : la terre atteinte. */
export function LandfallMark({ className, style }: MarkProps) {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className={className} style={style} fill="none">
            <path
                d="M2 19c2.2-1.6 3.6-1.6 5.2-.6 1.7 1 3 1 4.6-.3 1.4-1.1 2.6-2.9 4.6-3.1 1.9-.2 3.5.9 5.6 2.4"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
            />
            <path d="M12 17V4.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            <path d="M12 4.5h6.5L17 7.25 18.5 10H12Z" fill="currentColor" />
        </svg>
    );
}
