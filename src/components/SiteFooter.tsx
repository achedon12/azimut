import Link from 'next/link';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { path, type RouteKey } from '@/i18n/routes';
import { Credits } from './Credits';
import { LocaleSwitcher } from './LocaleSwitcher';
import { ThemeRadio } from './ThemeRadio';

/**
 * Le pied de page porte tout ce que l'en-tête n'a pas : les pages annexes, la
 * langue, le thème, les crédits. En phrases et en lignes, sans points médians
 * ni micro-capitales — le bas de l'écran ne doit pas devenir un bloc de
 * signes.
 *
 * Le sélecteur de langue reste ICI, en liens : c'est ce qui donne aux robots
 * un chemin vers chaque `hreflang`.
 */
export function SiteFooter({
    locale,
    routeKey,
    dictionary,
}: {
    locale: Locale;
    routeKey: RouteKey;
    dictionary: Dictionary;
}) {
    const links = [
        { key: 'home' as const, label: dictionary.rules.back },
        { key: 'rules' as const, label: dictionary.header.navRules },
        { key: 'archives' as const, label: dictionary.header.navArchives },
        { key: 'about' as const, label: dictionary.header.navAbout },
        { key: 'changelog' as const, label: dictionary.changelog.title },
    ];

    return (
        <footer
            className="mt-16 border-t border-line [content-visibility:auto] [contain-intrinsic-size:auto_30rem]"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
            <div className="mx-auto grid w-full max-w-(--page-max) gap-8 px-(--gutter) py-10 lg:grid-cols-[1fr_1.2fr_1.4fr] lg:gap-12">
                <div className="flex flex-col gap-1">
                    <p translate="no" className="font-serif text-h3 font-semibold">
                        {dictionary.header.brand}
                    </p>
                    <p className="text-small text-ink-muted">{dictionary.intro.heading}.</p>
                </div>

                <nav aria-label={dictionary.header.navLabel}>
                    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-2">
                        {links.map((item) => (
                            <li key={item.key}>
                                <Link
                                    href={path(item.key, locale)}
                                    aria-current={routeKey === item.key ? 'page' : undefined}
                                    className="inline-flex min-h-11 items-center text-ink no-underline decoration-accent decoration-2 underline-offset-[6px] transition-colors duration-(--dur-quick) hover:text-accent aria-[current=page]:underline"
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <p className="text-small font-bold text-ink-muted">{dictionary.header.languageLabel}</p>
                        <div className="-ml-2">
                            <LocaleSwitcher locale={locale} routeKey={routeKey} dictionary={dictionary} />
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                        <p className="text-small font-bold text-ink-muted">{dictionary.header.themeLabel}</p>
                        <ThemeRadio dictionary={dictionary} />
                    </div>
                </div>

                <div className="border-t border-line pt-6 lg:col-span-3">
                    <Credits locale={locale} dictionary={dictionary} />
                </div>
            </div>
        </footer>
    );
}
