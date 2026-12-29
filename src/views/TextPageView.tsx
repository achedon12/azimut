import { Fragment } from 'react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { path } from '@/i18n/routes';
import { EditorialPage, Section, Sections } from '@/components/EditorialPage';
import { formatDay } from '@/lib/daily';
import { AUTHOR, HOST } from '@/lib/site';
import { UPDATED } from '@/lib/updated';

const LINK = 'link';

/**
 * Remplace les jetons d'un paragraphe par leurs valeurs.
 *
 * Le nom de l'auteur devient un LIEN, les coordonnées de l'hébergeur du texte
 * simple. Les dictionnaires ne portent que des chaînes, et chaque langue place
 * ces éléments là où sa grammaire l'exige — découper la phrase en dur
 * marcherait en français et casserait ailleurs.
 */
function Filled({ template }: { template: string }) {
    const values: Record<string, string> = {
        host: HOST.name,
        address: HOST.address,
        phone: HOST.phone,
        registration: HOST.registration,
    };
    const parts = template.split(/(\{author\}|\{host\}|\{address\}|\{phone\}|\{registration\})/g);
    return (
        <>
            {parts.map((part, i) => {
                if (part === '{author}') {
                    return (
                        <a key={i} href={AUTHOR.site} rel="author" className={LINK}>
                            {AUTHOR.name}
                        </a>
                    );
                }
                const token = part.startsWith('{') ? values[part.slice(1, -1)] : undefined;
                return <Fragment key={i}>{token ?? part}</Fragment>;
            })}
        </>
    );
}

/**
 * Page de texte à sections : mentions légales et confidentialité.
 *
 * La même forme que « à propos » — un intitulé, une réponse — parce que ces
 * pages répondent au même genre de question. Une seule vue plutôt que trois
 * presque identiques : leur mise en page n'a aucune raison de diverger.
 */
export function TextPageView({ locale, page }: { locale: Locale; page: 'legal' | 'privacy' }) {
    const d = getDictionary(locale);
    const copy = d[page];

    return (
        <EditorialPage
            heading={copy.heading}
            lede={copy.lede}
            updated={formatDay(UPDATED[page], locale)}
            back={{ href: path('home', locale), label: copy.back }}
        >
            <Sections>
                {copy.sections.map((section) => (
                    <Section key={section.title} title={section.title}>
                        <Filled template={section.body} />
                    </Section>
                ))}
                <Section title={copy.contactTitle}>
                    {copy.contactBody}{' '}
                    <a href={`mailto:${AUTHOR.email}`} className="link">
                        {AUTHOR.email}
                    </a>
                </Section>
            </Sections>
        </EditorialPage>
    );
}
