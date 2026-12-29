import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { path } from '@/i18n/routes';
import { EditorialPage } from '@/components/EditorialPage';
import { FixMark } from '@/components/marks';
import { Tight } from '@/components/Tight';
import { formatDay } from '@/lib/daily';
import { UPDATED } from '@/lib/updated';

/**
 * Le journal des versions, en entrées de journal de bord.
 *
 * ⚠️ La plus récente EN PREMIER dans le dictionnaire : personne ne fait défiler
 * trois ans de notes pour savoir ce qui a changé cette semaine.
 *
 * Les dates passent par `formatDay` plutôt que d'être écrites en toutes lettres
 * dans les dictionnaires : un « 21 août 2026 » recopié quatre fois finirait par
 * diverger, et le format d'écriture d'une date n'est pas le même d'une langue à
 * l'autre.
 */
export function ChangelogView({ locale }: { locale: Locale }) {
    const d = getDictionary(locale);

    return (
        <EditorialPage
            heading={d.changelog.heading}
            lede={d.changelog.lede}
            updated={formatDay(UPDATED.changelog, locale)}
            back={{ href: path('home', locale), label: d.changelog.back }}
        >
            <ol className="flex list-none flex-col gap-12 p-0">
                {d.changelog.entries.map((entry) => (
                    <li key={entry.version} className="flex flex-col gap-4">
                        <header className="flex flex-col gap-2">
                            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="readout rounded-full border border-line-strong px-2.5 py-1 text-readout-sm">
                                    <Tight text={entry.version} />
                                </span>
                                <time dateTime={entry.date} className="font-serif text-small text-ink-muted italic">
                                    {formatDay(entry.date, locale)}
                                </time>
                            </p>
                            <h2 className="text-h2">{entry.title}</h2>
                        </header>
                        <ul className="flex flex-col gap-2.5 leading-relaxed">
                            {entry.changes.map((change) => (
                                <li key={change} className="flex gap-3 text-pretty">
                                    <FixMark className="mt-[0.4em] size-2.5 shrink-0 text-accent" />
                                    <span>{change}</span>
                                </li>
                            ))}
                        </ul>
                    </li>
                ))}
            </ol>
        </EditorialPage>
    );
}
