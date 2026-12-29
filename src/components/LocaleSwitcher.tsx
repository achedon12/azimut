import Link from 'next/link';
import type { Dictionary } from '@/i18n';
import { LOCALES, LOCALE_NAMES, type Locale } from '@/i18n/config';
import { path, type RouteKey } from '@/i18n/routes';
import { FixMark } from './marks';

// Des liens, et pas un menu déroulant : chaque langue doit rester une URL
// qu'un robot peut suivre, sinon les `hreflang` ne mènent nulle part.
//
// Chaque lien vise la MÊME page dans l'autre langue, slug traduit compris —
// d'où `routeKey`.
//
// Endonymes complets plutôt que « FR · EN » : le nom de sa langue se reconnaît
// même quand on ne lit pas celle de la page.
export function LocaleSwitcher({
    locale,
    routeKey,
    dictionary,
    variant = 'inline',
}: {
    locale: Locale;
    routeKey: RouteKey;
    dictionary: Dictionary;
    /** `inline` dans le pied de page, `list` dans le panneau des réglages. */
    variant?: 'inline' | 'list';
}) {
    if (variant === 'list') {
        return (
            <ul className="flex flex-col">
                {LOCALES.map((candidate) => {
                    const active = candidate === locale;
                    return (
                        <li key={candidate}>
                            <Link
                                href={path(routeKey, candidate)}
                                hrefLang={candidate}
                                lang={candidate}
                                aria-current={active ? 'true' : undefined}
                                className="flex min-h-11 items-center gap-3 rounded-[3px] px-2 text-ink no-underline transition-colors duration-(--dur-quick) hover:bg-sunken active:bg-sunken aria-[current=true]:font-bold"
                            >
                                <FixMark
                                    className="size-5 shrink-0"
                                    ring={active ? 'var(--accent)' : 'var(--line-strong)'}
                                    dot={active ? 'var(--accent)' : 'transparent'}
                                />
                                {LOCALE_NAMES[candidate]}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        );
    }

    return (
        <nav aria-label={dictionary.header.languageLabel}>
            <ul className="flex flex-wrap items-center gap-x-1">
                {LOCALES.map((candidate) => {
                    const active = candidate === locale;
                    return (
                        <li key={candidate}>
                            <Link
                                href={path(routeKey, candidate)}
                                hrefLang={candidate}
                                lang={candidate}
                                aria-current={active ? 'true' : undefined}
                                // ⚠️ Le soulignement est le second signal, non
                                // coloré : la couleur seule est contraire à
                                // WCAG 1.4.1. Réservé à l'état actif — au survol
                                // aussi il se confondrait avec « vous êtes ici ».
                                className={`inline-flex min-h-11 items-center rounded-[3px] px-2 transition-colors duration-(--dur-quick) active:bg-sunken ${
                                    active
                                        ? 'font-bold text-ink underline decoration-accent decoration-2 underline-offset-[6px]'
                                        : 'text-ink-muted no-underline hover:text-ink'
                                }`}
                            >
                                {LOCALE_NAMES[candidate]}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
