'use client';

import { useSyncExternalStore } from 'react';
import { getClock, getClockServerSnapshot, subscribeClock } from '@/lib/clock';
import { nextPuzzleAt } from '@/lib/daily';

// L'échéance ne change qu'une fois par jour : la recalculer à chaque seconde
// reconstruirait un `Intl.DateTimeFormat` soixante fois par minute pour rien.
let deadline = 0;
function nextAt(now: number): number {
    if (now >= deadline) deadline = nextPuzzleAt(new Date(now));
    return deadline;
}

function clock(ms: number): string {
    const total = Math.max(0, Math.floor(ms / 1000));
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}

/** En chasse fixe, le deux-points occupe une case entière et l'heure se
 *  lisait « 07: 30: 00 ». On le resserre. */
export function ClockDigits({ time }: { time: string }) {
    return (
        <>
            {time.split(':').map((part, i) => (
                <span key={i}>
                    {i > 0 && <span className="-mx-[0.18em]">:</span>}
                    {part}
                </span>
            ))}
        </>
    );
}

/** Le temps restant avant la partie suivante — la seule raison de revenir
 *  demain, donc la dernière chose que lit un joueur qui vient de finir.
 *
 *  L'heure en B612 Mono, le reste en texte : le gabarit est découpé autour de
 *  `{time}` plutôt que recomposé en dur, chaque langue plaçant l'heure où sa
 *  grammaire l'exige. Le chiffre change chaque seconde, sans animation. */
export function Countdown({ template, large = false }: { template: string; large?: boolean }) {
    const now = useSyncExternalStore(subscribeClock, getClock, getClockServerSnapshot);

    // Zéro = rendu serveur ou hydratation en cours. Un gabarit plutôt qu'une
    // heure fausse, et il occupe déjà la place définitive.
    const time = now === 0 ? '--:--:--' : clock(nextAt(now) - now);
    const [before = '', after = ''] = template.split('{time}');

    return (
        <p className={`flex flex-wrap items-baseline gap-x-2 text-small text-ink-muted`}>
            {before.trim() && <span>{before.trim()}</span>}
            <span className={`readout text-ink ${large ? 'text-readout-lg font-bold' : 'text-readout'}`}>
                <ClockDigits time={time} />
            </span>
            {after.trim() && <span>{after.trim()}</span>}
        </p>
    );
}
