import type { Dictionary } from '@/i18n';
import { format } from '@/i18n/format';
import { depthStep } from '@/lib/depth';
import type { Compass } from '@/lib/geo';
import { Tight } from './Tight';

export type Releve = {
    name: string;
    km: number;
    /** Cap EXACT, en degrés : l'aiguille ne s'arrondit plus au secteur. */
    deg: number;
    direction: Compass;
    closeness: number;
    correct: boolean;
};

/** Le cadran de l'aiguille : un cercle et huit graduations. */
const DIAL_TICKS = Array.from({ length: 8 }, (_, i) => {
    const a = (i * 45 * Math.PI) / 180;
    const r1 = i % 2 === 0 ? 9.5 : 10.5;
    return `M${(r1 * Math.sin(a)).toFixed(2)} ${(-r1 * Math.cos(a)).toFixed(2)}L${(12 * Math.sin(a)).toFixed(2)} ${(-12 * Math.cos(a)).toFixed(2)}`;
}).join('');

/** L'aiguille losangée : moitié nord pleine (le cap), moitié sud au trait. */
function Needle({ deg }: { deg: number }) {
    return (
        <svg aria-hidden="true" viewBox="-14 -14 28 28" className="size-7 shrink-0">
            <circle r="12" fill="none" stroke="var(--line-strong)" strokeWidth="1" />
            <path d={DIAL_TICKS} stroke="var(--ink-muted)" strokeWidth="1" />
            <g className="needle" style={{ '--deg': `${deg.toFixed(1)}deg` } as React.CSSProperties}>
                {/* Sans peinture : il donne au groupe une boîte symétrique
                    autour du pivot — voir `.needle` dans `globals.css`. */}
                <circle r="12" fill="none" />
                <path d="M0 -10.5 3 0H-3Z" fill="var(--accent)" />
                <path d="M3 0 0 10.5-3 0Z" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1" strokeLinejoin="round" />
            </g>
            <circle r="1.6" fill="var(--ink)" />
        </svg>
    );
}

/** Le numéro de point : un cercle à l'encre, le numéro dedans. */
function PointNumber({ n, state }: { n: number; state: 'filled' | 'correct' | 'next' | 'empty' }) {
    const ring =
        state === 'correct'
            ? 'border-win bg-win text-win-soft'
            : state === 'next'
              ? 'border-accent text-accent border-[1.5px]'
              : state === 'empty'
                ? 'border-dashed border-line-strong text-ink-muted'
                : 'border-ink text-ink';
    return (
        <span
            aria-hidden="true"
            className={`readout flex size-7 shrink-0 items-center justify-center rounded-full border-[1.5px] text-readout-sm ${ring}`}
        >
            {n}
        </span>
    );
}

/**
 * La jauge de sonde : cinq segments, autant de pleins que le palier. La
 * couleur n'est JAMAIS seule — on compte les segments, ce qui survit à tous
 * les daltonismes et aux niveaux de gris.
 */
function Gauge({ closeness, correct }: { closeness: number; correct: boolean }) {
    const level = correct ? 5 : depthStep(closeness);
    const fill = correct ? 'var(--win)' : `var(--depth-${level})`;
    return (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 flex h-1 gap-[2px]">
            {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className="relative flex-1 bg-line">
                    {i < level && (
                        <span
                            className="gauge-fill absolute inset-0"
                            style={
                                {
                                    background: fill,
                                    // Un liseré d'encre : les paliers pâles
                                    // n'atteindraient pas 3:1 sur le papier.
                                    boxShadow: 'inset 0 0 0 1px rgb(19 35 58 / 0.25)',
                                    '--i': i,
                                } as React.CSSProperties
                            }
                        />
                    )}
                </span>
            ))}
        </span>
    );
}

/**
 * Une ligne de relevé — remplie, en attente, ou l'exemple de première visite.
 *
 * Les six sont affichées DÈS LE DÉPART, à hauteur fixe : la tâche est visible
 * d'un coup d'œil, et la page ne bouge jamais quand un essai arrive.
 *
 * Plus de boîte à bord fin autour de chaque essai : c'est la jauge, en bas,
 * qui sépare une ligne de la suivante — et elle porte une information.
 */
