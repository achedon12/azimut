'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { format } from '@/i18n/format';
import { path } from '@/i18n/routes';
import { buildMonthGrid, shiftMonth, weekdayNames } from '@/lib/calendar';
import { EPOCH, MAX_GUESSES, countryOfDay, formatDay, playableDays } from '@/lib/daily';
import { DAY_PARAM, getServerSnapshot, getSnapshot, guessesFor, subscribe } from '@/lib/gameStore';

type Status = 'won' | 'lost' | 'playing' | 'new';

function statusOf(day: string): { status: Status; tries: number } {
    const guesses = guessesFor(day);
    if (guesses.length === 0) return { status: 'new', tries: 0 };
    const target = countryOfDay(day).code;
    if (guesses.includes(target)) return { status: 'won', tries: guesses.indexOf(target) + 1 };
    return { status: guesses.length >= MAX_GUESSES ? 'lost' : 'playing', tries: guesses.length };
}

/** Quatre statuts, QUATRE FORMES : aplat de terre et chiffre (trouvé),
 *  hachures (non trouvé), contour pointillé (en cours), vide (à jouer). Un
 *  joueur daltonien — ou une capture en niveaux de gris — distingue la forme
 *  là où deux teintes se confondent. */
const CELL: Record<Status, string> = {
    won: 'bg-land font-bold text-ink',
    lost: 'hatch text-ink',
    playing: 'text-ink outline-2 -outline-offset-[5px] outline-dashed outline-accent',
    new: 'text-ink',
};

