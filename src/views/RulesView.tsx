import type { ReactNode } from 'react';
import { Cartouche } from '@/components/Cartouche';
import { ClockDigits } from '@/components/Countdown';
import { EditorialPage } from '@/components/EditorialPage';
import { ReleveRow } from '@/components/ReleveRow';
import { RoseDeReleve } from '@/components/RoseDeReleve';
import { COUNTRIES } from '@/data/countries';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { path } from '@/i18n/routes';
import { formatDay } from '@/lib/daily';
import { bearing, closeness, distanceKm, sector } from '@/lib/geo';
import { UPDATED } from '@/lib/updated';

// L'exemple des règles : la France proposée, l'Italie à trouver — la même
// silhouette que l'image de partage. Calculé au rendu statique avec les vraies
// fonctions du jeu : il est donc toujours exact, et ce n'est jamais le pays du
// jour.
const FROM = COUNTRIES.find((c) => c.code === 'FR')!;
const TO = COUNTRIES.find((c) => c.code === 'IT')!;
const KM = distanceKm(FROM.center, TO.center);
const DEG = bearing(FROM.center, TO.center);
const CLOSENESS = closeness(KM);

/** Une étape : son numéro (une vraie séquence, celle-là), son texte, et le
 *  composant du jeu qui la montre. */
function Step({ n, title, body, children }: { n: number; title: string; body: string; children: ReactNode }) {
    return (
        <li className="grid gap-5 border-t border-line pt-8 sm:grid-cols-[2.5rem_1fr]">
            <span aria-hidden="true" className="readout flex size-9 items-center justify-center rounded-full border-[1.5px] border-ink text-readout">
                {n}
            </span>
            <div className="flex min-w-0 flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <h2 className="font-sans text-h3 font-bold">{title}</h2>
                    <p className="leading-relaxed">{body}</p>
                </div>
                {children}
            </div>
        </li>
    );
}

export function RulesView({ locale }: { locale: Locale }) {
    const d = getDictionary(locale);
    const [silhouette, guess, heading, daily] = d.rules.steps;
    const depthColors = ['var(--depth-1)', 'var(--depth-2)', 'var(--depth-3)', 'var(--depth-4)', 'var(--depth-5)', 'var(--land)'];

    return (
        <EditorialPage
            heading={d.rules.heading}
            lede={d.rules.lede}
            updated={formatDay(UPDATED.rules, locale)}
            back={{ href: path('home', locale), label: d.rules.back }}
        >
            <p className="mb-8 font-serif text-small text-ink-muted italic">{d.rules.exampleCaption}</p>
            <ol className="flex list-none flex-col gap-10 p-0">
                <Step n={1} title={silhouette!.title} body={silhouette!.body}>
                    <div className="max-w-sm">
                        <Cartouche path={TO.path} state="playing" label={d.game.silhouette} north={d.compassShort.n} landfall={false} />
                    </div>
                </Step>

                <Step n={2} title={guess!.title} body={guess!.body}>
                    <figure className="m-0 flex flex-col gap-2">
                        <ul className="rounded-[3px] border border-line bg-surface px-3 pt-1">
                            <ReleveRow
                                index={0}
                                filled={{
                                    name: FROM.names[locale],
                                    km: KM,
                                    deg: DEG,
                                    direction: sector(DEG),
                                    closeness: CLOSENESS,
                                    correct: false,
                                }}
                                locale={locale}
                                dictionary={d}
                            />
                        </ul>
                        {/* Les trois lectures d'un essai, nommées sous la ligne
                            dans l'ordre où elles y figurent. */}
                        <figcaption className="flex flex-wrap justify-end gap-x-5 gap-y-1 text-small text-ink-muted">
                            <span>{d.game.distance}</span>
                            <span>{d.game.direction}</span>
                            <span>{d.game.closeness}</span>
                        </figcaption>
                    </figure>
                </Step>

                <Step n={3} title={heading!.title} body={heading!.body}>
                    <figure className="m-0 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
                        <div className="size-52 shrink-0">
                            <RoseDeReleve
                                plots={[{ n: 1, km: KM, fromTarget: bearing(TO.center, FROM.center), closeness: CLOSENESS, correct: false }]}
                                compass={{ n: d.compassShort.n, e: d.compassShort.e, s: d.compassShort.s, w: d.compassShort.w }}
                                freshIndex={null}
                                center={null}
                                maskId="regles"
                                locale={locale}
                            />
                        </div>
                        <figcaption className="text-small text-ink-muted">{d.rules.compassCaption}</figcaption>
                    </figure>
                </Step>

                <Step n={4} title={daily!.title} body={daily!.body}>
                    <p aria-hidden="true" className="readout text-readout-lg font-bold">
                        <ClockDigits time="00:00:00" />
                    </p>
                </Step>
            </ol>

            {/* La légende de proximité : l'échelle de sonde, nommée. */}
            <section className="mt-12 border-t border-line pt-8">
                <h2 className="text-h2">{d.rules.depthTitle}</h2>
                <p className="mt-3 leading-relaxed">{d.rules.depthLegend}</p>
                <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {d.rules.depths.map((name, i) => (
                        <li key={name} className="flex items-center gap-3">
                            <span
                                aria-hidden="true"
                                className="h-4 w-8 shrink-0 border border-ink/25"
                                style={{ background: depthColors[i] }}
                            />
                            <span>{name}</span>
                        </li>
                    ))}
                </ol>
            </section>
        </EditorialPage>
    );
}
