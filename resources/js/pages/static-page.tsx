import { Head, usePage } from '@inertiajs/react';
import PublicFooter from '@/components/public-footer';
import PublicNavbar from '@/components/public-navbar';
import { footerLabels, str } from '@/lib/i18n-helpers';

type Slug = 'terms' | 'privacy' | 'contact';

const FALLBACK_TITLES: Record<Slug, string> = {
    terms: 'Terms of Service',
    privacy: 'Privacy Policy',
    contact: 'Contact Us',
};

export default function StaticPage({ slug }: { slug: Slug }) {
    const { translations } = usePage().props as any;
    const t = translations ?? {};
    const title = str(
        t?.static_pages?.[`${slug}_title`],
        FALLBACK_TITLES[slug],
    );

    return (
        <div className="flex min-h-screen flex-col bg-white font-sans text-ink-900">
            <Head title={title} />

            <PublicNavbar />

            <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-24 text-center">
                <h1 className="text-3xl font-bold text-ink-900">{title}</h1>
                <p className="mt-4 text-ink-600">
                    {str(t?.static_pages?.coming_soon, 'Content coming soon.')}
                </p>
            </main>

            <PublicFooter labels={footerLabels(t)} />
        </div>
    );
}