function Swatch({ status, label }: { status: Status; label: string }) {
    return (
        <span className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-4 border border-line-strong ${CELL[status]} outline-offset-[-3px]`} />
            {label}
        </span>
    );
}

function Step({
    onSelect,
    label,
    icon: Icon,
}: {
    /** `null` quand le mois visé sort des bornes. */
    onSelect: (() => void) | null;
    label: string;
    icon: typeof ChevronLeft;
}) {
    // Hors bornes : un bouton DÉSACTIVÉ plutôt qu'absent, sinon les quatre
    // commandes se déplacent d'un mois à l'autre sous le doigt.
    return (
        <button
            type="button"
            disabled={onSelect === null}
            onClick={onSelect ?? undefined}
            aria-label={label}
            className="icon-btn border border-line text-ink enabled:hover:border-accent disabled:cursor-not-allowed disabled:border-transparent disabled:text-line-strong disabled:hover:bg-transparent"
        >
            <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </button>
    );
}

/** Six semaines, toujours : un mois de cinq lignes et un mois de six ont
 *  ainsi la même hauteur, et la page ne saute pas d'un mois à l'autre. */
const CELLS = 42;

/**
 * Le registre des parties passées.
 *
 * Une grille mensuelle et non une liste : c'est ce qui permet d'aller à une
 * date précise. Chaque case est un LIEN vers `/?d=…` — une partie passée se met
 * en favori et se partage.
 *
 * Filets partagés plutôt que 35 carrés arrondis : un tableau des marées, un
 * journal de bord — la même famille que le reste de la table à cartes.
 */
export function ArchiveView({ locale }: { locale: Locale }) {
    const d = getDictionary(locale);

    // Le jour d'aujourd'hui dépend du fuseau : il n'existe qu'après hydratation.
    const { day: today } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const [month, setMonth] = useState<string | null>(null);

    // ⚠️ Avant hydratation, le MÊME registre, vide : même grille de 42 cases,
    // mêmes commandes. Sans cette réserve, la page s'allongeait d'un coup au
    // montage et le décalage cumulé montait à 0,287 — très au-dessus du seuil
    // de 0,1. Ici il est nul, par construction.
    const shown = today ? (month ?? today.slice(0, 7)) : null;
    const firstMonth = EPOCH.slice(0, 7);
    const currentMonth = today?.slice(0, 7) ?? '';
    const grid = shown ? buildMonthGrid(shown) : null;

    const all = today ? playableDays(today) : [];
    const done = all.filter((day) => statusOf(day).status !== 'new').length;

    const stepTo = (delta: number): string | null => {
        if (!shown) return null;
        const target = shiftMonth(shown, delta);
        return target < firstMonth || target > currentMonth ? null : target;
    };

    const monthLabel = shown ? formatDay(`${shown}-01`, locale, { month: 'long', year: 'numeric' }) : '';
    const longNames = Array.from({ length: 7 }, (_, i) =>
        new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))),
    );

    const cells: ReactNode[] = [];
    if (grid && today) {
        for (let i = 0; i < grid.firstWeekday; i++) cells.push(<span key={`avant-${i}`} aria-hidden="true" />);
        for (const day of grid.days) {
            const playable = day >= EPOCH && day <= today;
            const number = Number(day.slice(8));
            if (!playable) {
                // ⚠️ Pas d'opacité sur le texte : elle tombait sous 4,5:1. Un
                // jour injouable se distingue par son FOND en creux et par
                // l'absence de lien.
                cells.push(
                    <span key={day} aria-hidden="true" className="readout flex items-center justify-center bg-sunken text-readout-sm text-ink-muted">
                        {number}
                    </span>,
                );
                continue;
            }
            const { status, tries } = statusOf(day);
            const title =
                status === 'won'
                    ? tries === 1
                        ? d.archives.statusWonOne
                        : format(d.archives.statusWon, { count: tries })
                    : status === 'lost'
                      ? d.archives.statusLost
                      : status === 'playing'
                        ? d.archives.statusPlaying
                        : d.archives.statusNew;
            const isToday = day === today;
            cells.push(
                <Link
                    key={day}
                    href={`${path('home', locale)}?${DAY_PARAM}=${day}`}
                    aria-current={isToday ? 'date' : undefined}
                    className={`readout relative flex items-center justify-center text-readout-sm no-underline transition-shadow duration-(--dur-quick) hover:shadow-[inset_0_0_0_2px_var(--accent)] active:bg-sunken ${CELL[status]} ${
                        isToday ? 'shadow-[inset_0_0_0_2px_var(--lamp)]' : ''
                    }`}
                >
                    {number}
                    {status === 'won' && (
                        <sup aria-hidden="true" className="absolute top-1 right-1.5 text-[0.6875rem] leading-none font-bold">
                            {tries}
                        </sup>
                    )}
                    <span className="sr-only">{` — ${formatDay(day, locale)} : ${title}${isToday ? ` (${d.archives.today})` : ''}`}</span>
                </Link>,
            );
        }
    }
    while (cells.length < CELLS) cells.push(<span key={`apres-${cells.length}`} aria-hidden="true" />);

    const steps = [
        { delta: -12, icon: ChevronsLeft, label: d.archives.prevYear },
        { delta: -1, icon: ChevronLeft, label: d.archives.prevMonth },
    ];
    const stepsAfter = [
        { delta: 1, icon: ChevronRight, label: d.archives.nextMonth },
        { delta: 12, icon: ChevronsRight, label: d.archives.nextYear },
    ];

    return (
        <div className="mx-auto grid w-full max-w-(--page-max) gap-10 px-(--gutter) py-10 lg:grid-cols-12 lg:py-14">
            <header className="flex flex-col gap-3 lg:col-span-5">
                <h1 className="text-h1">{d.archives.title}</h1>
                <p className="text-lg text-ink-muted">{d.archives.lede}</p>
                {/* Réservé même vide : le compteur n'existe qu'après hydratation. */}
                <p className="readout min-h-6 text-readout text-ink">
                    {today ? format(d.archives.countPlayed, { done, total: all.length }) : '\u00a0'}
                </p>
                <p className="mt-4 hidden max-w-[44ch] text-small text-ink-muted lg:block">{d.archives.note}</p>
            </header>

            <section aria-label={monthLabel || d.archives.heading} className="flex w-full flex-col gap-4 lg:col-span-7 lg:max-w-[36rem] lg:justify-self-end">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        {steps.map(({ delta, icon, label }) => {
                            const target = stepTo(delta);
                            return <Step key={delta} onSelect={target ? () => setMonth(target) : null} label={label} icon={icon} />;
                        })}
                    </div>
                    <p aria-live="polite" className="font-serif text-h3 font-semibold first-letter:uppercase">
                        {monthLabel}
                    </p>
                    <div className="flex items-center gap-2">
                        {stepsAfter.map(({ delta, icon, label }) => {
                            const target = stepTo(delta);
                            return <Step key={delta} onSelect={target ? () => setMonth(target) : null} label={label} icon={icon} />;
                        })}
                    </div>
                </div>

                <div role="group" aria-label={monthLabel} className="grid grid-cols-7 border-t border-l border-line bg-surface">
                    {weekdayNames(locale).map((name, i) => (
                        <span key={name} className="border-r border-b border-line py-1.5 text-center text-micro text-ink-muted">
                            <abbr title={longNames[i]} className="no-underline">
                                {name.replace('.', '').slice(0, 2)}
                            </abbr>
                        </span>
                    ))}
                    {cells.map((cell, i) => (
                        <div key={i} className="grid aspect-square min-h-11 border-r border-b border-line [&>*]:col-start-1 [&>*]:row-start-1">
                            {cell}
                        </div>
                    ))}
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-2 text-small text-ink-muted">
                    <Swatch status="won" label={d.archives.legendWon} />
                    <Swatch status="lost" label={d.archives.legendLost} />
                    <Swatch status="playing" label={d.archives.legendPlaying} />
                    <Swatch status="new" label={d.archives.legendNew} />
                    <span className="flex items-center gap-2">
                        <span aria-hidden="true" className="size-4 border border-line-strong shadow-[inset_0_0_0_2px_var(--lamp)]" />
                        {d.archives.today}
                    </span>
                </div>

                <p className="text-small text-ink-muted lg:hidden">{d.archives.note}</p>
            </section>
        </div>
    );
}
