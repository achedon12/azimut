'use client';

import { useId, useMemo, useState, useSyncExternalStore } from 'react';
import { CalendarClock, Lightbulb, Maximize2 } from 'lucide-react';
import { Cartouche } from '@/components/Cartouche';
import { Dialog } from '@/components/Dialog';
import { GuessInput } from '@/components/GuessInput';
import { ReleveRow } from '@/components/ReleveRow';
import { ResultSheet } from '@/components/ResultSheet';
import { RoseDeReleve, type Plot } from '@/components/RoseDeReleve';
import { COUNTRIES } from '@/data/countries';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { format } from '@/i18n/format';
import { MAX_GUESSES, countryOfDay, dayKey, formatDay } from '@/lib/daily';
import { bearing, closeness, distanceKm, sector } from '@/lib/geo';
import { addGuess, getServerSnapshot, getSnapshot, selectDay, subscribe } from '@/lib/gameStore';
import { getStatsServerSnapshot, getStatsSnapshot, subscribeStats } from '@/lib/statsStore';
import { shareText } from '@/lib/share';
import { SITE_URL } from '@/lib/site';
import { loadAll } from '@/lib/storage';

/** L'exemple de première visite : la France proposée, l'Italie cherchée. Les
 *  mêmes pays que les règles, et jamais le pays du jour. */
function example() {
    const from = COUNTRIES.find((c) => c.code === 'FR')!;
    const to = COUNTRIES.find((c) => c.code === 'IT')!;
    const km = distanceKm(from.center, to.center);
    const deg = bearing(from.center, to.center);
    return { from, km, deg, direction: sector(deg), closeness: closeness(km) };
}

const SAMPLE = example();

