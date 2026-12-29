import { Fragment } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { format } from '@/i18n/format';
import { path } from '@/i18n/routes';
import { APP_VERSION, AUTHOR, HUB_URL } from '@/lib/site';

const linkClass = 'text-ink underline decoration-line-strong underline-offset-[3px] transition-colors duration-(--dur-quick) hover:text-accent hover:decoration-accent';

/** Le jeton `{author}` devient un lien. Découper la phrase en dur autour du
 *  nom marcherait en français et casserait dans les autres langues. */
function AuthorLine({ template }: { template: string }) {
    const parts = template.split('{author}');
    return (
        <>
            {parts.map((part, i) => (
                <Fragment key={i}>
                    {part}
                    {i < parts.length - 1 && (
                        <a href={AUTHOR.site} rel="author" className={linkClass}>
                            {AUTHOR.name}
                        </a>
                    )}
                </Fragment>
            ))}
        </>
    );
}

/**
 * Les crédits, en phrases courtes, une idée par ligne. Plus de points médians :
 * ce sont des retours à la ligne qui séparent.
 */
export function Credits({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
    return (
        <div className="flex flex-col gap-1.5 text-micro text-ink-muted">
            <p>
                <AuthorLine template={dictionary.footer.madeBy} />.{' '}
                {/* Le lien retour vers le panneau : c'est lui qui fait circuler
                    les joueurs d'un jeu à l'autre. */}
                <a href={HUB_URL} className={linkClass}>
                    {dictionary.footer.otherGames}
                </a>
                .
            </p>
            <p>{dictionary.footer.data}</p>
            <p className="-my-2 flex flex-wrap gap-x-5 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
                {/* Le numéro de version MÈNE au journal : c'est là qu'on clique
                    quand on se demande ce qui a changé. */}
                <Link href={path('changelog', locale)} className={linkClass}>
                    {format(dictionary.footer.versionLabel, { version: APP_VERSION })}
                </Link>
                {/* Obligatoires, et attendues en pied de page : c'est là qu'on
                    les cherche. */}
                <Link href={path('legal', locale)} className={linkClass}>
                    {dictionary.legal.title}
                </Link>
                <Link href={path('privacy', locale)} className={linkClass}>
                    {dictionary.privacy.title}
                </Link>
            </p>
        </div>
    );
}
