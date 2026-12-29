import type { ReactNode } from 'react';
import Link from 'next/link';
import { RoseMark } from './marks';

/**
 * Le gabarit commun des pages de texte : règles, à propos, nouveautés,
 * mentions légales, confidentialité.
 *
 * Une colonne de lecture de 66 caractères, alignée à gauche sur le logo de
 * l'en-tête — fin des colonnes de 448 et 576 px qui ne s'alignaient sur rien.
 * En bureau, la marge de droite porte un petit cartouche de page : une rose au
 * trait et la date de dernière mise à jour. Décoratif, masqué en mobile.
 */
export function EditorialPage({
    heading,
    lede,
    updated,
    back,
    children,
}: {
    heading: string;
    lede: string;
    /** Déjà formatée dans la langue de la page. */
    updated?: string;
    back?: { href: string; label: string };
    children: ReactNode;
}) {
    return (
        <div className="mx-auto grid w-full max-w-(--page-max) gap-10 px-(--gutter) py-10 lg:grid-cols-12 lg:py-14">
            <article className="max-w-[66ch] lg:col-span-8">
                <h1 className="text-h1">{heading}</h1>
                <p className="mt-4 text-[1.25rem] leading-snug text-ink-muted">{lede}</p>
                <div className="mt-10">{children}</div>
                {back && (
                    <Link href={back.href} className="btn btn-secondary mt-10">
                        {back.label}
                    </Link>
                )}
            </article>

            <aside aria-hidden="true" className="hidden lg:col-span-3 lg:col-start-10 lg:block">
                <div className="sticky top-[calc(var(--header-h)+3.5rem)] flex flex-col items-start gap-3 border-l border-line pl-6">
                    <RoseMark className="size-24 text-line" north="var(--line-strong)" />
                    {updated && <p className="readout text-readout-sm text-ink-muted">{updated}</p>}
                </div>
            </aside>
        </div>
    );
}

/** Les sections d'une page de texte : un intitulé, une réponse — ce que <dl>
 *  décrit exactement. Intitulés en casse de phrase, corps à l'encre. */
export function Sections({ children }: { children: ReactNode }) {
    return <dl className="flex flex-col gap-8">{children}</dl>;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-2">
            <dt className="text-h3 font-bold">{title}</dt>
            <dd className="m-0 leading-relaxed text-pretty">{children}</dd>
        </div>
    );
}
