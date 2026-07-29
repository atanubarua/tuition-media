import { Head, usePage } from '@inertiajs/react';
import { Mail, Phone } from 'lucide-react';
import PublicFooter from '@/components/public-footer';
import PublicNavbar from '@/components/public-navbar';
import { footerLabels, str } from '@/lib/i18n-helpers';

type Slug = 'terms' | 'privacy' | 'contact';

type Section = {
    heading: string;
    body: string[];
    list?: string[];
};

const FALLBACK_TITLES: Record<Slug, string> = {
    terms: 'Terms of Service',
    privacy: 'Privacy Policy',
    contact: 'Contact Us',
};

export default function StaticPage({
    slug,
    contactEmail,
    contactPhone,
}: {
    slug: Slug;
    contactEmail?: string;
    contactPhone?: string;
}) {
    const { translations } = usePage().props as any;
    const t = translations ?? {};
    const title = str(
        t?.static_pages?.[`${slug}_title`],
        FALLBACK_TITLES[slug],
    );
    const sections: Section[] =
        slug === 'terms'
            ? (t?.static_pages?.terms_sections ?? [])
            : slug === 'privacy'
              ? (t?.static_pages?.privacy_sections ?? [])
              : [];
    const updatedLabel =
        slug === 'terms'
            ? t?.static_pages?.terms_updated
            : slug === 'privacy'
              ? t?.static_pages?.privacy_updated
              : null;

    return (
        <div className="flex min-h-screen flex-col bg-white font-sans text-ink-900">
            <Head title={title} />

            <PublicNavbar />

            <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-ink-900">{title}</h1>
                    {updatedLabel && (
                        <p className="mt-2 text-sm text-ink-500">
                            {updatedLabel}
                        </p>
                    )}
                </div>

                {slug === 'contact' ? (
                    <div className="mx-auto mt-10 max-w-md text-center">
                        <p className="text-ink-600">
                            {str(
                                t?.static_pages?.contact_intro,
                                'Have a question, need help with your account, or want to report an issue? Reach out to us directly.',
                            )}
                        </p>
                        <div className="mt-8 space-y-4 rounded-xl border border-ink-200 bg-white p-6 text-left shadow-sm">
                            {contactEmail && (
                                <div className="flex items-center gap-3">
                                    <Mail className="h-5 w-5 shrink-0 text-brand-700" />
                                    <div>
                                        <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">
                                            {str(
                                                t?.static_pages
                                                    ?.contact_email_label,
                                                'Email',
                                            )}
                                        </p>
                                        <a
                                            href={`mailto:${contactEmail}`}
                                            className="text-sm font-medium text-ink-900 hover:text-brand-700"
                                        >
                                            {contactEmail}
                                        </a>
                                    </div>
                                </div>
                            )}
                            {contactPhone && (
                                <div className="flex items-center gap-3">
                                    <Phone className="h-5 w-5 shrink-0 text-brand-700" />
                                    <div>
                                        <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">
                                            {str(
                                                t?.static_pages
                                                    ?.contact_phone_label,
                                                'Phone',
                                            )}
                                        </p>
                                        <a
                                            href={`tel:${contactPhone}`}
                                            className="text-sm font-medium text-ink-900 hover:text-brand-700"
                                        >
                                            {contactPhone}
                                        </a>
                                    </div>
                                </div>
                            )}
                        </div>
                        <p className="mt-6 text-sm text-ink-500">
                            {str(
                                t?.static_pages?.contact_note,
                                "We aim to respond as soon as we can, though we don't guarantee a fixed response time.",
                            )}
                        </p>
                    </div>
                ) : sections.length > 0 ? (
                    <div className="mt-10">
                        {sections.map((section, i) => (
                            <section key={i} className={i > 0 ? 'mt-8' : ''}>
                                <h2 className="text-lg font-bold text-ink-900">
                                    {section.heading}
                                </h2>
                                <div className="mt-2 space-y-3 text-sm leading-7 text-ink-600">
                                    {section.body.map((p, j) => (
                                        <p key={j}>{p}</p>
                                    ))}
                                    {section.list && (
                                        <ul className="list-disc space-y-1.5 pl-5">
                                            {section.list.map((item, k) => (
                                                <li key={k}>{item}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </section>
                        ))}
                    </div>
                ) : (
                    <p className="mt-4 text-center text-ink-600">
                        {str(
                            t?.static_pages?.coming_soon,
                            'Content coming soon.',
                        )}
                    </p>
                )}
            </main>

            <PublicFooter labels={footerLabels(t)} />
        </div>
    );
}