export function GameView({ locale }: { locale: Locale }) {
    const d = getDictionary(locale);

    // L'état vit hors de React — voir `lib/gameStore`.
    const { day, guesses, isToday } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const stats = useSyncExternalStore(subscribeStats, getStatsSnapshot, getStatsServerSnapshot);
    // Le JOUR pour lequel l'indice a été demandé : sans lui, l'indice resterait
    // affiché en passant à une autre partie depuis le calendrier.
    const [hintFor, setHintFor] = useState<string | null>(null);
    const [chartOpen, setChartOpen] = useState(false);
    const [flash, setFlash] = useState<{ index: number; n: number }>({ index: -1, n: 0 });

    // Ce que la SESSION a trouvé en arrivant sur ce jour. Les moments animés
    // — aiguille, tracé, « Terre ! » — ne se jouent que pour ce qui arrive
    // ENSUITE : jamais au montage, jamais au rechargement d'une partie finie,
    // jamais à l'ouverture d'une archive terminée.
    //
    // Mis à jour PENDANT le rendu, quand le jour change : c'est la façon
    // documentée de dériver un état d'une valeur précédente, sans effet ni ref.
    const [base, setBase] = useState<{ day: string; count: number } | null>(null);
    if (day && base?.day !== day) setBase({ day, count: guesses.length });
    const seen = base?.day === day ? base.count : guesses.length;

    const rawId = useId();
    const maskId = `trace${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

    const target = useMemo(() => (day ? countryOfDay(day) : null), [day]);

    const rows = useMemo(() => {
        if (!target) return [];
        return guesses.map((code) => {
            const country = COUNTRIES.find((c) => c.code === code)!;
            const km = distanceKm(country.center, target.center);
            const deg = bearing(country.center, target.center);
            return {
                country,
                km,
                deg,
                // ⚠️ Pour la ROSE seulement : l'essai vu depuis la cible. Voir
                // `RoseDeReleve`. Les lignes et le partage gardent `deg`.
                fromTarget: bearing(target.center, country.center),
                direction: sector(deg),
                closeness: closeness(km),
                correct: country.code === target.code,
            };
        });
    }, [guesses, target]);

    // Aucune partie nulle part : c'est une première visite. Dérivé de
    // l'historique, aucune clé de stockage en plus.
    const firstVisit = useMemo(() => (day ? Object.keys(loadAll()).length === 0 : false), [day]);

    const won = rows.some((r) => r.correct);
    const over = won || guesses.length >= MAX_GUESSES;
    const remaining = MAX_GUESSES - guesses.length;
    const freshIndex = guesses.length > seen ? guesses.length - 1 : null;
    const landfall = over && guesses.length > seen;

    const plots: Plot[] = rows.map((r, i) => ({
        n: i + 1,
        km: r.km,
        fromTarget: r.fromTarget,
        closeness: r.closeness,
        correct: r.correct,
    }));
    const compass = {
        n: d.compassShort.n,
        e: d.compassShort.e,
        s: d.compassShort.s,
        w: d.compassShort.w,
    };
    const roseCenter = over && target ? { path: target.path, fill: won ? 'var(--win)' : 'var(--land)' } : null;

    // Une seule région d'annonce : chaque essai y est dit en phrase complète
    // — distance, direction, proximité — puis les essais restants. Un joueur
    // aveugle n'a plus à aller relire la liste après chaque proposition.
    let announcement = '';
    if (target && guesses.length > seen) {
        const r = rows[rows.length - 1]!;
        if (over) {
            announcement = won
                ? `${rows.length === 1 ? d.game.wonOne : format(d.game.won, { count: rows.length })} ${format(d.game.answerWas, { country: target.names[locale] })}.`
                : `${format(d.game.lost, { country: target.names[locale] })}.`;
        } else {
            const line = format(d.game.rowSummary, {
                n: rows.length,
                country: r.country.names[locale],
                km: new Intl.NumberFormat(locale).format(r.km),
                direction: d.compass[r.direction],
                closeness: r.closeness,
            });
            announcement = `${line}. ${format(remaining === 1 ? d.game.attemptsLeft : d.game.attemptsLeftPlural, { count: remaining })}.`;
        }
    }

    const text =
        day && over
            ? shareText({
                  title: d.meta.title,
                  puzzle: formatDay(day, locale),
                  lines: rows.map((r) => ({ km: r.km, direction: r.direction, correct: r.correct })),
                  maxGuesses: MAX_GUESSES,
                  url: SITE_URL,
                  won,
                  streak: stats.streak,
              })
            : '';

    const remainingLine = target && (
        <span className="flex flex-wrap items-center gap-x-3">
            <span>{format(remaining === 1 ? d.game.attemptsLeft : d.game.attemptsLeftPlural, { count: remaining })}</span>
            {/* L'indice n'apparaît qu'après trois essais, et il faut le
                demander : proposé d'emblée, il retirerait sa difficulté au jeu ;
                jamais proposé, il laisse abandonner sur un pays qu'on ne
                pouvait pas situer. */}
            {guesses.length >= 3 &&
                (hintFor === day ? (
                    <span className="inline-flex h-7 items-center rounded-full bg-sunken px-3 font-bold text-ink">
                        {format(d.country.hintGiven, { continent: d.continents[target.continent] })}
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => setHintFor(day)}
                        className="-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-[3px] px-2 font-bold text-accent transition-colors duration-(--dur-quick) hover:bg-sunken active:bg-sunken"
                    >
                        <Lightbulb aria-hidden="true" className="size-4" strokeWidth={1.75} />
                        {d.game.hintAsk}
                    </button>
                ))}
        </span>
    );

    const rose = (compact: boolean) => (
        <RoseDeReleve
            plots={plots}
            compass={compass}
            compact={compact}
            freshIndex={freshIndex}
            center={roseCenter}
            maskId={`${maskId}${compact ? 'c' : 'f'}`}
            locale={locale}
        />
    );

    return (
        <div className="flex flex-col">
            {/* Bandeau d'archive, pleine largeur sous l'en-tête. Sans lui, rien
                ne distingue une partie d'un autre jour de celle du jour, et un
                joueur croirait avoir déjà trouvé la réponse du jour. */}
            {day && !isToday && (
                <div className="border-b border-line-strong bg-sunken">
                    <div className="mx-auto flex w-full max-w-(--page-max) flex-wrap items-center justify-between gap-x-4 px-(--gutter) py-1">
                        <span className="flex items-center gap-2 py-2">
                            <CalendarClock aria-hidden="true" className="size-5 shrink-0 text-lamp" strokeWidth={1.75} />
                            {format(d.game.archiveNotice, { date: formatDay(day, locale) })}
                        </span>
                        <button
                            type="button"
                            onClick={() => selectDay(dayKey())}
                            className="-mx-2 inline-flex min-h-11 items-center rounded-[3px] px-2 font-bold text-accent transition-colors duration-(--dur-quick) hover:bg-surface active:bg-surface"
                        >
                            {d.game.backToToday}
                        </button>
                    </div>
                </div>
            )}

            <div className="mx-auto w-full max-w-(--page-max) px-(--gutter)">
                {/* La date, en mobile — en bureau elle est dans l'en-tête.
                    Hauteur réservée : elle n'existe qu'après hydratation. */}
                <p
                    className={`flex h-10 items-end font-serif text-small italic lg:hidden ${isToday ? 'text-ink-muted' : 'text-lamp'}`}
                >
                    {day ? formatDay(day, locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''}
                </p>

                <div className="grid gap-6 pt-3 pb-4 lg:grid-cols-12 lg:gap-10 lg:pt-10">
                    <div className="lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:col-span-7 lg:self-start">
                        <Cartouche
                            path={target?.path ?? null}
                            state={!target ? 'pending' : won ? 'won' : over ? 'lost' : 'playing'}
                            label={d.game.silhouette}
                            countryName={target?.names[locale]}
                            north={d.compassShort.n}
                            landfall={landfall}
                            medallion={!!target}
                        >
                            {/* Le médaillon : la rose imprimée dans le coin du
                                cartouche, comme sur une carte. Elle s'agrandit
                                à la demande. En bureau, elle a sa colonne. */}
                            {target && (
                                <button
                                    type="button"
                                    onClick={() => setChartOpen(true)}
                                    className="absolute right-4 bottom-4 z-[3] size-[104px] rounded-full border border-line-strong bg-surface p-1 transition-transform duration-(--dur-press) active:translate-y-px lg:hidden"
                                >
                                    {rose(true)}
                                    <Maximize2
                                        aria-hidden="true"
                                        className="absolute -top-1 -left-1 size-6 rounded-full border border-line-strong bg-surface p-1 text-ink"
                                        strokeWidth={1.75}
                                    />
                                    <span className="sr-only">{d.game.expandChart}</span>
                                </button>
                            )}
                        </Cartouche>
                    </div>

                    <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
                        <div className={`flex flex-col gap-2 ${over ? 'sr-only' : ''}`}>
                            <h1 className="text-h1">{d.game.prompt}</h1>
                            {/* La règle en une phrase, tant que rien n'a été
                                proposé : sans elle un nouvel arrivant ne peut
                                pas deviner ce que produit un essai. */}
                            {guesses.length === 0 && <p className="text-ink-muted">{d.game.hint}</p>}
                        </div>

                        <div className="mx-auto hidden aspect-square w-full max-w-[20rem] lg:block">{rose(false)}</div>

                        {!over ? (
                            <GuessInput
                                countries={COUNTRIES}
                                locale={locale}
                                dictionary={d}
                                disabled={!day}
                                guessed={guesses}
                                remainingLine={remainingLine}
                                onGuess={(code) => addGuess(code)}
                                onDuplicate={(code) =>
                                    setFlash((f) => ({ index: guesses.indexOf(code), n: f.n + 1 }))
                                }
                            />
                        ) : (
                            target && (
                                <ResultSheet
                                    country={target}
                                    won={won}
                                    tries={guesses.length}
                                    isToday={isToday}
                                    stats={stats}
                                    locale={locale}
                                    dictionary={d}
                                    text={text}
                                    landfall={landfall}
                                />
                            )
                        )}

                        {firstVisit && guesses.length === 0 && (
                            <p className="-mb-3 font-serif text-small text-ink-muted italic">{d.game.legendExample}</p>
                        )}

                        {/* Toujours les six, à hauteur fixe dès le rendu
                            serveur : voir `ReleveRow`. */}
                        <ol className="flex flex-col gap-1">
                            {Array.from({ length: MAX_GUESSES }, (_, i) => {
                                const r = rows[i];
                                if (!r && i === 0 && firstVisit && guesses.length === 0) {
                                    return (
                                        <ReleveRow
                                            key="exemple"
                                            index={0}
                                            example
                                            filled={{
                                                name: SAMPLE.from.names[locale],
                                                km: SAMPLE.km,
                                                deg: SAMPLE.deg,
                                                direction: SAMPLE.direction,
                                                closeness: SAMPLE.closeness,
                                                correct: false,
                                            }}
                                            locale={locale}
                                            dictionary={d}
                                        />
                                    );
                                }
                                return (
                                    <ReleveRow
                                        key={i}
                                        index={i}
                                        next={!over && i === rows.length}
                                        fresh={i === freshIndex}
                                        flash={flash.index === i ? flash.n : 0}
                                        filled={
                                            r && {
                                                name: r.country.names[locale],
                                                km: r.km,
                                                deg: r.deg,
                                                direction: r.direction,
                                                closeness: r.closeness,
                                                correct: r.correct,
                                            }
                                        }
                                        locale={locale}
                                        dictionary={d}
                                    />
                                );
                            })}
                        </ol>
                    </div>
                </div>
            </div>

            <p aria-live="polite" className="sr-only">
                {announcement}
            </p>

            <Dialog open={chartOpen} onClose={() => setChartOpen(false)} title={d.game.chartTitle} closeLabel={d.header.close}>
                <div className="mx-auto aspect-square w-full max-w-[22rem] p-2">{rose(false)}</div>
            </Dialog>
        </div>
    );
}