export function ReleveRow({
    index,
    filled,
    next = false,
    fresh = false,
    flash = 0,
    example = false,
    locale,
    dictionary,
}: {
    index: number;
    filled?: Releve;
    /** La ligne qu'on s'apprête à remplir : elle s'annonce. */
    next?: boolean;
    /** L'essai qui vient d'être joué : lui seul s'anime. */
    fresh?: boolean;
    /** Incrémenté quand un doublon désigne cette ligne : elle clignote. */
    flash?: number;
    /** La ligne d'exemple de la première visite, cerclée de pointillés (pas
     *  estompée : le texte doit garder son contraste). */
    example?: boolean;
    locale: string;
    dictionary: Dictionary;
}) {
    const n = index + 1;
    const d = dictionary;

    if (!filled) {
        return (
            <li className="relative flex min-h-14 items-center gap-3">
                <PointNumber n={n} state={next ? 'next' : 'empty'} />
                <span aria-hidden="true" className={`h-0 flex-1 border-b border-dashed ${next ? 'border-accent' : 'border-line-strong'}`} />
            </li>
        );
    }

    // `Intl` formate les milliers selon la langue : un séparateur figé serait
    // faux dans trois langues sur quatre.
    const km = new Intl.NumberFormat(locale).format(filled.km);
    const summary = filled.correct
        ? format(d.game.rowSummaryCorrect, { n, country: filled.name })
        : format(d.game.rowSummary, {
              n,
              country: filled.name,
              km,
              direction: d.compass[filled.direction],
              closeness: filled.closeness,
          });

    return (
        <li
            aria-hidden={example || undefined}
            className={`relative isolate flex min-h-14 items-center gap-2 pb-1 xs:gap-3 ${fresh ? 'fresh' : ''} ${filled.correct ? 'bg-win-soft' : ''} ${example ? 'rounded-[3px] px-2 outline-1 outline-offset-2 outline-line-strong outline-dashed' : ''}`}
        >
            {flash > 0 && <span key={flash} aria-hidden="true" className="flash pointer-events-none absolute inset-0" />}

            <PointNumber n={n} state={filled.correct ? 'correct' : 'filled'} />

            {/* Le nom n'est JAMAIS tronqué à une ligne : c'est le repère du
                joueur. « Zentralafrikanische Republik » passe sur deux. */}
            <span
                aria-hidden="true"
                className="row-name line-clamp-2 min-w-0 flex-1 leading-tight font-semibold break-words hyphens-auto"
            >
                {filled.name}
            </span>

            <span aria-hidden="true" className="flex shrink-0 items-baseline justify-end gap-1 text-right">
                <span className="readout text-readout">
                    <Tight text={km} />
                </span>
                <span className="text-micro text-ink-muted">km</span>
            </span>

            <span aria-hidden="true" className="flex w-8 shrink-0 flex-col items-center gap-0.5">
                {filled.correct ? (
                    <svg viewBox="-14 -14 28 28" className="size-7">
                        <circle r="11" fill="var(--win)" />
                        <circle r="4" fill="var(--win-soft)" />
                    </svg>
                ) : (
                    <>
                        <Needle deg={filled.deg} />
                        <span className="readout text-[0.8125rem] leading-none text-ink-muted">
                            {d.compassShort[filled.direction]}
                        </span>
                    </>
                )}
            </span>

            {/* La proximité, en encre : jamais colorée, la couleur est dans la
                jauge. */}
            <span aria-hidden="true" className="readout w-[5ch] shrink-0 text-right text-readout font-bold">
                <Tight text={`${filled.closeness}\u00a0%`} />
            </span>

            <span className="sr-only">{summary}</span>
            <Gauge closeness={filled.closeness} correct={filled.correct} />
        </li>
    );
}
