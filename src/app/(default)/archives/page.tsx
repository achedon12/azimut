import type { Metadata } from 'next';
import { PageFrame } from '@/components/PageFrame';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { buildBreadcrumbJsonLd, buildMetadata } from '@/lib/seo';
import { ArchiveView } from '@/views/ArchiveView';

// ⚠️ Le nom du dossier EST le slug français : il doit rester identique à
// `SLUGS.archives.fr` dans `src/i18n/routes.ts`. Une divergence donne des liens
// internes vers une page inexistante, sans erreur de construction.
export const metadata: Metadata = buildMetadata(DEFAULT_LOCALE, 'archives');

export default function Page() {
    return (
        <PageFrame locale={DEFAULT_LOCALE} routeKey="archives">
            <ArchiveView locale={DEFAULT_LOCALE} />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: buildBreadcrumbJsonLd(DEFAULT_LOCALE, 'archives') }}
            />
        </PageFrame>
    );
}
