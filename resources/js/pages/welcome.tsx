import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    MapPin,
    Calendar,
    User,
    Search,
    GraduationCap,
    ArrowRight,
    Users,
    BookMarked,
    Lightbulb,
    ShieldCheck,
    ChevronDown,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import AutocompleteInput from '@/components/autocomplete-input';
import PublicFooter from '@/components/public-footer';
import PublicNavbar from '@/components/public-navbar';
import { Spinner } from '@/components/ui/spinner';
import { login, register } from '@/routes';

type Subject = { id: number; name: string };
type Student = {
    id: number;
    academic_level: string;
    class_level: string | null;
    medium: string;
    subjects: Subject[];
};
type Post = {
    id: number;
    title: string | null;
    district_name: string;
    subdistrict_name: string;
    salary_type: string;
    salary_min: number | null;
    salary_max: number | null;
    days_per_week: number;
    tutor_gender_preference: string;
    required_experience_months: number | null;
    published_at: string;
    students: Student[];
};

type WelcomeTranslations = Record<string, any>;

type WelcomeProps = {
    canRegister?: boolean;
    posts?: Post[];
    stats?: { total_posts: number; total_tutors: number };
    locale?: 'en' | 'bn';
    translations?: WelcomeTranslations;
};

function str(value: unknown, fallback = ''): string {
    return typeof value === 'string' ? value : fallback;
}

function salaryLabel(post: Post, t: WelcomeTranslations, locale: 'en' | 'bn') {
    const negotiable = str(t?.card?.salary_negotiable, 'Negotiable');

    if (post.salary_type === 'negotiable') {
        return negotiable;
    }

    const formattedMin = post.salary_min
        ? `৳${post.salary_min.toLocaleString(locale === 'bn' ? 'bn-BD' : 'en-US')}`
        : null;
    const formattedMax = post.salary_max
        ? `৳${post.salary_max.toLocaleString(locale === 'bn' ? 'bn-BD' : 'en-US')}`
        : null;

    if (post.salary_type === 'range' && formattedMin && formattedMax) {
        return `${formattedMin} - ${formattedMax}`;
    }

    return formattedMin ?? negotiable;
}

function levelLabel(level: string, t: WelcomeTranslations) {
    return str(t?.card?.levels?.[level], level);
}

function replaceVars(template: string, vars: Record<string, string | number>) {
    return Object.entries(vars).reduce(
        (result, [key, value]) => result.replace(`:${key}`, String(value)),
        template,
    );
}

function TuitionCard({
    post,
    t,
    locale,
}: {
    post: Post;
    t: WelcomeTranslations;
    locale: 'en' | 'bn';
}) {
    const allSubjects = [
        ...new Set(
            post.students.flatMap((s) => s.subjects.map((sub) => sub.name)),
        ),
    ];
    const levels = [
        ...new Set(post.students.map((s) => levelLabel(s.academic_level, t))),
    ];

    return (
        <Link
            href={`/tuition-posts/${post.id}`}
            className="group flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
        >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <h3 className="line-clamp-2 w-full min-w-0 leading-snug font-bold text-slate-900 transition-colors group-hover:text-brand-800">
                    {post.title ||
                        replaceVars(
                            str(
                                t?.card?.default_title,
                                'Tuition in :subdistrict',
                            ),
                            { subdistrict: post.subdistrict_name },
                        )}
                </h3>
                <span className="max-w-full shrink-0 rounded-full bg-money-surface px-3 py-1 text-xs font-bold break-words text-money-ink">
                    {salaryLabel(post, t, locale)}
                </span>
            </div>

            <div className="flex flex-wrap gap-2">
                {allSubjects.slice(0, 3).map((s) => (
                    <span
                        key={s}
                        className="rounded-md border border-facet-subject-border bg-facet-subject-surface px-2.5 py-1 text-xs font-medium text-facet-subject-ink"
                    >
                        {s}
                    </span>
                ))}
                {allSubjects.length > 3 && (
                    <span className="rounded-md border border-slate-200/50 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {replaceVars(str(t?.card?.more_count, '+:count more'), {
                            count: allSubjects.length - 3,
                        })}
                    </span>
                )}
            </div>

            <div className="mt-auto flex flex-wrap gap-x-5 gap-y-3 border-t border-slate-100 pt-4 text-sm text-slate-500">
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span className="min-w-0 break-words sm:truncate">
                        {post.subdistrict_name}, {post.district_name}
                    </span>
                </div>
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                    <GraduationCap className="h-4 w-4 text-slate-400" />
                    <span className="min-w-0 break-words sm:truncate">
                        {levels.join(', ')}
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span>
                        {replaceVars(
                            str(t?.card?.days_per_week, ':count d/wk'),
                            { count: post.days_per_week },
                        )}
                    </span>
                </div>
                {post.tutor_gender_preference !== 'any' && (
                    <div className="flex w-full items-center gap-1.5 sm:w-auto">
                        <User className="h-4 w-4 text-slate-400" />
                        <span className="min-w-0 break-words capitalize">
                            {replaceVars(
                                str(t?.card?.tutor_suffix, ':gender Tutor'),
                                { gender: post.tutor_gender_preference },
                            )}
                        </span>
                    </div>
                )}
            </div>
        </Link>
    );
}

