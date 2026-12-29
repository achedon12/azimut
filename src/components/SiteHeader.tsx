import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { path, type RouteKey } from '@/i18n/routes';
import { HeaderControls } from './HeaderControls';
import { Logo } from './Logo';

/**
 * L'en-tête : l'identité à gauche, les trois commandes fréquentes à droite.
 * Tout le reste vit dans le pied de page.
 *
 * Collant, sur un fond presque opaque et un filet : une barre d'instrument se
 * signale par une ligne, pas par une surface ni par une ombre.
 */
export function SiteHeader({
    locale,
    routeKey,
    dictionary,
    readout,
}: {
    locale: Locale;
    routeKey: RouteKey;
    dictionary: Dictionary;
    /** La date de la partie, en bureau et sur l'accueil seulement. */
    readout?: ReactNode;
}) {
    const nav = [
        { key: 'rules' as const, label: dictionary.header.navRules },
        { key: 'archives' as const, label: dictionary.header.navArchives },
        { key: 'about' as const, label: dictionary.header.navAbout },
    ];

    return (
        <header
            className="sticky top-0 z-40 border-b border-line bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] backdrop-blur-[2px]"
            style={{ paddingInline: 'env(safe-area-inset-left) env(safe-area-inset-right)' }}
        >
            <div className="mx-auto flex h-(--header-h) w-full max-w-(--page-max) items-center gap-6 px-(--gutter)">
                <Link href={path('home', locale)} className="-ml-1 flex min-h-11 items-center rounded-[3px] px-1 no-underline">
                    <Logo name={dictionary.header.brand} />
                </Link>

                {/* En bureau, la navigation se lit en toutes lettres. L'état
                    courant est SOULIGNÉ, pas seulement coloré. */}
                <nav aria-label={dictionary.header.navLabel} className="hidden lg:block">
                    <ul className="flex items-center gap-1">
                        {nav.map((item) => (
                            <li key={item.key}>
                                <Link
                                    href={path(item.key, locale)}
                                    aria-current={routeKey === item.key ? 'page' : undefined}
                                    className="inline-flex min-h-11 items-center rounded-[3px] px-3 text-ink-muted no-underline decoration-accent decoration-2 underline-offset-[10px] transition-colors duration-(--dur-quick) hover:text-ink active:bg-sunken aria-[current=page]:text-ink aria-[current=page]:underline"
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className="ml-auto flex items-center gap-1">
                    {readout && (
                        <span className="mr-3 hidden font-serif text-small text-ink-muted italic lg:inline">{readout}</span>
                    )}
                    <HeaderControls locale={locale} routeKey={routeKey} />
                </div>
            </div>
        </header>
    );
}
