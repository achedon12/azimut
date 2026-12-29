import type { ReactNode } from 'react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import type { RouteKey } from '@/i18n/routes';
import { BackdropRose } from './BackdropRose';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/**
 * Le châssis de chaque page : lien d'évitement, en-tête, contenu, pied.
 *
 * Même API que l'ancien `Console`, pour que les pages n'aient presque rien à
 * changer. `readout` n'est plus affiché que sur l'accueil : sur une page de
 * contenu, il répétait le <h1> juste en dessous.
 */
export function PageFrame({
    locale,
    routeKey,
    readout,
    children,
}: {
    locale: Locale;
    routeKey: RouteKey;
    /** La date de la partie affichée, à l'accueil. */
    readout?: ReactNode;
    children: ReactNode;
}) {
    const d = getDictionary(locale);

    return (
        <>
            <a
                href="#contenu"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-[3px] focus:bg-accent focus:px-4 focus:py-3 focus:text-accent-ink"
            >
                {d.header.skipToContent}
            </a>

            <BackdropRose />

            <SiteHeader
                locale={locale}
                routeKey={routeKey}
                dictionary={d}
                readout={routeKey === 'home' ? readout : undefined}
            />

            <main id="contenu" className="flex flex-1 flex-col">
                {children}
            </main>

            <SiteFooter locale={locale} routeKey={routeKey} dictionary={d} />
        </>
    );
}