const classOptions = [
    { value: 'nursery', label: 'Nursery' },
    { value: 'kg', label: 'KG' },
    ...Array.from({ length: 12 }, (_, i) => ({
        value: String(i + 1),
        label: String(i + 1),
    })),
];

const groupOptions = [
    { value: 'science', label: 'Science' },
    { value: 'commerce', label: 'Commerce' },
    { value: 'arts', label: 'Arts' },
];

export default function Welcome({
    canRegister = true,
    posts = [],
    stats = { total_posts: 0, total_tutors: 0 },
    locale = 'en',
    translations,
}: WelcomeProps) {
    const { auth } = usePage().props as any;
    const [location, setLocation] = useState('');
    const [classLevel, setClassLevel] = useState('');
    const [academicGroup, setAcademicGroup] = useState('');
    const [searchMode, setSearchMode] = useState<'tutor' | 'job'>('tutor');
    const [searching, setSearching] = useState(false);

    const t = translations ?? {};
    const stepsGuardians: string[] = Array.isArray(t?.how?.guardians_steps)
        ? t.how.guardians_steps
        : [];
    const stepsTutors: string[] = Array.isArray(t?.how?.tutors_steps)
        ? t.how.tutors_steps
        : [];
    const shouldShowGroup = ['9', '10', '11', '12'].includes(classLevel);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();

        if (!location.trim() && !classLevel.trim()) {
            toast.error(
                str(
                    t?.hero?.empty_search_error,
                    'Please enter an Area or Class to begin your search.',
                ),
            );

            return;
        }

        const url = searchMode === 'tutor' ? '/find-tutors' : '/tuition-jobs';

        setSearching(true);
        router.get(
            url,
            {
                location: location.trim() || undefined,
                class_level: classLevel || undefined,
                academic_group: shouldShowGroup
                    ? academicGroup || undefined
                    : undefined,
            },
            { preserveScroll: true, onFinish: () => setSearching(false) },
        );
    };

    return (
        <div className="min-h-screen overflow-x-hidden bg-white font-sans text-slate-900 selection:bg-brand-200 selection:text-brand-900">
            <Head
                title={str(
                    t?.meta_title,
                    'Tuition Media - Find Tutors & Tuition Jobs in Bangladesh',
                )}
            />

            <PublicNavbar
                canRegister={canRegister}
                position="fixed"
                maxWidthClass="max-w-6xl"
            />

            <section className="relative bg-slate-50 pt-32 pb-10 lg:pt-40 lg:pb-14">
                <div className="absolute top-0 right-0 translate-x-1/3 -translate-y-12">
                    <svg
                        width="404"
                        height="404"
                        fill="none"
                        viewBox="0 0 404 404"
                        aria-hidden="true"
                        className="text-brand-100 opacity-50"
                    >
                        <defs>
                            <pattern
                                id="85737c0e-0916-41d7-917f-596dc7edfa27"
                                x="0"
                                y="0"
                                width="20"
                                height="20"
                                patternUnits="userSpaceOnUse"
                            >
                                <rect
                                    x="0"
                                    y="0"
                                    width="4"
                                    height="4"
                                    fill="currentColor"
                                ></rect>
                            </pattern>
                        </defs>
                        <rect
                            width="404"
                            height="404"
                            fill="url(#85737c0e-0916-41d7-917f-596dc7edfa27)"
                        ></rect>
                    </svg>
                </div>

                <div className="absolute bottom-0 left-0 -translate-x-1/3 translate-y-1/3">
                    <svg
                        width="404"
                        height="404"
                        fill="none"
                        viewBox="0 0 404 404"
                        aria-hidden="true"
                        className="text-gold-100 opacity-50"
                    >
                        <defs>
                            <pattern
                                id="85737c0e-0916-41d7-917f-596dc7edfa28"
                                x="0"
                                y="0"
                                width="20"
                                height="20"
                                patternUnits="userSpaceOnUse"
                            >
                                <rect
                                    x="0"
                                    y="0"
                                    width="4"
                                    height="4"
                                    fill="currentColor"
                                ></rect>
                            </pattern>
                        </defs>
                        <rect
                            width="404"
                            height="404"
                            fill="url(#85737c0e-0916-41d7-917f-596dc7edfa28)"
                        ></rect>
                    </svg>
                </div>

                <div className="relative mx-auto max-w-5xl px-4 text-center">
                    <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-sm font-semibold text-brand-800">
                        <GraduationCap className="h-4 w-4" />
                        <span>{str(t?.hero?.badge)}</span>
                    </div>

                    <h1 className="mb-6 text-4xl font-extrabold tracking-tight text-slate-900 md:text-6xl lg:leading-[1.1]">
                        {str(t?.hero?.title)}
                    </h1>
                    <p className="mx-auto mb-10 max-w-2xl text-lg text-slate-600 md:text-xl">
                        {str(t?.hero?.description)}
                    </p>

                    <div className="mx-auto max-w-4xl">
                        <div className="mb-6 flex justify-center">
                            <div className="inline-flex rounded-full border border-slate-300/50 bg-slate-200/60 p-1 backdrop-blur-sm">
                                <button
                                    onClick={() => setSearchMode('tutor')}
                                    className={`rounded-full px-6 py-2.5 text-sm font-bold transition-all ${
                                        searchMode === 'tutor'
                                            ? 'bg-white text-brand-800 shadow-sm'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {str(t?.hero?.need_tutor)}
                                </button>
                                <button
                                    onClick={() => setSearchMode('job')}
                                    className={`rounded-full px-6 py-2.5 text-sm font-bold transition-all ${
                                        searchMode === 'job'
                                            ? 'bg-white text-brand-800 shadow-sm'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {str(t?.hero?.want_teach)}
                                </button>
                            </div>
                        </div>

                        <form
                            onSubmit={handleSearch}
                            className="grid grid-cols-1 gap-2 rounded-3xl bg-white p-3 shadow-xl ring-1 shadow-brand-900/5 ring-slate-200 md:grid-cols-[1.5fr_1.5fr_1.5fr_auto] md:items-stretch"
                        >
                            <div className="relative flex w-full min-w-0 items-center rounded-2xl border border-slate-200 bg-white px-4 py-3 md:rounded-r-none md:border-r-0">
                                <MapPin className="h-5 w-5 shrink-0 text-slate-400" />
                                <AutocompleteInput
                                    value={location}
                                    onChange={setLocation}
                                    fetchUrl={(q) =>
                                        `/api/locations?q=${encodeURIComponent(q)}`
                                    }
                                    mapLabel={(s) => s.label}
                                    mapValue={(s) => s.name}
                                    placeholder={str(
                                        t?.hero?.location_placeholder,
                                    )}
                                    className="w-full min-w-0 border-none bg-transparent px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:ring-0 focus:outline-none"
                                />
                            </div>

                            <div className="relative flex w-full min-w-0 items-center rounded-2xl border border-slate-200 bg-white px-4 py-3 md:rounded-none md:border-r-0">
                                <GraduationCap className="h-5 w-5 shrink-0 text-slate-400" />
                                <select
                                    value={classLevel}
                                    onChange={(e) => {
                                        const next = e.target.value;
                                        setClassLevel(next);

                                        if (
                                            !['9', '10', '11', '12'].includes(
                                                next,
                                            )
                                        ) {
                                            setAcademicGroup('');
                                        }
                                    }}
                                    className="w-full appearance-none border-none bg-transparent px-3 py-2 text-base text-slate-900 focus:ring-0 focus:outline-none"
                                >
                                    <option value="">
                                        {str(
                                            t?.hero?.class_placeholder,
                                            'Select class',
                                        )}
                                    </option>
                                    {classOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-slate-400" />
                            </div>

                            <div className="relative flex w-full min-w-0 items-center rounded-2xl border border-slate-200 bg-white px-4 py-3 md:rounded-none md:border-r-0">
                                <BookOpen className="h-5 w-5 shrink-0 text-slate-400" />
                                <select
                                    value={academicGroup}
                                    onChange={(e) =>
                                        setAcademicGroup(e.target.value)
                                    }
                                    disabled={!shouldShowGroup}
                                    className="w-full appearance-none border-none bg-transparent px-3 py-2 text-base text-slate-900 focus:ring-0 focus:outline-none disabled:cursor-not-allowed disabled:text-slate-400"
                                >
                                    <option value="">
                                        {shouldShowGroup
                                            ? str(
                                                  t?.hero?.group_placeholder,
                                                  'Select group',
                                              )
                                            : 'Group 9-12'}
                                    </option>
                                    {groupOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-slate-400" />
                            </div>

                            <button
                                type="submit"
                                disabled={searching}
                                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-700 px-6 py-4 font-bold whitespace-nowrap text-white shadow-md transition hover:bg-brand-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70 md:self-stretch md:rounded-l-none"
                            >
                                {searching && (
                                    <Spinner className="text-white" />
                                )}
                                {searchMode === 'tutor'
                                    ? str(t?.hero?.find_tutors)
                                    : str(t?.hero?.find_tuitions)}
                            </button>
                        </form>
                    </div>
                </div>
            </section>

            <section className="border-y border-slate-200 bg-white py-8">
                <div className="mx-auto max-w-5xl px-4">
                    <div className="grid grid-cols-1 gap-8 divide-y divide-slate-200 text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                        <div className="pt-4 sm:pt-0">
                            <p className="text-4xl font-extrabold text-brand-800">
                                {stats.total_posts.toLocaleString(
                                    locale === 'bn' ? 'bn-BD' : 'en-US',
                                )}
                                +
                            </p>
                            <p className="mt-2 text-sm font-bold tracking-wider text-slate-500 uppercase">
                                {str(t?.stats?.jobs)}
                            </p>
                        </div>
                        <div className="pt-4 sm:pt-0">
                            <p className="text-4xl font-extrabold text-brand-800">
                                {stats.total_tutors.toLocaleString(
                                    locale === 'bn' ? 'bn-BD' : 'en-US',
                                )}
                                +
                            </p>
                            <p className="mt-2 text-sm font-bold tracking-wider text-slate-500 uppercase">
                                {str(t?.stats?.tutors)}
                            </p>
                        </div>
                        <div className="pt-4 sm:pt-0">
                            <p className="text-4xl font-extrabold text-brand-800">
                                {(64).toLocaleString(
                                    locale === 'bn' ? 'bn-BD' : 'en-US',
                                )}
                            </p>
                            <p className="mt-2 text-sm font-bold tracking-wider text-slate-500 uppercase">
                                {str(t?.stats?.districts)}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-slate-50 py-20">
                <div className="mx-auto max-w-6xl px-4">
                    <div className="mb-16 text-center">
                        <h2 className="text-3xl font-bold text-slate-900 md:text-4xl">
                            {str(t?.features?.title)}
                        </h2>
                        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
                            {str(t?.features?.description)}
                        </p>
                    </div>
                    <div className="grid gap-8 md:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
                                <ShieldCheck className="h-7 w-7" />
                            </div>
                            <h3 className="mb-3 text-xl font-bold text-slate-900">
                                {str(t?.features?.verified_title)}
                            </h3>
                            <p className="leading-relaxed text-slate-600">
                                {str(t?.features?.verified_description)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                                <MapPin className="h-7 w-7" />
                            </div>
                            <h3 className="mb-3 text-xl font-bold text-slate-900">
                                {str(t?.features?.local_title)}
                            </h3>
                            <p className="leading-relaxed text-slate-600">
                                {str(t?.features?.local_description)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-money-surface text-money-ink">
                                <Lightbulb className="h-7 w-7" />
                            </div>
                            <h3 className="mb-3 text-xl font-bold text-slate-900">
                                {str(t?.features?.tailored_title)}
                            </h3>
                            <p className="leading-relaxed text-slate-600">
                                {str(t?.features?.tailored_description)}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section
                id="recent-jobs"
                className="border-t border-slate-200 bg-white py-14 sm:py-20"
            >
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                                {str(t?.jobs_section?.title)}
                            </h2>
                            <p className="mt-2 text-slate-600">
                                {str(t?.jobs_section?.description)}
                            </p>
                        </div>
                        <Link
                            href="/tuition-jobs"
                            className="inline-flex items-center self-start rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-sm font-semibold text-brand-800 hover:bg-brand-100"
                        >
                            {str(t?.jobs_section?.view_all)}
                        </Link>
                    </div>

                    {posts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 py-24 text-center">
                            <div className="mb-5 rounded-full bg-white p-5 shadow-sm">
                                <Search className="h-8 w-8 text-slate-400" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900">
                                {str(t?.jobs_section?.none_title)}
                            </h3>
                            <p className="mt-2 max-w-sm text-slate-600">
                                {str(t?.jobs_section?.none_description)}
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {posts.map((post) => (
                                <TuitionCard
                                    key={post.id}
                                    post={post}
                                    t={t}
                                    locale={locale}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="border-t border-slate-200 bg-slate-50 py-24">
                <div className="mx-auto max-w-6xl px-4">
                    <div className="mb-16 text-center">
                        <h2 className="text-3xl font-bold text-slate-900 md:text-4xl">
                            {str(t?.how?.title)}
                        </h2>
                        <p className="mt-4 text-lg text-slate-600">
                            {str(t?.how?.description)}
                        </p>
                    </div>

                    <div className="grid gap-8 lg:grid-cols-2">
                        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-sm lg:p-12">
                            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-bl-full bg-brand-50"></div>
                            <div className="relative">
                                <div className="mb-8 flex items-center gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-800">
                                        <Users className="h-7 w-7" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900">
                                        {str(t?.how?.guardians_title)}
                                    </h3>
                                </div>
                                <ul className="space-y-6">
                                    {stepsGuardians.map((step, i) => (
                                        <li
                                            key={i}
                                            className="flex items-start gap-4"
                                        >
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white shadow-md">
                                                {(i + 1).toLocaleString(
                                                    locale === 'bn'
                                                        ? 'bn-BD'
                                                        : 'en-US',
                                                )}
                                            </div>
                                            <p className="pt-1 font-medium text-slate-700">
                                                {step}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-sm lg:p-12">
                            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-bl-full bg-gold-50"></div>
                            <div className="relative">
                                <div className="mb-8 flex items-center gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-100 text-gold-800">
                                        <BookMarked className="h-7 w-7" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900">
                                        {str(t?.how?.tutors_title)}
                                    </h3>
                                </div>
                                <ul className="space-y-6">
                                    {stepsTutors.map((step, i) => (
                                        <li
                                            key={i}
                                            className="flex items-start gap-4"
                                        >
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-500 text-sm font-bold text-ink-900 shadow-md">
                                                {(i + 1).toLocaleString(
                                                    locale === 'bn'
                                                        ? 'bn-BD'
                                                        : 'en-US',
                                                )}
                                            </div>
                                            <p className="pt-1 font-medium text-slate-700">
                                                {step}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {!auth.user && canRegister && (
                <section className="relative overflow-hidden bg-brand-900 py-24">
                    <div className="absolute inset-0 opacity-10">
                        <svg
                            width="100%"
                            height="100%"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <defs>
                                <pattern
                                    id="grid"
                                    width="40"
                                    height="40"
                                    patternUnits="userSpaceOnUse"
                                >
                                    <path
                                        d="M 40 0 L 0 0 0 40"
                                        fill="none"
                                        stroke="white"
                                        strokeWidth="1"
                                    />
                                </pattern>
                            </defs>
                            <rect
                                width="100%"
                                height="100%"
                                fill="url(#grid)"
                            />
                        </svg>
                    </div>
                    <div className="relative mx-auto max-w-4xl px-4 text-center">
                        <h2 className="mb-6 text-4xl font-extrabold text-white md:text-5xl">
                            {str(t?.cta?.title)}
                        </h2>
                        <p className="mb-10 text-xl text-brand-200">
                            {str(t?.cta?.description)}
                        </p>
                        <div className="flex flex-col justify-center gap-4 sm:flex-row">
                            <Link
                                href={register()}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold-500 px-8 py-4 font-bold text-ink-900 shadow-lg transition hover:-translate-y-1 hover:bg-gold-400 hover:shadow-xl"
                            >
                                {str(t?.cta?.create_account)}
                                <ArrowRight className="h-5 w-5" />
                            </Link>
                            <Link
                                href={login()}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-700 bg-brand-800 px-8 py-4 font-bold text-white transition hover:bg-brand-700"
                            >
                                {str(t?.cta?.sign_in)}
                            </Link>
                        </div>
                    </div>
                </section>
            )}

            <PublicFooter
                labels={{
                    name: str(t?.brand?.name),
                    tuition: str(t?.brand?.tuition),
                    media: str(t?.brand?.media),
                    copyright: str(t?.footer?.copyright),
                    terms: str(t?.footer?.terms),
                    privacy: str(t?.footer?.privacy),
                    contact: str(t?.footer?.contact),
                }}
            />
        </div>
    );
}
