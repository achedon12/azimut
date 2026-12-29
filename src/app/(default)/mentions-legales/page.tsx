import type { Metadata } from 'next';
import { PageFrame } from '@/components/PageFrame';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { buildBreadcrumbJsonLd, buildMetadata } from '@/lib/seo';
import { TextPageView } from '@/views/TextPageView';

// ⚠️ Le nom du dossier EST le slug français : il doit rester identique à
// `SLUGS.legal.fr` dans `src/i18n/routes.ts`. Une divergence donne des liens
// internes vers une page inexistante, sans erreur de construction.
export const metadata: Metadata = buildMetadata(DEFAULT_LOCALE, 'legal');

export default function Page() {
    return (
        <PageFrame locale={DEFAULT_LOCALE} routeKey="legal">
            <TextPageView locale={DEFAULT_LOCALE} page="legal" />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: buildBreadcrumbJsonLd(DEFAULT_LOCALE, 'legal') }}
            />
        </PageFrame>
    );
}
