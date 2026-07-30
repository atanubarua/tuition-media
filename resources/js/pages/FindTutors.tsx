import { Head, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    Filter,
    Loader2,
    MapPin,
    Search,
    Sparkles,
    User,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import ReactSelect from 'react-select';
import AutocompleteInput from '@/components/autocomplete-input';
import { EmptyState } from '@/components/public/empty-state';
import { FilterSheet } from '@/components/public/filter-sheet';
import { TutorCard } from '@/components/public/tutor-card';
import PublicFooter from '@/components/public-footer';
import PublicNavbar from '@/components/public-navbar';
import { footerLabels, replaceVars, str } from '@/lib/i18n-helpers';
import { selectStyles } from '@/lib/select-theme';

type T = Record<string, any>;

type Subject = { id: number; name: string };
type Subdistrict = { id: number; name: string; type: string };
type University = { id: number; name: string };

const CLASS_OPTIONS = [
    { value: 'nursery', label: 'Nursery' },
    { value: 'kg', label: 'KG' },
    { value: '1', label: 'Class 1' },
    { value: '2', label: 'Class 2' },
    { value: '3', label: 'Class 3' },
    { value: '4', label: 'Class 4' },
    { value: '5', label: 'Class 5' },
    { value: '6', label: 'Class 6' },
    { value: '7', label: 'Class 7' },
    { value: '8', label: 'Class 8' },
    { value: '9', label: 'Class 9' },
    { value: '10', label: 'Class 10' },
    { value: '11', label: 'Class 11' },
    { value: '12', label: 'Class 12' },
];

const NEEDS_GROUP = ['9', '10', '11', '12'];

type TutorProfile = {
    id: number;
    teachable_levels: string[] | null;
    teachable_classes: string[] | null;
    teachable_groups: string[] | null;
    teachable_mediums: string[] | null;
    experience_months: number | null;
    profile_photo: string | null;
    bio: string | null;
    is_verified: boolean;
    university: University | null;
    department: string | null;
    occupation: 'student' | 'employed' | 'other' | null;
    job_title: string | null;
    job_organization: string | null;
    academic_year: number | null;
    intake_year: number | null;
    subjects: Subject[];
    preferred_locations: Subdistrict[];
};

type MatchReasons = {
    in_area: boolean;
    subjects: number;
    class_match: boolean;
};

type Tutor = {
    id: number;
    name: string;
    gender: string;
    tutor_profile: TutorProfile;
    match_reasons?: MatchReasons | null;
};

type PaginatedTutors = {
    data: Tutor[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
    total: number;
};

type Filters = {
    location: string;
    class_level: string;
    academic_group: string;
    subject: string;
    gender: string;
    university: string;
};

type FindTutorFilterFieldsProps = {
    location: string;
    setLocation: (value: string) => void;
    university: string;
    setUniversity: (value: string) => void;
    universities: University[];
    classLevel: string;
    onClassChange: (value: string) => void;
    academicGroup: string;
    setAcademicGroup: (value: string) => void;
    gender: string;
    setGender: (value: string) => void;
    instanceId: string;
    t: T;
};

// The filter fields shared by the always-visible desktop sidebar and the
// mobile FilterSheet drawer — kept as one component so both surfaces render
// identical form controls off the same state.
function FindTutorFilterFields({
    location,
    setLocation,
    university,
    setUniversity,
    universities,
    classLevel,
    onClassChange,
    academicGroup,
    setAcademicGroup,
    gender,
    setGender,
    instanceId,
    t,
}: FindTutorFilterFieldsProps) {
    return (
        <>
            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    {str(t?.find_tutors?.label_area, 'Area / Location')}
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
                        t?.find_tutors?.placeholder_area,
                        'e.g. Dhanmondi, Mirpur...',
                    )}
                    icon={<MapPin className="h-4 w-4 text-ink-400" />}
                    className="w-full rounded-xl border border-ink-300 py-2.5 pl-10 text-sm text-ink-900 focus:border-brand-600 focus:ring-brand-600"
                />
            </div>
            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    {str(
                        t?.find_tutors?.label_university,
                        'University / Institution',
                    )}
                </label>
                <ReactSelect
                    instanceId={instanceId}
                    isClearable
                    isSearchable
                    placeholder={str(
                        t?.find_tutors?.any_university,
                        'Any University',
                    )}
                    value={
                        university
                            ? { value: university, label: university }
                            : null
                    }
                    onChange={(opt) => setUniversity(opt ? opt.value : '')}
                    options={universities.map((u) => ({
                        value: u.name,
                        label: u.name,
                    }))}
                    styles={selectStyles<{ value: string; label: string }>({
                        size: 'md',
                    })}
                />
            </div>
            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    Class
                </label>
                <div className="relative">
                    <BookOpen className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
                    <select
                        value={classLevel}
                        onChange={(e) => onClassChange(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-ink-300 bg-white py-2.5 pl-10 text-sm text-ink-900 focus:border-brand-600 focus:ring-brand-600"
                    >
                        <option value="">Any Class</option>
                        {CLASS_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            {NEEDS_GROUP.includes(classLevel) && (
                <div>
                    <label className="mb-2 block text-sm font-semibold text-ink-700">
                        Academic Group
                    </label>
                    <div className="relative">
                        <BookOpen className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
                        <select
                            value={academicGroup}
                            onChange={(e) => setAcademicGroup(e.target.value)}
                            className="w-full appearance-none rounded-xl border border-ink-300 bg-white py-2.5 pl-10 text-sm text-ink-900 focus:border-brand-600 focus:ring-brand-600"
                        >
                            <option value="">Any Group</option>
                            <option value="science">Science</option>
                            <option value="commerce">Commerce</option>
                            <option value="arts">Arts</option>
                        </select>
                    </div>
                </div>
            )}
            <div>
                <label className="mb-2 block text-sm font-semibold text-ink-700">
                    {str(
                        t?.find_tutors?.label_gender,
                        'Tutor Gender Preference',
                    )}
                </label>
                <div className="relative">
                    <User className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
                    <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-ink-300 bg-white py-2.5 pl-10 text-sm text-ink-900 focus:border-brand-600 focus:ring-brand-600"
                    >
                        <option value="any">
                            {str(t?.find_tutors?.any_gender, 'Any Gender')}
                        </option>
                        <option value="male">
                            {str(t?.find_tutors?.gender_male, 'Male')}
                        </option>
                        <option value="female">
                            {str(t?.find_tutors?.gender_female, 'Female')}
                        </option>
                    </select>
                </div>
            </div>
        </>
    );
}

export default function FindTutors({
    tutors,
    filters,
    universities,
    personalized = false,
    showPostNudge = false,
    canRegister = true,
}: {
    tutors: PaginatedTutors;
    filters: Filters;
    universities: University[];
    personalized?: boolean;
    showPostNudge?: boolean;
    canRegister?: boolean;
}) {
    const { translations: t } = usePage().props as any;

    const [location, setLocation] = useState(filters.location || '');
    const [classLevel, setClassLevel] = useState(filters.class_level || '');
    const [academicGroup, setAcademicGroup] = useState(
        filters.academic_group || '',
    );
    const [gender, setGender] = useState(filters.gender || 'any');
    const [university, setUniversity] = useState(filters.university || '');
    const [isFiltering, setIsFiltering] = useState(false);
    const [filterSheetOpen, setFilterSheetOpen] = useState(false);

    const onClassChange = (next: string) => {
        setClassLevel(next);
        setAcademicGroup('');
    };

    const applyFilters = () => {
        const params: Record<string, string> = {};

        if (location.trim()) {
            params.location = location.trim();
        }

        if (classLevel) {
            params.class_level = classLevel;
        }

        if (classLevel && NEEDS_GROUP.includes(classLevel) && academicGroup) {
            params.academic_group = academicGroup;
        }

        if (university.trim()) {
            params.university = university.trim();
        }

        if (gender !== 'any') {
            params.gender = gender;
        }

        router.get('/find-tutors', params, {
            preserveState: true,
            preserveScroll: true,
            onStart: () => setIsFiltering(true),
            onError: () => setIsFiltering(false),
            onFinish: () => setIsFiltering(false),
        });
    };

    const handleFilterSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const clearFilters = () => {
        setLocation('');
        setClassLevel('');
        setAcademicGroup('');
        setGender('any');
        setUniversity('');
        router.get('/find-tutors');
    };

    const activeFilterCount = [
        filters.location,
        filters.class_level,
        filters.university,
        filters.gender && filters.gender !== 'any' ? filters.gender : '',
    ].filter(Boolean).length;

    return (
        <div className="flex min-h-screen flex-col bg-ink-50 font-sans text-ink-900 selection:bg-brand-200 selection:text-brand-900">
            <Head
                title={str(
                    t?.find_tutors?.page_title,
                    'Find Tutors – Tuition Media',
                )}
            />
            {isFiltering && (
                <div className="fixed inset-0 z-[90] flex items-center justify-center bg-white/75 backdrop-blur-sm">
                    <div className="flex items-center gap-3 rounded-xl border border-ink-200 bg-white px-5 py-4 shadow-lg">
                        <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
                        <p className="text-sm font-semibold text-ink-700">
                            {str(
                                t?.find_tutors?.applying_filters,
                                'Applying filters...',
                            )}
                        </p>
                    </div>
                </div>
            )}

            <PublicNavbar canRegister={canRegister} active="find-tutors" />

            <div className="border-b border-ink-200 bg-white pt-8 pb-7">
                <div className="mx-auto max-w-7xl px-4 lg:px-8">
                    <h1 className="text-2xl font-extrabold text-ink-900 md:text-3xl">
                        {str(t?.find_tutors?.heading, 'Find the Perfect Tutor')}
                    </h1>
                    <p className="mt-2 text-base text-ink-600">
                        {replaceVars(
                            str(
                                t?.find_tutors?.subheading,
                                'Browse through our directory of :count qualified and verified educators across Bangladesh.',
                            ),
                            { count: tutors.total },
                        )}
                    </p>
                </div>
            </div>

            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 lg:flex-row lg:px-8">
                <div className="lg:hidden">
                    <FilterSheet
                        title={str(t?.find_tutors?.filters_heading, 'Filters')}
                        triggerLabel={str(
                            t?.find_tutors?.filters_heading,
                            'Filters',
                        )}
                        applyLabel={str(
                            t?.find_tutors?.apply_filters,
                            'Apply Filters',
                        )}
                        resetLabel={str(t?.find_tutors?.clear_all, 'Reset')}
                        activeCount={activeFilterCount}
                        open={filterSheetOpen}
                        onOpenChange={setFilterSheetOpen}
                        onApply={() => {
                            setFilterSheetOpen(false);
                            applyFilters();
                        }}
                        onReset={() => {
                            setFilterSheetOpen(false);
                            clearFilters();
                        }}
                    >
                        <div className="space-y-6">
                            <FindTutorFilterFields
                                location={location}
                                setLocation={setLocation}
                                university={university}
                                setUniversity={setUniversity}
                                universities={universities}
                                classLevel={classLevel}
                                onClassChange={onClassChange}
                                academicGroup={academicGroup}
                                setAcademicGroup={setAcademicGroup}
                                gender={gender}
                                setGender={setGender}
                                instanceId="tutor-university-mobile"
                                t={t}
                            />
                        </div>
                    </FilterSheet>
                </div>

                <aside className="hidden w-full shrink-0 lg:block lg:w-72">
                    <div className="sticky top-24 rounded-2xl border border-ink-200 bg-white p-6 shadow-sm">
                        <div className="mb-6 flex items-center gap-2 border-b border-ink-100 pb-4">
                            <Filter className="h-5 w-5 text-brand-700" />
                            <h2 className="text-lg font-bold text-ink-900">
                                {str(
                                    t?.find_tutors?.filters_heading,
                                    'Filters',
                                )}
                            </h2>
                        </div>
                        <form
                            onSubmit={handleFilterSubmit}
                            className="space-y-6"
                        >
                            <FindTutorFilterFields
                                location={location}
                                setLocation={setLocation}
                                university={university}
                                setUniversity={setUniversity}
                                universities={universities}
                                classLevel={classLevel}
                                onClassChange={onClassChange}
                                academicGroup={academicGroup}
                                setAcademicGroup={setAcademicGroup}
                                gender={gender}
                                setGender={setGender}
                                instanceId="tutor-university-desktop"
                                t={t}
                            />
                            <div className="flex gap-2 pt-2">
                                <button
                                    type="submit"
                                    disabled={isFiltering}
                                    className="flex-1 rounded-xl bg-brand-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                    {isFiltering
                                        ? str(
                                              t?.find_tutors?.applying_filters,
                                              'Applying Filters...',
                                          )
                                        : str(
                                              t?.find_tutors?.apply_filters,
                                              'Apply Filters',
                                          )}
                                </button>
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    disabled={
                                        !filters.location &&
                                        !filters.class_level &&
                                        !filters.university &&
                                        filters.gender === 'any'
                                    }
                                    className="rounded-xl bg-ink-100 px-4 py-3 text-sm font-semibold text-ink-600 transition hover:bg-ink-200 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {str(t?.find_tutors?.clear_all, 'Reset')}
                                </button>
                            </div>
                        </form>
                    </div>
                </aside>

                <main className="flex-1">
                    {personalized && (
                        <div className="mb-5 flex items-center gap-2">
                            <Sparkles className="h-5 w-5 text-brand-700" />
                            <h2 className="text-lg font-bold text-ink-900">
                                {str(
                                    t?.find_tutors?.recommended_heading,
                                    'Recommended for you',
                                )}
                            </h2>
                        </div>
                    )}

                    {showPostNudge && (
                        <div className="mb-5 flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm text-ink-600">
                            <Sparkles className="h-4 w-4 shrink-0 text-brand-600" />
                            <span>
                                {str(
                                    t?.find_tutors?.post_nudge,
                                    'Post a tuition requirement to see tutors matched to you.',
                                )}
                            </span>
                        </div>
                    )}

                    {(filters.location ||
                        filters.class_level ||
                        filters.university ||
                        filters.gender !== 'any') && (
                        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
                            <span className="text-ink-500">
                                {str(
                                    t?.find_tutors?.showing_results_for,
                                    'Showing results for:',
                                )}
                            </span>
                            {filters.location && (
                                <span className="inline-flex items-center rounded-full bg-facet-location-surface px-3 py-1 font-medium text-facet-location-ink">
                                    {filters.location}
                                </span>
                            )}
                            {filters.class_level && (
                                <span className="inline-flex items-center rounded-full bg-facet-class-surface px-3 py-1 font-medium text-facet-class-ink">
                                    {CLASS_OPTIONS.find(
                                        (o) => o.value === filters.class_level,
                                    )?.label ?? filters.class_level}
                                    {filters.academic_group &&
                                        ` · ${filters.academic_group.charAt(0).toUpperCase() + filters.academic_group.slice(1)}`}
                                </span>
                            )}
                            {filters.university && (
                                <span className="inline-flex items-center rounded-full bg-facet-university-surface px-3 py-1 font-medium text-facet-university-ink">
                                    {filters.university}
                                </span>
                            )}
                            {filters.gender !== 'any' && (
                                <span className="inline-flex items-center rounded-full bg-facet-subject-surface px-3 py-1 font-medium text-facet-subject-ink capitalize">
                                    {replaceVars(
                                        str(
                                            t?.find_tutors?.gender_only,
                                            ':gender Only',
                                        ),
                                        { gender: filters.gender },
                                    )}
                                </span>
                            )}
                        </div>
                    )}

                    {tutors.data.length === 0 ? (
                        <EmptyState
                            icon={Search}
                            title={str(
                                t?.find_tutors?.no_tutors_title,
                                'No tutors found',
                            )}
                            description={str(
                                t?.find_tutors?.no_tutors_body,
                                "We couldn't find any tutors matching your exact criteria. Try broadening your search filters.",
                            )}
                            action={{
                                label: str(
                                    t?.find_tutors?.clear_search,
                                    'Clear search filters',
                                ),
                                onClick: clearFilters,
                            }}
                        />
                    ) : (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                            {tutors.data.map((tutor) => (
                                <TutorCard key={tutor.id} tutor={tutor} t={t} />
                            ))}
                        </div>
                    )}

                    {tutors.last_page > 1 && (
                        <div className="mt-12 flex justify-center">
                            <div className="inline-flex overflow-hidden rounded-xl border border-ink-200 bg-white shadow-sm">
                                {tutors.links.map((link, i) => {
                                    const isLast =
                                        i === tutors.links.length - 1;

                                    if (!link.url) {
                                        return (
                                            <span
                                                key={i}
                                                className={`border-ink-200 bg-ink-50 px-4 py-2 text-sm font-medium text-ink-400 ${!isLast ? 'border-r' : ''}`}
                                                dangerouslySetInnerHTML={{
                                                    __html: link.label,
                                                }}
                                            />
                                        );
                                    }

                                    return (
                                        <button
                                            key={i}
                                            onClick={() => {
                                                setIsFiltering(true);
                                                router.visit(link.url!, {
                                                    preserveState: true,
                                                    onFinish: () =>
                                                        setIsFiltering(false),
                                                });
                                            }}
                                            className={`cursor-pointer px-4 py-2 text-sm font-medium transition-colors ${link.active ? 'bg-brand-700 text-white' : 'text-ink-600 hover:bg-ink-50 hover:text-brand-700'} ${!isLast ? 'border-r border-ink-200' : ''}`}
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </main>
            </div>

            <PublicFooter labels={footerLabels(t)} />
        </div>
    );
}
