import { Head, router, usePage } from '@inertiajs/react';
import {
    MapPin,
    Search,
    GraduationCap,
    Filter,
    Loader2,
    ChevronDown,
    BookOpen,
    X,
    Heart,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import {
    store as savePost,
    destroy as unsavePost,
} from '@/actions/App/Http/Controllers/Tutor/SavedTuitionPostController';
import AutocompleteInput from '@/components/autocomplete-input';
import { EmptyState } from '@/components/public/empty-state';
import { FilterSheet } from '@/components/public/filter-sheet';
import { PostCard } from '@/components/public/post-card';
import PublicFooter from '@/components/public-footer';
import PublicNavbar from '@/components/public-navbar';
import { footerLabels, replaceVars, str } from '@/lib/i18n-helpers';

type Subject = { id: number; name: string };
type Student = {
    id: number;
    academic_level: string;
    class_level: string | null;
    medium: string;
    subjects: Subject[];
};
type MatchReasons = {
    in_area: boolean;
    subjects: number;
    class_match: boolean;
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
    published_at: string;
    students: Student[];
    match_reasons?: MatchReasons;
};

type PaginatedPosts = {
    data: Post[];
    links: { url: string | null; label: string; active: boolean }[];
    total: number;
    last_page: number;
};

type T = Record<string, any>;

function levelLabel(level: string, t: T) {
    return str(t?.card?.levels?.[level], level);
}

function classLabel(value: string | null, t: T) {
    if (!value) {
        return '';
    }

    if (value === 'nursery') {
        return str(t?.card?.class_nursery, 'Nursery');
    }

    if (value === 'kg') {
        return str(t?.card?.class_kg, 'KG');
    }

    return str(t?.card?.class_level, `Class ${value}`).replace(':level', value);
}

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function FilterChip({
    label,
    onRemove,
}: {
    label: string;
    onRemove: () => void;
}) {
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-sm font-medium text-brand-900">
            {label}
            <button
                type="button"
                onClick={onRemove}
                className="rounded-full p-0.5 text-brand-600 transition hover:bg-brand-100 hover:text-brand-800"
                aria-label="Remove filter"
            >
                <X className="h-3 w-3" />
            </button>
        </span>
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

const academicLevelOptions = [
    { value: 'primary', fallback: 'Primary' },
    { value: 'high_school', fallback: 'High School' },
    { value: 'college', fallback: 'College' },
    { value: 'honors', fallback: 'Honors' },
];

// The classes that belong to each broad academic level. 'honors' has no class.
const classesByLevel: Record<string, string[]> = {
    primary: ['nursery', 'kg', '1', '2', '3', '4', '5'],
    high_school: ['6', '7', '8', '9', '10'],
    college: ['11', '12'],
    honors: [],
};

type TuitionFilterFieldsProps = {
    location: string;
    setLocation: (value: string) => void;
    level: string;
    onLevelChange: (value: string) => void;
    classLevel: string;
    onClassChange: (value: string) => void;
    classDisabled: boolean;
    visibleClassOptions: { value: string; label: string }[];
    academicGroup: string;
    setAcademicGroup: (value: string) => void;
    shouldShowGroup: boolean;
    gender: string;
    setGender: (value: string) => void;
    minSalary: string;
    setMinSalary: (value: string) => void;
    maxDays: string;
    setMaxDays: (value: string) => void;
    t: T;
};

// The filter fields shared by the always-visible desktop sidebar and the
// mobile FilterSheet drawer — kept as one component so both surfaces render
// identical form controls off the same state.
function TuitionFilterFields({
    location,
    setLocation,
    level,
    onLevelChange,
    classLevel,
    onClassChange,
    classDisabled,
    visibleClassOptions,
    academicGroup,
    setAcademicGroup,
    shouldShowGroup,
    gender,
    setGender,
    minSalary,
    setMinSalary,
    maxDays,
    setMaxDays,
    t,
}: TuitionFilterFieldsProps) {
    return (
        <div className="space-y-5">
            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    {str(t?.tuition_jobs?.label_location, 'Area / Location')}
                </label>
                <AutocompleteInput
                    value={location}
                    onChange={setLocation}
                    fetchUrl={(q) =>
                        `/api/locations?q=${encodeURIComponent(q)}`
                    }
                    mapLabel={(s) => s.label}
                    mapValue={(s) => s.name}
                    placeholder={str(
                        t?.tuition_jobs?.placeholder_location,
                        'Area or District...',
                    )}
                    icon={<MapPin className="h-4 w-4 text-ink-400" />}
                    className="w-full min-w-0 rounded-xl border border-ink-300 px-4 py-2.5 pl-10 text-sm"
                />
            </div>

            <div className="space-y-4 rounded-xl border border-ink-200 bg-ink-50/60 p-4">
                <div>
                    <h3 className="text-sm font-bold text-ink-800">
                        {str(
                            t?.tuition_jobs?.student_level_heading,
                            'Student Level',
                        )}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-500">
                        {str(
                            t?.tuition_jobs?.student_level_hint,
                            'Pick a broad level, or narrow to a specific class.',
                        )}
                    </p>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-ink-700">
                        {str(t?.tuition_jobs?.label_level, 'Academic Level')}
                    </label>
                    <select
                        value={level}
                        onChange={(e) => onLevelChange(e.target.value)}
                        className="w-full min-w-0 rounded-xl border border-ink-300 bg-white px-4 py-2.5 text-sm"
                    >
                        <option value="">
                            {str(
                                t?.tuition_jobs?.any_level,
                                'Any Academic Level',
                            )}
                        </option>
                        {academicLevelOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {str(
                                    t?.card?.levels?.[option.value],
                                    option.fallback,
                                )}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-ink-700">
                        {str(t?.tuition_jobs?.label_class, 'Class')}
                    </label>
                    <div className="relative">
                        <GraduationCap className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
                        <select
                            value={classLevel}
                            onChange={(e) => onClassChange(e.target.value)}
                            disabled={classDisabled}
                            className="w-full min-w-0 appearance-none rounded-xl border border-ink-300 bg-white px-4 py-2.5 pr-10 pl-10 text-sm disabled:cursor-not-allowed disabled:bg-ink-100 disabled:text-ink-400"
                        >
                            <option value="">
                                {str(
                                    t?.tuition_jobs?.placeholder_class,
                                    'Select Class',
                                )}
                            </option>
                            {visibleClassOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
                    </div>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-ink-700">
                        {str(t?.tuition_jobs?.label_group, 'Academic Group')}
                    </label>
                    <div className="relative">
                        <BookOpen className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
                        <select
                            value={academicGroup}
                            onChange={(e) => setAcademicGroup(e.target.value)}
                            disabled={!shouldShowGroup}
                            className="w-full min-w-0 appearance-none rounded-xl border border-ink-300 bg-white px-4 py-2.5 pr-10 pl-10 text-sm disabled:cursor-not-allowed disabled:bg-ink-100 disabled:text-ink-400"
                        >
                            <option value="">
                                {shouldShowGroup
                                    ? str(
                                          t?.tuition_jobs?.placeholder_group,
                                          'Select Group',
                                      )
                                    : str(
                                          t?.tuition_jobs?.group_disabled_hint,
                                          'Select Group (class 9-12 only)',
                                      )}
                            </option>
                            {groupOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
                    </div>
                </div>
            </div>

            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    {str(
                        t?.tuition_jobs?.label_gender,
                        'Tutor Gender Preference',
                    )}
                </label>
                <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-ink-300 px-4 py-2.5 text-sm"
                >
                    <option value="any">
                        {str(t?.tuition_jobs?.any_gender, 'Any Tutor Gender')}
                    </option>
                    <option value="male">
                        {str(t?.tuition_jobs?.male_tutor, 'Male Tutor')}
                    </option>
                    <option value="female">
                        {str(t?.tuition_jobs?.female_tutor, 'Female Tutor')}
                    </option>
                </select>
            </div>

            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    {str(t?.tuition_jobs?.label_min_salary, 'Minimum Budget')}
                </label>
                <input
                    value={minSalary}
                    onChange={(e) => setMinSalary(e.target.value)}
                    placeholder={str(
                        t?.tuition_jobs?.placeholder_min_salary,
                        'Minimum Budget (BDT)',
                    )}
                    type="number"
                    min={0}
                    className="w-full min-w-0 rounded-xl border border-ink-300 px-4 py-2.5 text-sm"
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    {str(t?.tuition_jobs?.label_max_days, 'Max Days / Week')}
                </label>
                <input
                    value={maxDays}
                    onChange={(e) => setMaxDays(e.target.value)}
                    placeholder={str(
                        t?.tuition_jobs?.placeholder_max_days,
                        'Max Days/Week',
                    )}
                    type="number"
                    min={1}
                    max={7}
                    className="w-full min-w-0 rounded-xl border border-ink-300 px-4 py-2.5 text-sm"
                />
            </div>
        </div>
    );
}

export default function TuitionJobsPage({
    posts,
    tab = 'recent',
    tabsAvailable = false,
    savedIds = [],
    filters,
    canRegister = true,
}: {
    posts: PaginatedPosts;
    tab?: 'best' | 'recent' | 'saved';
    tabsAvailable?: boolean;
    savedIds?: number[];
    filters: {
        location: string;
        class_level: string;
        academic_group: string;
        gender: string;
        level: string;
        min_salary: number | null;
        max_days: number | null;
    };
    canRegister?: boolean;
}) {
    const { translations: t, locale } = usePage().props as any;
    const [savedSet, setSavedSet] = useState<Set<number>>(
        () => new Set(savedIds),
    );

    const toggleSave = (post: Post) => {
        const isSaved = savedSet.has(post.id);
        setSavedSet((prev) => {
            const next = new Set(prev);

            if (isSaved) {
                next.delete(post.id);
            } else {
                next.add(post.id);
            }

            return next;
        });

        const action = isSaved ? unsavePost(post.id) : savePost(post.id);
        router.visit(action.url, {
            method: action.method,
            preserveScroll: true,
            preserveState: true,
            only: ['posts', 'savedIds'],
        });
    };

    const [location, setLocation] = useState(filters.location ?? '');
    const [classLevel, setClassLevel] = useState(filters.class_level ?? '');
    const [academicGroup, setAcademicGroup] = useState(
        filters.academic_group ?? '',
    );
    const [gender, setGender] = useState(filters.gender ?? 'any');
    const [level, setLevel] = useState(filters.level ?? '');
    const [minSalary, setMinSalary] = useState(
        filters.min_salary ? String(filters.min_salary) : '',
    );
    const [maxDays, setMaxDays] = useState(
        filters.max_days ? String(filters.max_days) : '',
    );
    const [isFiltering, setIsFiltering] = useState(false);
    const [filterSheetOpen, setFilterSheetOpen] = useState(false);

    const shouldShowGroup = ['9', '10', '11', '12'].includes(classLevel);
    // 'honors' students have no class grade, so the Class picker is disabled for them.
    const classDisabled = level === 'honors';
    // Class options cascade from the selected Academic Level; show all when 'Any'.
    const visibleClassOptions =
        level && classesByLevel[level]
            ? classOptions.filter((o) =>
                  classesByLevel[level].includes(o.value),
              )
            : classOptions;

    const onClassChange = (next: string) => {
        setClassLevel(next);

        if (!['9', '10', '11', '12'].includes(next)) {
            setAcademicGroup('');
        }
    };

    const onLevelChange = (next: string) => {
        setLevel(next);

        // Clear the class if it no longer belongs to the chosen level.
        if (next && classLevel && !classesByLevel[next]?.includes(classLevel)) {
            setClassLevel('');
            setAcademicGroup('');
        }
    };

    const navigate = (params: Record<string, string | number | undefined>) => {
        // Always send the active tab explicitly — the server default differs by role,
        // so omitting it (e.g. for 'recent') would bounce an eligible tutor back to 'best'.
        const merged = { tab, ...params };
        router.get('/tuition-jobs', merged, {
            preserveState: true,
            preserveScroll: true,
            onStart: () => setIsFiltering(true),
            onError: () => setIsFiltering(false),
            onFinish: () => setIsFiltering(false),
        });
    };

    const currentFilterParams = (): Record<
        string,
        string | number | undefined
    > => ({
        location: location.trim() || undefined,
        class_level: classLevel || undefined,
        academic_group: shouldShowGroup
            ? academicGroup || undefined
            : undefined,
        gender: gender !== 'any' ? gender : undefined,
        level: level || undefined,
        min_salary: minSalary.trim() || undefined,
        max_days: maxDays.trim() || undefined,
    });

    const applyFilters = () => navigate(currentFilterParams());

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const selectTab = (nextTab: 'best' | 'recent' | 'saved') => {
        if (nextTab === tab) {
            return;
        }

        navigate({ ...currentFilterParams(), tab: nextTab });
    };

    const resetFilters = () => {
        setLocation('');
        setClassLevel('');
        setAcademicGroup('');
        setGender('any');
        setLevel('');
        setMinSalary('');
        setMaxDays('');
        navigate({});
    };

    const removeFilter = (key: string) => {
        const next: Record<string, string | number | undefined> = {
            location: filters.location || undefined,
            class_level: filters.class_level || undefined,
            academic_group: filters.academic_group || undefined,
            gender:
                filters.gender && filters.gender !== 'any'
                    ? filters.gender
                    : undefined,
            level: filters.level || undefined,
            min_salary: filters.min_salary ?? undefined,
            max_days: filters.max_days ?? undefined,
        };
        delete next[key];

        if (key === 'location') {
            setLocation('');
        }

        if (key === 'class_level') {
            setClassLevel('');
            setAcademicGroup('');
            delete next.academic_group;
        }

        if (key === 'academic_group') {
            setAcademicGroup('');
        }

        if (key === 'gender') {
            setGender('any');
        }

        if (key === 'level') {
            setLevel('');
        }

        if (key === 'min_salary') {
            setMinSalary('');
        }

        if (key === 'max_days') {
            setMaxDays('');
        }

        navigate(next);
    };

    const hasActiveFilters = !!(
        filters.location ||
        filters.class_level ||
        filters.academic_group ||
        (filters.gender && filters.gender !== 'any') ||
        filters.level ||
        filters.min_salary ||
        filters.max_days
    );
    const activeFilterCount = [
        filters.location,
        filters.class_level,
        filters.academic_group,
        filters.gender && filters.gender !== 'any' ? filters.gender : '',
        filters.level,
        filters.min_salary,
        filters.max_days,
    ].filter(Boolean).length;

    return (
        <div className="min-h-screen bg-ink-50 text-ink-900">
            <Head
                title={str(
                    t?.tuition_jobs?.page_title,
                    'All Tuition Jobs - Tuition Media',
                )}
            />
            {isFiltering && (
                <div className="fixed inset-0 z-[90] flex items-center justify-center bg-white/75 backdrop-blur-sm">
                    <div className="flex items-center gap-3 rounded-xl border border-ink-200 bg-white px-5 py-4 shadow-lg">
                        <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
                        <p className="text-sm font-semibold text-ink-700">
                            {str(
                                t?.tuition_jobs?.applying_filters,
                                'Applying filters...',
                            )}
                        </p>
                    </div>
                </div>
            )}
            <PublicNavbar canRegister={canRegister} active="tuition-jobs" />

            <div className="border-b border-ink-200 bg-white pt-8 pb-7">
                <div className="mx-auto max-w-7xl px-4 lg:px-8">
                    <h1 className="text-2xl font-extrabold text-ink-900 md:text-3xl">
                        {str(t?.tuition_jobs?.heading, 'All Tuition Jobs')}
                    </h1>
                    <p className="mt-2 text-base text-ink-600">
                        {str(
                            t?.tuition_jobs?.subheading,
                            'Browse all available tuition posts with tutor-focused filters.',
                        )}
                    </p>
                </div>
            </div>

            <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
                <div className="flex flex-col gap-8 lg:flex-row">
                    <div className="lg:hidden">
                        <FilterSheet
                            title={str(
                                t?.tuition_jobs?.filter_heading,
                                'Filter Tuition Jobs',
                            )}
                            triggerLabel={str(
                                t?.tuition_jobs?.filter_heading,
                                'Filter Tuition Jobs',
                            )}
                            applyLabel={str(t?.tuition_jobs?.apply, 'Apply')}
                            resetLabel={str(t?.tuition_jobs?.reset, 'Reset')}
                            activeCount={activeFilterCount}
                            open={filterSheetOpen}
                            onOpenChange={setFilterSheetOpen}
                            onApply={() => {
                                setFilterSheetOpen(false);
                                applyFilters();
                            }}
                            onReset={() => {
                                setFilterSheetOpen(false);
                                resetFilters();
                            }}
                        >
                            <TuitionFilterFields
                                location={location}
                                setLocation={setLocation}
                                level={level}
                                onLevelChange={onLevelChange}
                                classLevel={classLevel}
                                onClassChange={onClassChange}
                                classDisabled={classDisabled}
                                visibleClassOptions={visibleClassOptions}
                                academicGroup={academicGroup}
                                setAcademicGroup={setAcademicGroup}
                                shouldShowGroup={shouldShowGroup}
                                gender={gender}
                                setGender={setGender}
                                minSalary={minSalary}
                                setMinSalary={setMinSalary}
                                maxDays={maxDays}
                                setMaxDays={setMaxDays}
                                t={t}
                            />
                        </FilterSheet>
                    </div>

                    <aside className="hidden w-full shrink-0 lg:block lg:w-72">
                        <form
                            onSubmit={onSubmit}
                            className="sticky top-24 rounded-2xl border border-ink-200 bg-white p-6 shadow-sm"
                        >
                            <div className="mb-6 flex items-center gap-2 border-b border-ink-100 pb-4">
                                <Filter className="h-5 w-5 text-brand-700" />
                                <h2 className="text-lg font-bold text-ink-900">
                                    {str(
                                        t?.tuition_jobs?.filter_heading,
                                        'Filter Tuition Jobs',
                                    )}
                                </h2>
                            </div>

                            <TuitionFilterFields
                                location={location}
                                setLocation={setLocation}
                                level={level}
                                onLevelChange={onLevelChange}
                                classLevel={classLevel}
                                onClassChange={onClassChange}
                                classDisabled={classDisabled}
                                visibleClassOptions={visibleClassOptions}
                                academicGroup={academicGroup}
                                setAcademicGroup={setAcademicGroup}
                                shouldShowGroup={shouldShowGroup}
                                gender={gender}
                                setGender={setGender}
                                minSalary={minSalary}
                                setMinSalary={setMinSalary}
                                maxDays={maxDays}
                                setMaxDays={setMaxDays}
                                t={t}
                            />

                            <div className="mt-5 flex gap-2">
                                <button
                                    type="submit"
                                    disabled={isFiltering}
                                    className="flex-1 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {str(t?.tuition_jobs?.apply, 'Apply')}
                                </button>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    disabled={!hasActiveFilters}
                                    className="rounded-xl bg-ink-100 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-200 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {str(t?.tuition_jobs?.reset, 'Reset')}
                                </button>
                            </div>
                        </form>
                    </aside>

                    <main className="min-w-0 flex-1">
                        {tabsAvailable && (
                            <div className="mb-6 flex gap-1 border-b border-ink-200">
                                {(
                                    [
                                        [
                                            'best',
                                            t?.tuition_jobs?.tab_best,
                                            'Best matches',
                                        ],
                                        [
                                            'recent',
                                            t?.tuition_jobs?.tab_recent,
                                            'Most recent',
                                        ],
                                        [
                                            'saved',
                                            t?.tuition_jobs?.tab_saved,
                                            'Saved jobs',
                                        ],
                                    ] as const
                                ).map(([key, label, fallback]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => selectTab(key)}
                                        className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                                            tab === key
                                                ? 'border-brand-700 text-brand-800'
                                                : 'border-transparent text-ink-500 hover:text-ink-800'
                                        }`}
                                    >
                                        {str(label, fallback)}
                                    </button>
                                ))}
                            </div>
                        )}

                        {hasActiveFilters && (
                            <div className="mb-5 flex flex-wrap items-center gap-2">
                                <span className="text-sm text-ink-500">
                                    {str(
                                        t?.tuition_jobs?.showing_results_for,
                                        'Showing results for:',
                                    )}
                                </span>
                                {filters.location && (
                                    <FilterChip
                                        label={filters.location}
                                        onRemove={() =>
                                            removeFilter('location')
                                        }
                                    />
                                )}
                                {filters.class_level && (
                                    <FilterChip
                                        label={classLabel(
                                            filters.class_level,
                                            t,
                                        )}
                                        onRemove={() =>
                                            removeFilter('class_level')
                                        }
                                    />
                                )}
                                {filters.academic_group && (
                                    <FilterChip
                                        label={cap(filters.academic_group)}
                                        onRemove={() =>
                                            removeFilter('academic_group')
                                        }
                                    />
                                )}
                                {filters.gender && filters.gender !== 'any' && (
                                    <FilterChip
                                        label={cap(filters.gender)}
                                        onRemove={() => removeFilter('gender')}
                                    />
                                )}
                                {filters.level && (
                                    <FilterChip
                                        label={levelLabel(filters.level, t)}
                                        onRemove={() => removeFilter('level')}
                                    />
                                )}
                                {filters.min_salary && (
                                    <FilterChip
                                        label={`≥ ৳${Number(filters.min_salary).toLocaleString()}`}
                                        onRemove={() =>
                                            removeFilter('min_salary')
                                        }
                                    />
                                )}
                                {filters.max_days && (
                                    <FilterChip
                                        label={replaceVars(
                                            str(
                                                t?.tuition_jobs?.days_week,
                                                ':count d/wk',
                                            ),
                                            { count: filters.max_days },
                                        )}
                                        onRemove={() =>
                                            removeFilter('max_days')
                                        }
                                    />
                                )}
                            </div>
                        )}

                        <div className="text-sm font-medium text-ink-600">
                            {replaceVars(
                                str(
                                    t?.tuition_jobs?.posts_found,
                                    ':count posts found',
                                ),
                                { count: posts.total },
                            )}
                        </div>

                        {posts.data.length === 0 ? (
                            <div className="mt-6">
                                <EmptyState
                                    icon={tab === 'saved' ? Heart : Search}
                                    title={
                                        tab === 'saved'
                                            ? str(
                                                  t?.tuition_jobs?.saved_empty,
                                                  "You haven't saved any jobs yet.",
                                              )
                                            : str(
                                                  t?.tuition_jobs
                                                      ?.no_posts_title,
                                                  'No tuition posts found',
                                              )
                                    }
                                    description={
                                        tab === 'saved'
                                            ? str(
                                                  t?.tuition_jobs
                                                      ?.saved_empty_hint,
                                                  'Tap the heart on any tuition post to save it for later.',
                                              )
                                            : str(
                                                  t?.tuition_jobs?.no_posts,
                                                  'No tuition posts found for your search.',
                                              )
                                    }
                                    action={
                                        hasActiveFilters && tab !== 'saved'
                                            ? {
                                                  label: str(
                                                      t?.tuition_jobs
                                                          ?.empty_clear,
                                                      'Clear all filters',
                                                  ),
                                                  href: '/tuition-jobs',
                                              }
                                            : undefined
                                    }
                                />
                            </div>
                        ) : (
                            <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                                {posts.data.map((post) => (
                                    <PostCard
                                        key={post.id}
                                        post={post}
                                        t={t}
                                        locale={locale}
                                        showReasons={tab === 'best'}
                                        showClassLevels
                                        showPostedTime
                                        saveable={tabsAvailable}
                                        saved={savedSet.has(post.id)}
                                        onToggleSave={toggleSave}
                                    />
                                ))}
                            </div>
                        )}

                        {posts.last_page > 1 && (
                            <div className="mt-10 flex justify-center">
                                <div className="inline-flex overflow-hidden rounded-xl border border-ink-200 bg-white">
                                    {posts.links.map((link, i) =>
                                        link.url ? (
                                            <button
                                                key={i}
                                                onClick={() => {
                                                    setIsFiltering(true);
                                                    router.visit(link.url!, {
                                                        preserveState: true,
                                                        onFinish: () =>
                                                            setIsFiltering(
                                                                false,
                                                            ),
                                                    });
                                                }}
                                                className={`cursor-pointer px-4 py-2 text-sm ${link.active ? 'bg-brand-700 text-white' : 'text-ink-600 hover:bg-ink-50'}`}
                                                dangerouslySetInnerHTML={{
                                                    __html: link.label,
                                                }}
                                            />
                                        ) : (
                                            <span
                                                key={i}
                                                className="px-4 py-2 text-sm text-ink-400"
                                                dangerouslySetInnerHTML={{
                                                    __html: link.label,
                                                }}
                                            />
                                        ),
                                    )}
                                </div>
                            </div>
                        )}
                    </main>
                </div>
            </div>

            <PublicFooter labels={footerLabels(t)} />
        </div>
    );
}
