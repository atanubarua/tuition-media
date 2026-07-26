import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { register } from '@/routes';

interface PublicFooterLabels {
    name?: string;
    tuition?: string;
    media?: string;
    description?: string;
    copyright?: string;
    siteHeading?: string;
    home?: string;
    findTutors?: string;
    tuitionJobs?: string;
    guardiansTutorsHeading?: string;
    postTuition?: string;
    becomeTutor?: string;
    legalHeading?: string;
    terms?: string;
    privacy?: string;
    contact?: string;
}

function fill(template: string, vars: Record<string, string | number>) {
    return Object.entries(vars).reduce(
        (result, [key, value]) => result.replace(`:${key}`, String(value)),
        template,
    );
}

function FooterColumn({
    heading,
    children,
}: {
    heading: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold tracking-wide text-white uppercase">
                {heading}
            </h3>
            <div className="flex flex-col gap-2 text-sm">{children}</div>
        </div>
    );
}

export default function PublicFooter({
    labels = {},
}: {
    labels?: PublicFooterLabels;
}) {
    const name = labels.name || 'Faruqe Sir';
    const tuition = labels.tuition || 'Tuition';
    const media = labels.media || 'Media';
    const description =
        labels.description ||
        'Connecting guardians and tutors across Bangladesh.';
    const copyright = fill(
        labels.copyright ||
            '© :year Faruqe Sir Tuition Media. All rights reserved.',
        {
            year: new Date().getFullYear(),
        },
    );

    return (
        <footer className="bg-ink-900 text-ink-400">
            <div className="mx-auto max-w-6xl px-4 py-12">
                <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
                    <div className="col-span-2 flex flex-col gap-3 lg:col-span-1">
                        <div className="flex items-center gap-3 text-white">
                            <AppLogoIcon className="h-10 w-10 shrink-0 rounded-xl" />
                            <div className="flex flex-col leading-none">
                                <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                                    {name}
                                </span>
                                <span className="text-[0.95rem] font-bold tracking-[0.08em] text-gold-500 sm:text-base">
                                    {tuition} {media}
                                </span>
                            </div>
                        </div>
                        <p className="text-sm">{description}</p>
                    </div>

                    <FooterColumn heading={labels.siteHeading || 'Site'}>
                        <Link href="/" className="transition hover:text-white">
                            {labels.home || 'Home'}
                        </Link>
                        <Link
                            href="/find-tutors"
                            className="transition hover:text-white"
                        >
                            {labels.findTutors || 'Find Tutors'}
                        </Link>
                        <Link
                            href="/tuition-jobs"
                            className="transition hover:text-white"
                        >
                            {labels.tuitionJobs || 'Tuition Jobs'}
                        </Link>
                    </FooterColumn>

                    <FooterColumn
                        heading={
                            labels.guardiansTutorsHeading ||
                            'For Guardians & Tutors'
                        }
                    >
                        <Link
                            href={register()}
                            className="transition hover:text-white"
                        >
                            {labels.postTuition || 'Post a Tuition Job'}
                        </Link>
                        <Link
                            href={register()}
                            className="transition hover:text-white"
                        >
                            {labels.becomeTutor || 'Become a Tutor'}
                        </Link>
                    </FooterColumn>

                    <FooterColumn
                        heading={labels.legalHeading || 'Legal & Contact'}
                    >
                        <Link
                            href="/terms"
                            className="transition hover:text-white"
                        >
                            {labels.terms || 'Terms'}
                        </Link>
                        <Link
                            href="/privacy"
                            className="transition hover:text-white"
                        >
                            {labels.privacy || 'Privacy'}
                        </Link>
                        <Link
                            href="/contact"
                            className="transition hover:text-white"
                        >
                            {labels.contact || 'Contact'}
                        </Link>
                    </FooterColumn>
                </div>

                <div className="mt-10 border-t border-white/10 pt-6 text-center text-sm sm:text-left">
                    {copyright}
                </div>
            </div>
        </footer>
    );
}
