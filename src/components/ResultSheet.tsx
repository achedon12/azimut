'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { Check, Share2 } from 'lucide-react';
import type { Country } from '@/data/countries';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { format } from '@/i18n/format';
import { path } from '@/i18n/routes';
import type { Stats } from '@/lib/stats';
import { Countdown } from './Countdown';
import { LandfallMark } from './marks';
import { StatsPanel } from './StatsPanel';

type GlobeProps = { center: [number, number]; label: string; animate: boolean };

/**
 * La fiche de fin de partie. Elle REMPLACE le champ, qui n'a plus d'objet, et
 * laisse les relevés à leur place : au moment où il gagne, le joueur voit
 * encore le chemin qui l'a mené à la réponse.
 *
 * Aucun fait inventé : continent et population, rien d'autre que ce que porte
 * la table des pays.
 */
export function ResultSheet({
    country,
    won,
    tries,
    isToday,
    stats,
    locale,
    dictionary,
    text,
    landfall,
}: {
    country: Country;
    won: boolean;
    tries: number;
    isToday: boolean;
    stats: Stats;
    locale: Locale;
    dictionary: Dictionary;
    /** Le texte partagé, exactement — inchangé par la refonte. */
    text: string;
    /** Vrai seulement à la transition « en cours → terminée » de la session. */
    landfall: boolean;
}) {
    const d = dictionary;
    const titleRef = useRef<HTMLHeadingElement>(null);
    const previewRef = useRef<HTMLPreElement>(null);
    const [copied, setCopied] = useState(false);
    const [manual, setManual] = useState(false);
    const [previewOpen, setPreviewOpen] = useState(false);
    const [Globe, setGlobe] = useState<ComponentType<GlobeProps> | null>(null);

    // Le globe et la carte du monde arrivent À LA DEMANDE : ils ne pèsent rien
    // sur le premier chargement. Un `import()` dans un effet plutôt que
    // `next/dynamic` : hors ligne, si le morceau n'a jamais été mis en cache,
    // l'échec doit laisser la fiche intacte au lieu de faire tomber la page.
    useEffect(() => {
        let alive = true;
        import('./Globe')
            .then((m) => {
                if (alive) setGlobe(() => m.Globe);
            })
            .catch(() => {});
        return () => {
            alive = false;
        };
    }, []);

    // Le champ vient de disparaître sous le doigt : le focus irait sur
    // <body>. On le pose sur le titre, sans faire défiler la page.
    useEffect(() => {
        if (landfall) titleRef.current?.focus({ preventScroll: true });
    }, [landfall]);

    async function share() {
        // Sur mobile, la feuille de partage du système d'abord : c'est là que
        // le joueur veut envoyer son résultat.
        if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ text })) {
            try {
                await navigator.share({ text });
                return;
            } catch (error) {
                // Partage annulé : le joueur a changé d'avis, rien à faire.
                if (error instanceof DOMException && error.name === 'AbortError') return;
            }
        }
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Presse-papiers refusé (permission, contexte non sécurisé) : on
            // ouvre l'aperçu et on sélectionne le texte, prêt à copier à la
            // main — plutôt que de ne rien faire.
            setManual(true);
            setPreviewOpen(true);
            requestAnimationFrame(() => {
                const node = previewRef.current;
                if (!node) return;
                const range = document.createRange();
                range.selectNodeContents(node);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
            });
        }
    }

    const population =
        country.population > 0
            ? format(d.game.population, {
                  // `compact` plutôt que le chiffre exact : « 67 M » situe,
                  // « 67 059 887 » donne une fausse précision à une estimation.
                  count: new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
                      country.population,
                  ),
              })
            : null;

    return (
        <section aria-labelledby="fin-titre" className="sheet flex flex-col gap-6">
            <header className="flex flex-col gap-1">
                <h2
                    id="fin-titre"
                    ref={titleRef}
                    tabIndex={-1}
                    className={`flex items-center gap-3 outline-none ${won ? 'text-hero text-win' : 'text-h1'}`}
                >
                    {won && <LandfallMark className="size-[0.8em] shrink-0" />}
                    {won ? d.game.landfall : format(d.game.lost, { country: country.names[locale] })}
                </h2>
                {won && (
                    <p className="font-serif text-h2 font-semibold">
                        {tries === 1 ? d.game.wonOne : format(d.game.won, { count: tries })}
                    </p>
                )}
                {/* Nommé même après une victoire : la silhouette seule laisse
                    un doute. */}
                {won && (
                    <p className="text-ink-muted">{format(d.game.answerWas, { country: country.names[locale] })}</p>
                )}
            </header>

            {/* La fiche : le globe tourné vers le pays, et ce que l'on sait de
                lui. C'est le moment où l'on apprend — surtout quand on a perdu. */}
            <div className="flex items-center gap-5">
                <div className="size-[120px] shrink-0 lg:size-[160px]">
                    {Globe ? (
                        <Globe
                            center={country.center}
                            label={`${d.country.located} — ${country.names[locale]}`}
                            animate={landfall}
                        />
                    ) : (
                        <div aria-hidden="true" className="size-full rounded-full border border-ink bg-sunken" />
                    )}
                </div>
                <dl className="flex flex-col gap-2">
                    <div>
                        <dt className="text-micro text-ink-muted">{d.country.continent}</dt>
                        <dd className="m-0 font-semibold">{d.continents[country.continent]}</dd>
                    </div>
                    {population && (
                        <div>
                            <dt className="text-micro text-ink-muted">{d.country.population}</dt>
                            <dd className="m-0 font-semibold">{population}</dd>
                        </div>
                    )}
                </dl>
            </div>

            <div className="flex flex-col gap-2">
                <button type="button" onClick={share} className="btn btn-primary h-14 w-full text-body">
                    {copied ? (
                        <Check aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    ) : (
                        <Share2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    )}
                    {copied ? d.game.copied : d.game.share}
                </button>
                <span aria-live="polite" className="sr-only">
                    {copied ? d.game.copied : manual ? d.game.copyManually : ''}
                </span>
                {manual && <p className="text-small font-bold">{d.game.copyManually}</p>}
                {/* L'aperçu du texte EXACT qui sera copié : on sait ce qu'on
                    envoie avant de l'envoyer. Fermé par défaut. */}
                <details
                    open={previewOpen}
                    onToggle={(e) => setPreviewOpen(e.currentTarget.open)}
                    className="group text-small"
                >
                    <summary className="inline-flex min-h-11 cursor-pointer items-center text-ink-muted underline decoration-line-strong underline-offset-[3px] hover:text-ink">
                        {d.game.sharePreview}
                    </summary>
                    <pre
                        ref={previewRef}
                        className="readout mt-1 overflow-x-auto rounded-[3px] border border-line bg-sunken p-3 text-[0.875rem] leading-snug whitespace-pre-wrap select-all"
                    >
                        {text}
                    </pre>
                </details>
            </div>

            {isToday ? (
                <>
                    <Countdown template={d.game.nextIn} large />
                    <div className="border-t border-line pt-4">
                        <StatsPanel stats={stats} dictionary={d} highlight={won ? tries : null} compact />
                    </div>
                </>
            ) : (
                <div className="flex flex-col gap-1">
                    <p className="text-small text-ink-muted">{d.game.archiveExcluded}</p>
                    <Link href={path('archives', locale)} className="link inline-flex min-h-11 items-center self-start">
                        {d.game.seeArchives}
                    </Link>
                </div>
            )}
        </section>
    );
}
