import type { Dictionary } from '@/i18n';
import { MAX_GUESSES } from '@/lib/daily';
import type { Stats } from '@/lib/stats';
import { FixMark } from './marks';
import { Tight } from './Tight';

function Figure({ value, label }: { value: string; label: string }) {
    return (
        <div className="flex min-w-0 flex-col items-start gap-1.5">
            <span className="readout text-readout-lg font-bold">
                <Tight text={value} />
            </span>
            {/* `hyphens` : « Trefferquote » ou « Serie » tiennent dans une
                colonne de 80 px si le navigateur peut couper — il le fait
                correctement parce que la page porte le bon `lang`. */}
            <span className="text-micro text-ink-muted hyphens-auto">{label}</span>
        </div>
    );
}

/**
 * Le journal de bord : c'est lui qui donne au jeu une mémoire d'un jour sur
 * l'autre — une série à ne pas casser, un score à battre.
 *
 * Deux formes : `full` dans le panneau ouvert depuis l'en-tête, `compact` dans
 * la fiche de fin de partie (les quatre chiffres seulement).
 */
export function StatsPanel({
    stats,
    dictionary,
    highlight,
    compact = false,
}: {
    stats: Stats;
    dictionary: Dictionary;
    /** Nombre d'essais de la partie qui vient de se terminer, pour la mettre
     *  en avant dans la répartition. */
    highlight: number | null;
    compact?: boolean;
}) {
    const d = dictionary.stats;
    const rate = stats.played === 0 ? 0 : Math.round((stats.wins / stats.played) * 100);
    // La barre la plus longue sert d'échelle. Le plancher à 1 évite une
    // division par zéro.
    const peak = Math.max(1, ...stats.distribution);

    return (
        <section aria-label={d.title} className="flex w-full flex-col gap-6">
            <div className="grid grid-cols-4 gap-3">
                <Figure value={String(stats.played)} label={d.played} />
                <Figure value={`${rate}\u00a0%`} label={d.winRate} />
                <Figure value={String(stats.streak)} label={d.streak} />
                <Figure value={String(stats.maxStreak)} label={d.maxStreak} />
            </div>

            {!compact &&
                (stats.wins === 0 ? (
                    // Six barres « 0 » sur une première partie perdue : un écran
                    // de zéros qui ne dit rien. Une phrase, à la place.
                    <p className="text-small text-ink-muted">{d.empty}</p>
                ) : (
                    <div className="flex flex-col gap-2">
                        <h3 className="text-h3 font-bold">{d.distribution}</h3>
                        <ol className="flex flex-col gap-1.5">
                            {Array.from({ length: MAX_GUESSES }, (_, i) => {
                                const count = stats.distribution[i] ?? 0;
                                const mine = highlight === i + 1;
                                return (
                                    <li key={i} className="flex items-center gap-3">
                                        <span className="readout w-3 text-readout-sm text-ink-muted">{i + 1}</span>
                                        {/* Une sonde : la barre descend dans
                                            l'eau, plus ou moins loin. */}
                                        <div className="flex h-5 flex-1 items-center bg-sunken">
                                            <div
                                                className="relative h-full"
                                                style={{
                                                    // Un filet visible même à zéro :
                                                    // une barre absente se lit comme
                                                    // un bug d'affichage.
                                                    width: count === 0 ? '2px' : `${(count / peak) * 100}%`,
                                                    background: mine ? 'var(--win)' : 'var(--depth-2)',
                                                }}
                                            >
                                                {mine && (
                                                    <FixMark
                                                        className="absolute top-1/2 right-0 size-4 translate-x-1/2 -translate-y-1/2"
                                                        filled
                                                        dot="var(--surface)"
                                                        ring="var(--win)"
                                                    />
                                                )}
                                            </div>
                                        </div>
                                        <span className="readout w-6 text-right text-readout-sm">{count}</span>
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                ))}
        </section>
    );
}
