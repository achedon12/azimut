import Link from 'next/link';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { format } from '@/i18n/format';
import { path } from '@/i18n/routes';
import { COUNTRIES } from '@/data/countries';

/**
 * Le texte de présentation, sous le jeu.
 *
 * Tout le reste de l'accueil est produit par le navigateur : sans lui la page
 * ne compte que 66 mots indexables, ce qui ne se positionne sur rien.
 *
 * Placé APRÈS le jeu — un joueur qui revient ne doit pas avoir à le franchir —
 * et dans la colonne de lecture, alignée à gauche sur le logo.
 */
export function Intro({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
    const d = dictionary.intro;

    return (
        <section className="mx-auto mt-12 w-full max-w-(--page-max) px-(--gutter) [content-visibility:auto] [contain-intrinsic-size:auto_28rem]">
            <div className="max-w-[66ch] border-t border-line pt-10">
                <h2 className="text-h2">{d.heading}</h2>
                <div className="mt-4 flex flex-col gap-4 leading-relaxed text-ink-muted">
                    {d.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{format(paragraph, { count: COUNTRIES.length })}</p>
                    ))}
                </div>
                <Link href={path('rules', locale)} className="link mt-5 inline-flex min-h-11 items-center">
                    {d.rulesLink}
                </Link>
            </div>
        </section>
    );
}
