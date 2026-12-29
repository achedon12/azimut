'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, Flame, Settings } from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { format } from '@/i18n/format';
import { path, type RouteKey } from '@/i18n/routes';
import { MAX_GUESSES, countryOfDay, dayKey } from '@/lib/daily';
import { getServerSnapshot, getSnapshot, guessesFor, subscribe } from '@/lib/gameStore';
import { getStatsServerSnapshot, getStatsSnapshot, subscribeStats } from '@/lib/statsStore';
import { ClearData } from './ClearData';
import { Countdown } from './Countdown';
import { Dialog } from './Dialog';
import { LocaleSwitcher } from './LocaleSwitcher';
import { OfflineBadge } from './OfflineBadge';
import { StatsPanel } from './StatsPanel';
import { ThemeRadio } from './ThemeRadio';

/** Vrai quand la partie DU JOUR est terminée — c'est elle seule qui compte
 *  dans les statistiques, et c'est elle qu'attend le compte à rebours. */
function todayResult(): { over: boolean; tries: number | null } {
    const today = dayKey();
    const guesses = guessesFor(today);
    const target = countryOfDay(today).code;
    const won = guesses.includes(target);
    return {
        over: won || guesses.length >= MAX_GUESSES,
        tries: won ? guesses.indexOf(target) + 1 : null,
    };
}

/**
 * Les commandes de l'en-tête : le journal de bord, les archives, les réglages.
 *
 * Le journal et les réglages sont des PANNEAUX, pas des pages : aucune URL
 * nouvelle, rien à indexer, et ils s'ouvrent au-dessus de la partie en cours
 * sans la quitter.
 */
export function HeaderControls({ locale, routeKey }: { locale: Locale; routeKey: RouteKey }) {
    const d = getDictionary(locale);
    const stats = useSyncExternalStore(subscribeStats, getStatsSnapshot, getStatsServerSnapshot);
    // Abonné au jeu pour que le panneau suive une partie qui se termine
    // pendant qu'il est fermé.
    const { day } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const [panel, setPanel] = useState<'stats' | 'settings' | null>(null);

    const today = day ? todayResult() : { over: false, tries: null };
    const streakLabel = format(d.stats.streakBadge, { count: stats.streak });

    return (
        <>
            <OfflineBadge label={d.header.offline} hint={d.header.offlineHint} />

            {/* Largeur FIXE : la puce de série n'existe qu'après hydratation,
                et un bouton qui s'élargit pousserait tout l'en-tête. */}
            <button
                type="button"
                onClick={() => setPanel('stats')}
                title={d.header.stats}
                className="icon-btn w-16"
            >
                {stats.streak > 0 ? (
                    <span className="inline-flex h-7 items-center gap-1 rounded-full border border-lamp px-2 text-lamp">
                        <Flame aria-hidden="true" className="size-4" strokeWidth={1.75} />
                        <span className="readout text-readout-sm font-bold">{stats.streak}</span>
                    </span>
                ) : (
                    <BookOpen aria-hidden="true" className="size-5" strokeWidth={1.75} />
                )}
                <span className="sr-only">
                    {stats.streak > 0 ? `${d.header.stats}, ${streakLabel}` : d.header.stats}
                </span>
            </button>

            {/* En bureau, les archives sont dans la navigation textuelle. */}
            <Link
                href={path('archives', locale)}
                aria-current={routeKey === 'archives' ? 'page' : undefined}
                className="icon-btn aria-[current=page]:text-accent lg:hidden"
            >
                <CalendarDays aria-hidden="true" className="size-5" strokeWidth={1.75} />
                <span className="sr-only">{d.header.navArchives}</span>
            </Link>

            <button
                type="button"
                onClick={() => setPanel('settings')}
                className="icon-btn"
            >
                <Settings aria-hidden="true" className="size-5" strokeWidth={1.75} />
                <span className="sr-only">{d.header.settings}</span>
            </button>

            <Dialog
                open={panel === 'stats'}
                onClose={() => setPanel(null)}
                title={d.stats.panelTitle}
                closeLabel={d.header.close}
            >
                <div className="flex flex-col gap-6 pt-4">
                    <StatsPanel stats={stats} dictionary={d} highlight={today.tries} />
                    {today.over && (
                        <div className="border-t border-line pt-4">
                            <Countdown template={d.game.nextIn} />
                        </div>
                    )}
                </div>
            </Dialog>

            <Dialog
                open={panel === 'settings'}
                onClose={() => setPanel(null)}
                title={d.settings.title}
                closeLabel={d.header.close}
            >
                <div className="flex flex-col gap-6 pt-4">
                    <section className="flex flex-col gap-2">
                        <h3 className="text-h3 font-bold">{d.settings.theme}</h3>
                        <ThemeRadio dictionary={d} />
                    </section>
                    <section className="flex flex-col gap-1">
                        <h3 className="text-h3 font-bold">{d.settings.language}</h3>
                        <LocaleSwitcher locale={locale} routeKey={routeKey} dictionary={d} variant="list" />
                    </section>
                    <section className="flex flex-col gap-3 border-t border-line pt-4">
                        <h3 className="text-h3 font-bold">{d.settings.data}</h3>
                        <p className="text-small text-ink-muted">{d.data.body}</p>
                        <ClearData dictionary={d} />
                    </section>
                </div>
            </Dialog>
        </>
    );
}
