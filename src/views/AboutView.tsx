import { Fragment } from 'react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { path } from '@/i18n/routes';
import { ClearData } from '@/components/ClearData';
import { EditorialPage, Section, Sections } from '@/components/EditorialPage';
import { formatDay } from '@/lib/daily';
import { AUTHOR } from '@/lib/site';
import { UPDATED } from '@/lib/updated';

/** Le jeton `{author}` devient un lien. Les dictionnaires ne portent que des
 *  chaînes, et chaque langue place le nom où sa grammaire l'exige. */
function WithAuthor({ template }: { template: string }) {
    const parts = template.split('{author}');
    return (
        <>
            {parts.map((part, i) => (
                <Fragment key={i}>
                    {part}
                    {i < parts.length - 1 && (
                        <a href={AUTHOR.site} rel="author" className="link">
                            {AUTHOR.name}
                        </a>
                    )}
                </Fragment>
            ))}
        </>
    );
}

export function AboutView({ locale }: { locale: Locale }) {
    const d = getDictionary(locale);

    return (
        <EditorialPage
            heading={d.about.heading}
            lede={d.about.lede}
            updated={formatDay(UPDATED.about, locale)}
            back={{ href: path('home', locale), label: d.about.back }}
        >
            <Sections>
                {d.about.sections.map((section) => (
                    <Section key={section.title} title={section.title}>
                        <WithAuthor template={section.body} />
                    </Section>
                ))}
                <Section title={d.about.contactTitle}>
                    {d.about.contactBody}{' '}
                    <a href={`mailto:${AUTHOR.email}`} className="link">
                        {AUTHOR.email}
                    </a>
                </Section>
            </Sections>

            {/* Les données du joueur vivent dans son navigateur : il doit
                pouvoir les reprendre. Aussi dans le panneau des réglages, mais
                la page de confidentialité renvoie ici. */}
            <section className="mt-12 border-t border-line pt-8">
                <h2 className="text-h2">{d.data.heading}</h2>
                <p className="mt-3 leading-relaxed">{d.data.body}</p>
                <div className="mt-5">
                    <ClearData dictionary={d} />
                </div>
            </section>
        </EditorialPage>
    );
}
