import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ThemeScript } from '@/components/ThemeScript';
import { fontVariables } from '@/fonts';
import { getDictionary } from '@/i18n';
import { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES } from '@/i18n/config';
import { path } from '@/i18n/routes';
import './globals.css';

// ⚠️ `global-not-found` et pas un `not-found.tsx` de groupe : avec deux layouts
// racine, Next ne sait pas lequel composer et met SA page d'erreur intégrée
// dans `out/404.html`. Cette page-ci contourne les layouts, elle importe donc
// elle-même les styles, les polices et le script de thème.
const dictionary = getDictionary(DEFAULT_LOCALE);

export const metadata: Metadata = {
    title: dictionary.notFound.title,
    description: dictionary.notFound.body,
    robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
    // L'export ne produit qu'UNE page 404, servie pour toutes les langues :
    // les quatre retours sont la seule façon de la rendre utile sans détection
    // JavaScript, qui exclurait les visiteurs sans script.
    const returns = LOCALES.map((locale) => ({
        locale,
        name: LOCALE_NAMES[locale],
        label: getDictionary(locale).notFound.back,
        href: path('home', locale),
    }));

    return (
        <html lang={DEFAULT_LOCALE} className={fontVariables} suppressHydrationWarning>
            <body className="flex min-h-dvh flex-col antialiased">
                <ThemeScript />
                <main className="relative mx-auto w-full max-w-(--page-max) flex-1 overflow-hidden px-(--gutter) py-12 lg:py-20">
                    {/* Hors carte : des isobathes, une rose dont l'aiguille
                        cherche le nord une fois puis renonce. Aucun script —
                        cette page doit marcher sans JavaScript. */}
                    <svg aria-hidden="true" viewBox="0 0 400 220" className="h-auto w-full max-w-[26rem]" fill="none">
                        <g stroke="var(--water-line)" strokeWidth="1.5">
                            <path d="M8 60C60 20 130 34 170 70s110 40 160 6 60-30 62-28" />
                            <path d="M4 104c50-30 110-26 150 6s120 52 180 14 56-34 62-30" opacity="0.8" />
                            <path d="M10 152c46-26 96-30 140 0s126 40 186 8 52-24 58-22" opacity="0.6" />
                            <path d="M20 196c40-18 90-20 130 2s120 26 176 4 58-18 66-14" opacity="0.4" />
                        </g>
                        <g transform="translate(200 110)">
                            <circle r="62" fill="var(--bg)" stroke="var(--ink)" strokeWidth="1.5" />
                            <circle r="54" stroke="var(--line)" strokeWidth="1" />
                            <path
                                d="M0-62v8M0 62v-8M-62 0h8M62 0h-8M43.8-43.8l-5.6 5.6M-43.8 43.8l5.6-5.6M43.8 43.8l-5.6-5.6M-43.8-43.8l5.6 5.6"
                                stroke="var(--ink-muted)"
                                strokeWidth="1.5"
                            />
                            <g className="seek">
                                <circle r="46" fill="none" />
                                <path d="M0-44 7 0H-7Z" fill="var(--accent)" />
                                <path d="M7 0 0 44-7 0Z" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.25" strokeLinejoin="round" />
                            </g>
                            <circle r="3" fill="var(--ink)" />
                        </g>
                    </svg>

                    <p aria-hidden="true" className="mt-8 font-serif text-hero font-semibold text-ink italic">
                        {dictionary.notFound.offChart}
                    </p>
                    <h1 className="mt-3 text-h2">{dictionary.notFound.title}</h1>
                    <p className="mt-3 max-w-[50ch] text-[1.25rem] leading-snug text-ink-muted">{dictionary.notFound.body}</p>

                    <ul className="mt-10 flex max-w-xl flex-col border-y border-line">
                        {returns.map((item) => (
                            <li key={item.locale} className="border-b border-line last:border-b-0">
                                <Link
                                    href={item.href}
                                    hrefLang={item.locale}
                                    lang={item.locale}
                                    className="group flex min-h-14 items-center justify-between gap-4 text-ink no-underline transition-colors duration-(--dur-quick) hover:text-accent active:bg-sunken"
                                >
                                    <span>
                                        <span className="font-bold">{item.name}</span>
                                        <span className="text-ink-muted"> — {item.label}</span>
                                    </span>
                                    <ChevronRight
                                        aria-hidden="true"
                                        className="size-5 shrink-0 text-ink-muted transition-transform duration-(--dur-quick) group-hover:translate-x-1"
                                        strokeWidth={1.75}
                                    />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </main>
            </body>
        </html>
    );
}
