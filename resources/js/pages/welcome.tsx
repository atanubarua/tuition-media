import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    MapPin,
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
import {
    CategoryCollege,
    CategoryHighSchool,
    CategoryHonours,
    CategoryPrimary,
    HeroIllustration,
    HowGuardian,
    HowTutor,
} from '@/components/illustrations';
import { EmptyState } from '@/components/public/empty-state';
import { PostCard } from '@/components/public/post-card';
import PublicFooter from '@/components/public-footer';
import PublicNavbar from '@/components/public-navbar';
import { Spinner } from '@/components/ui/spinner';
import { footerLabels, str } from '@/lib/i18n-helpers';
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

type WelcomeStats = {
    total_posts: number;
    total_tutors: number;
    total_hired: number;
    districts_covered: number;
};

type WelcomeProps = {
    canRegister?: boolean;
    posts?: Post[];
    stats?: WelcomeStats;
    locale?: 'en' | 'bn';
    translations?: WelcomeTranslations;
};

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
    stats = {
        total_posts: 0,
        total_tutors: 0,
        total_hired: 0,
        districts_covered: 0,
    },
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
        <div className="min-h-screen overflow-x-hidden bg-white font-sans text-ink-900 selection:bg-brand-200 selection:text-brand-900">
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

            <section className="relative bg-ink-50 pt-32 pb-10 lg:pt-40 lg:pb-14">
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

                <div className="relative mx-auto max-w-5xl px-4 xl:max-w-6xl">
                    <div className="grid gap-10 xl:grid-cols-[1fr_auto] xl:items-center">
                        <div className="text-center xl:text-left">
                            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-sm font-semibold text-brand-800">
                                <GraduationCap className="h-4 w-4" />
                                <span>{str(t?.hero?.badge)}</span>
                            </div>

                            <h1 className="mb-6 text-display-lg font-extrabold text-ink-900">
                                {str(t?.hero?.title)}
                            </h1>
                            <p className="mx-auto mb-10 max-w-2xl text-lg text-ink-600 md:text-xl xl:mx-0">
                                {str(t?.hero?.description)}
                            </p>

                            <div className="mx-auto max-w-4xl xl:mx-0">
                                <div className="mb-6 flex justify-center xl:justify-start">
                                    <div className="inline-flex rounded-full border border-ink-300/50 bg-ink-200/60 p-1 backdrop-blur-sm">
                                        <button
                                            onClick={() =>
                                                setSearchMode('tutor')
                                            }
                                            className={`rounded-full px-6 py-2.5 text-sm font-bold transition-all ${
                                                searchMode === 'tutor'
                                                    ? 'bg-white text-brand-800 shadow-sm'
                                                    : 'text-ink-600 hover:text-ink-900'
                                            }`}
                                        >
                                            {str(t?.hero?.need_tutor)}
                                        </button>
                                        <button
                                            onClick={() => setSearchMode('job')}
                                            className={`rounded-full px-6 py-2.5 text-sm font-bold transition-all ${
                                                searchMode === 'job'
                                                    ? 'bg-white text-brand-800 shadow-sm'
                                                    : 'text-ink-600 hover:text-ink-900'
                                            }`}
                                        >
                                            {str(t?.hero?.want_teach)}
                                        </button>
                                    </div>
                                </div>

                                <form
                                    onSubmit={handleSearch}
                                    className="grid grid-cols-1 gap-2 rounded-3xl bg-white p-3 shadow-xl ring-1 shadow-brand-900/5 ring-ink-200 md:grid-cols-[1.5fr_1.5fr_1.5fr_auto] md:items-stretch"
                                >
                                    <div className="relative flex w-full min-w-0 items-center rounded-2xl border border-ink-200 bg-white px-4 py-3 md:rounded-r-none md:border-r-0">
                                        <MapPin className="h-5 w-5 shrink-0 text-ink-400" />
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
                                            className="w-full min-w-0 border-none bg-transparent px-3 py-2 text-base text-ink-900 placeholder:text-ink-400 focus:ring-0 focus:outline-none"
                                        />
                                    </div>

                                    <div className="relative flex w-full min-w-0 items-center rounded-2xl border border-ink-200 bg-white px-4 py-3 md:rounded-none md:border-r-0">
                                        <GraduationCap className="h-5 w-5 shrink-0 text-ink-400" />
                                        <select
                                            value={classLevel}
                                            onChange={(e) => {
                                                const next = e.target.value;
                                                setClassLevel(next);

                                                if (
                                                    ![
                                                        '9',
                                                        '10',
                                                        '11',
                                                        '12',
                                                    ].includes(next)
                                                ) {
                                                    setAcademicGroup('');
                                                }
                                            }}
                                            className="w-full appearance-none border-none bg-transparent px-3 py-2 text-base text-ink-900 focus:ring-0 focus:outline-none"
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
                                        <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-ink-400" />
                                    </div>

                                    <div className="relative flex w-full min-w-0 items-center rounded-2xl border border-ink-200 bg-white px-4 py-3 md:rounded-none md:border-r-0">
                                        <BookOpen className="h-5 w-5 shrink-0 text-ink-400" />
                                        <select
                                            value={academicGroup}
                                            onChange={(e) =>
                                                setAcademicGroup(e.target.value)
                                            }
                                            disabled={!shouldShowGroup}
                                            className="w-full appearance-none border-none bg-transparent px-3 py-2 text-base text-ink-900 focus:ring-0 focus:outline-none disabled:cursor-not-allowed disabled:text-ink-400"
                                        >
                                            <option value="">
                                                {shouldShowGroup
                                                    ? str(
                                                          t?.hero
                                                              ?.group_placeholder,
                                                          'Select group',
                                                      )
                                                    : str(
                                                          t?.hero
                                                              ?.group_disabled_label,
                                                          'Group 9-12',
                                                      )}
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
                                        <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4 text-ink-400" />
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

                            <div className="mt-10 flex justify-center xl:hidden">
                                <HeroIllustration className="h-auto w-40 shrink-0 text-brand-700" />
                            </div>
                        </div>

                        <div className="hidden xl:flex xl:items-center xl:justify-center">
                            <HeroIllustration className="h-auto w-64 shrink-0 text-brand-700" />
                        </div>
                    </div>
                </div>
            </section>

            <section className="border-y border-ink-200 bg-white py-8">
                <div className="mx-auto max-w-5xl px-4">
                    <div className="grid grid-cols-2 gap-8 divide-y divide-ink-200 text-center sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                        <div className="pt-4 sm:pt-0">
                            <p className="text-4xl font-extrabold text-brand-800">
                                {stats.total_posts.toLocaleString(
                                    locale === 'bn' ? 'bn-BD' : 'en-US',
                                )}
                                +
                            </p>
                            <p className="mt-2 text-sm font-bold tracking-wider text-ink-500 uppercase">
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
                            <p className="mt-2 text-sm font-bold tracking-wider text-ink-500 uppercase">
                                {str(t?.stats?.tutors)}
                            </p>
                        </div>
                        <div className="pt-4 sm:pt-0">
                            <p className="text-4xl font-extrabold text-brand-800">
                                {stats.total_hired.toLocaleString(
                                    locale === 'bn' ? 'bn-BD' : 'en-US',
                                )}
                                +
                            </p>
                            <p className="mt-2 text-sm font-bold tracking-wider text-ink-500 uppercase">
                                {str(t?.stats?.hired)}
                            </p>
                        </div>
                        <div className="pt-4 sm:pt-0">
                            <p className="text-4xl font-extrabold text-brand-800">
                                {stats.districts_covered.toLocaleString(
                                    locale === 'bn' ? 'bn-BD' : 'en-US',
                                )}
                            </p>
                            <p className="mt-2 text-sm font-bold tracking-wider text-ink-500 uppercase">
                                {str(t?.stats?.districts)}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="bg-white py-16 sm:py-20">
                <div className="mx-auto max-w-6xl px-4">
                    <div className="mb-12 text-center">
                        <h2 className="text-3xl font-bold text-ink-900 md:text-4xl">
                            {str(t?.categories?.title)}
                        </h2>
                        <p className="mx-auto mt-4 max-w-2xl text-lg text-ink-600">
                            {str(t?.categories?.description)}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                        {(
                            [
                                {
                                    level: 'primary',
                                    Illustration: CategoryPrimary,
                                },
                                {
                                    level: 'high_school',
                                    Illustration: CategoryHighSchool,
                                },
                                {
                                    level: 'college',
                                    Illustration: CategoryCollege,
                                },
                                {
                                    level: 'honors',
                                    Illustration: CategoryHonours,
                                },
                            ] as const
                        ).map(({ level, Illustration }) => (
                            <Link
                                key={level}
                                href={`/tuition-jobs?level=${level}`}
                                className="rounded-2xl border border-ink-200 bg-ink-50 p-6 text-center transition hover:-translate-y-1 hover:border-brand-300 hover:bg-white hover:shadow-md"
                            >
                                <Illustration className="mx-auto h-20 w-20" />
                                <h3 className="mt-4 text-lg font-bold text-ink-900">
                                    {str(t?.categories?.[level]?.label)}
                                </h3>
                                <p className="mt-1 text-sm text-ink-500">
                                    {str(t?.categories?.[level]?.description)}
                                </p>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-ink-50 py-20">
                <div className="mx-auto max-w-6xl px-4">
                    <div className="mb-16 text-center">
                        <h2 className="text-3xl font-bold text-ink-900 md:text-4xl">
                            {str(t?.features?.title)}
                        </h2>
                        <p className="mx-auto mt-4 max-w-2xl text-lg text-ink-600">
                            {str(t?.features?.description)}
                        </p>
                    </div>
                    <div className="grid gap-8 md:grid-cols-3">
                        <div className="rounded-2xl border border-ink-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
                                <ShieldCheck className="h-7 w-7" />
                            </div>
                            <h3 className="mb-3 text-xl font-bold text-ink-900">
                                {str(t?.features?.verified_title)}
                            </h3>
                            <p className="leading-relaxed text-ink-600">
                                {str(t?.features?.verified_description)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-ink-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                                <MapPin className="h-7 w-7" />
                            </div>
                            <h3 className="mb-3 text-xl font-bold text-ink-900">
                                {str(t?.features?.local_title)}
                            </h3>
                            <p className="leading-relaxed text-ink-600">
                                {str(t?.features?.local_description)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-ink-200 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-700">
                                <Lightbulb className="h-7 w-7" />
                            </div>
                            <h3 className="mb-3 text-xl font-bold text-ink-900">
                                {str(t?.features?.tailored_title)}
                            </h3>
                            <p className="leading-relaxed text-ink-600">
                                {str(t?.features?.tailored_description)}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            <section
                id="recent-jobs"
                className="border-t border-ink-200 bg-white py-14 sm:py-20"
            >
                <div className="mx-auto max-w-6xl px-5 sm:px-6">
                    <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h2 className="text-2xl font-bold text-ink-900 sm:text-3xl">
                                {str(t?.jobs_section?.title)}
                            </h2>
                            <p className="mt-2 text-ink-600">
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
                        <EmptyState
                            icon={Search}
                            title={str(t?.jobs_section?.none_title)}
                            description={str(t?.jobs_section?.none_description)}
                        />
                    ) : (
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {posts.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    t={t}
                                    locale={locale}
                                    showPostedTime
                                />
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="border-t border-ink-200 bg-ink-50 py-24">
                <div className="mx-auto max-w-6xl px-4">
                    <div className="mb-16 text-center">
                        <h2 className="text-3xl font-bold text-ink-900 md:text-4xl">
                            {str(t?.how?.title)}
                        </h2>
                        <p className="mt-4 text-lg text-ink-600">
                            {str(t?.how?.description)}
                        </p>
                    </div>

                    <div className="grid gap-8 lg:grid-cols-2">
                        <div className="relative overflow-hidden rounded-3xl border border-ink-200 bg-white p-8 shadow-sm lg:p-12">
                            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-bl-full bg-brand-50"></div>
                            <div className="relative">
                                <div className="mb-8 flex items-center gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-800">
                                        <Users className="h-7 w-7" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-ink-900">
                                        {str(t?.how?.guardians_title)}
                                    </h3>
                                </div>
                                <HowGuardian className="mb-8 h-32 w-full max-w-56 text-brand-700" />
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
                                            <p className="pt-1 font-medium text-ink-700">
                                                {step}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="relative overflow-hidden rounded-3xl border border-ink-200 bg-white p-8 shadow-sm lg:p-12">
                            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-bl-full bg-gold-50"></div>
                            <div className="relative">
                                <div className="mb-8 flex items-center gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-100 text-gold-800">
                                        <BookMarked className="h-7 w-7" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-ink-900">
                                        {str(t?.how?.tutors_title)}
                                    </h3>
                                </div>
                                <HowTutor className="mb-8 h-32 w-full max-w-56 text-gold-700" />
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
                                            <p className="pt-1 font-medium text-ink-700">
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

            <PublicFooter labels={footerLabels(t)} />
        </div>
    );
}
