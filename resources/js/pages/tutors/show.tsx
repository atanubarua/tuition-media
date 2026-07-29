import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    BookMarked,
    Building2,
    CalendarDays,
    CheckCircle2,
    GraduationCap,
    MapPin,
    Plus,
    Trash2,
    User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import ReactSelect from 'react-select';
import PublicFooter from '@/components/public-footer';
import PublicNavbar from '@/components/public-navbar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { footerLabels, replaceVars, str } from '@/lib/i18n-helpers';
import { selectStyles } from '@/lib/select-theme';

type T = Record<string, any>;

type Subject = { id: number; name: string };
type Subdistrict = { id: number; name: string; type: string };
type University = { id: number; name: string };
type LocationOption = {
    id: number;
    name: string;
    type?: string;
    division_id?: number;
    district_id?: number;
};

type TutorProfile = {
    id: number;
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

type Tutor = {
    id: number;
    name: string;
    gender: string;
    tutor_profile: TutorProfile;
};

function isGraduated(academicYear: number | null) {
    return Number(academicYear) === 5;
}

function currentYearLabel(academicYear: number | null, t: T) {
    const year = Number(academicYear);

    if (!year || year < 1 || year > 4) {
        return str(t?.find_tutors?.modal_not_specified, 'Not specified');
    }

    return replaceVars(str(t?.find_tutors?.modal_year, 'Year :n'), { n: year });
}

function graduatedYearLabel(intakeYear: number | null, t: T) {
    if (!intakeYear) {
        return str(t?.find_tutors?.modal_not_specified, 'Not specified');
    }

    return replaceVars(
        str(t?.find_tutors?.modal_graduated, 'Graduated :year'),
        { year: intakeYear + 4 },
    );
}

function classLabel(level: string) {
    if (level === 'nursery') {
        return 'Nursery';
    }

    if (level === 'kg') {
        return 'KG';
    }

    return `Class ${level}`;
}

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

type StudentEntry = {
    class_level: string;
    academic_group: string;
    message: string;
};

function emptyStudent(): StudentEntry {
    return { class_level: '', academic_group: '', message: '' };
}

export default function TutorShow({
    tutor,
    divisions,
    districts,
    subdistricts,
}: {
    tutor: Tutor;
    divisions: LocationOption[];
    districts: LocationOption[];
    subdistricts: LocationOption[];
}) {
    const { auth, translations: t } = usePage().props as any;
    useFlashToast();

    useEffect(() => {
        const html = document.documentElement;
        const hadDark = html.classList.contains('dark');
        html.classList.remove('dark');

        return () => {
            if (hadDark) {
                html.classList.add('dark');
            }
        };
    }, []);

    const [requestModalOpen, setRequestModalOpen] = useState(false);
    const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [divisionId, setDivisionId] = useState(0);
    const [districtId, setDistrictId] = useState(0);
    const [subdistrictId, setSubdistrictId] = useState(0);
    const [students, setStudents] = useState<StudentEntry[]>([emptyStudent()]);

    const filteredDistricts = districts.filter(
        (d) => d.division_id === divisionId,
    );
    const filteredSubdistricts = subdistricts.filter(
        (s) => s.district_id === districtId,
    );
    const subdistrictOptions = filteredSubdistricts.map((s) => ({
        value: s.id,
        label: s.name,
    }));

    const updateStudent = (index: number, patch: Partial<StudentEntry>) => {
        setStudents((prev) =>
            prev.map((s, i) => (i === index ? { ...s, ...patch } : s)),
        );
    };

    const addStudent = () => setStudents((prev) => [...prev, emptyStudent()]);

    const removeStudent = (index: number) =>
        setStudents((prev) => prev.filter((_, i) => i !== index));

    const openRequestModal = () => {
        setDivisionId(0);
        setDistrictId(0);
        setSubdistrictId(0);
        setStudents([emptyStudent()]);
        setFormErrors({});
        setRequestModalOpen(true);
    };

    const closeRequestModal = () => {
        setRequestModalOpen(false);
        setFormErrors({});
    };

    const clearError = (key: string) =>
        setFormErrors((prev) => {
            const n = { ...prev };
            delete n[key];

            return n;
        });

    const validateForm = (): Record<string, string> => {
        const errors: Record<string, string> = {};

        if (districtId && !divisionId) {
            errors.division_id = 'Please select a division first.';
        }

        if (subdistrictId && !districtId) {
            errors.district_id = 'Please select a district first.';
        }

        if (!divisionId) {
            errors.division_id = 'Division is required.';
        }

        if (!districtId) {
            errors.district_id = 'District is required.';
        }

        if (!subdistrictId) {
            errors.subdistrict_id = 'Area is required.';
        }

        students.forEach((s, i) => {
            if (!s.class_level) {
                errors[`students.${i}.class_level`] =
                    'Class level is required.';
            }

            if (NEEDS_GROUP.includes(s.class_level) && !s.academic_group) {
                errors[`students.${i}.academic_group`] =
                    'Academic group is required for this class.';
            }

            if (s.message.length > 2000) {
                errors[`students.${i}.message`] =
                    'Message must not exceed 2000 characters.';
            }
        });

        return errors;
    };

    const submitTutorRequest = () => {
        if (isSubmittingRequest) {
            return;
        }

        const errors = validateForm();

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);

            return;
        }

        setIsSubmittingRequest(true);
        router.post(
            '/guardian/tutor-requests',
            {
                tutor_id: tutor.id,
                division_id: divisionId || undefined,
                district_id: districtId || undefined,
                subdistrict_id: subdistrictId || undefined,
                students: students.map((s) => ({
                    class_level: s.class_level || undefined,
                    academic_group: s.academic_group || undefined,
                    message: s.message || undefined,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSubmittingRequest(false);
                    closeRequestModal();
                },
                onError: (errs) => {
                    setFormErrors(errs);
                    setIsSubmittingRequest(false);
                },
                onFinish: () => setIsSubmittingRequest(false),
            },
        );
    };

    const profile = tutor.tutor_profile;
    const initials = tutor.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
    const experienceLabel = profile.experience_months
        ? replaceVars(
              str(
                  t?.find_tutors?.modal_experience_value,
                  ':years years :months months',
              ),
              {
                  years: Math.floor(profile.experience_months / 12),
                  months: profile.experience_months % 12,
              },
          )
        : str(t?.find_tutors?.new_tutor, 'New Tutor');

    return (
        <div className="flex min-h-screen flex-col bg-ink-50 font-sans text-ink-900 selection:bg-brand-200 selection:text-brand-900">
            <Head title={`${tutor.name} – Tuition Media`} />

            <PublicNavbar />

            <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
                <nav className="mb-5 flex items-center gap-2 text-sm text-ink-400">
                    <Link href="/" className="hover:text-brand-700">
                        {str(t?.show?.home, 'Home')}
                    </Link>
                    <span>/</span>
                    <span className="truncate text-ink-600">{tutor.name}</span>
                </nav>

                <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                    <div className="flex-1 space-y-6">
                        {/* Header card */}
                        <div className="relative overflow-hidden rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-bl-full bg-brand-50" />
                            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-ink-100 shadow-sm ring-4 ring-brand-50">
                                    {profile.profile_photo ? (
                                        <img
                                            src={`/storage/${profile.profile_photo}`}
                                            alt={tutor.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-2xl font-extrabold text-ink-400">
                                            {initials}
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <h1 className="text-2xl font-bold text-ink-900">
                                        {tutor.name}
                                    </h1>
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                        {profile.is_verified && (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-trust/10 px-2.5 py-1 text-xs font-semibold text-trust">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                {str(
                                                    t?.find_tutors
                                                        ?.modal_verified,
                                                    'Verified',
                                                )}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-700">
                                            <User className="h-3.5 w-3.5" />
                                            {tutor.gender === 'male'
                                                ? str(
                                                      t?.find_tutors
                                                          ?.gender_male,
                                                      'Male',
                                                  )
                                                : str(
                                                      t?.find_tutors
                                                          ?.gender_female,
                                                      'Female',
                                                  )}
                                        </span>
                                        {isGraduated(profile.academic_year) && (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-700">
                                                <GraduationCap className="h-3.5 w-3.5" />
                                                {experienceLabel}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* About */}
                        {profile.bio && (
                            <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                                <h2 className="mb-2 text-base font-semibold text-ink-900">
                                    {str(t?.find_tutors?.modal_about, 'About')}
                                </h2>
                                <p className="text-sm leading-7 text-ink-700">
                                    {profile.bio}
                                </p>
                            </div>
                        )}

                        {/* Education */}
                        <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                            <h2 className="mb-2 text-base font-semibold text-ink-900">
                                {str(
                                    t?.find_tutors?.modal_education,
                                    'Education',
                                )}
                            </h2>
                            <p className="text-base font-bold text-ink-900">
                                {profile.university?.name ||
                                    str(
                                        t?.find_tutors?.modal_not_specified,
                                        'Not specified',
                                    )}
                            </p>
                            {profile.department && (
                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-ink-600">
                                    <span className="inline-flex items-center gap-1.5">
                                        <BookMarked className="h-3.5 w-3.5 text-ink-500" />
                                        {profile.department}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <CalendarDays className="h-3.5 w-3.5 text-ink-500" />
                                        {isGraduated(profile.academic_year)
                                            ? graduatedYearLabel(
                                                  profile.intake_year,
                                                  t,
                                              )
                                            : currentYearLabel(
                                                  profile.academic_year,
                                                  t,
                                              )}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Employment */}
                        {profile.occupation === 'employed' && (
                            <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                                <h2 className="mb-2 text-base font-semibold text-ink-900">
                                    {str(
                                        t?.find_tutors?.modal_employment,
                                        'Employment',
                                    )}
                                </h2>
                                <div className="space-y-1.5 text-sm font-semibold text-ink-800">
                                    <p className="flex items-start gap-2 leading-snug">
                                        <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-500" />
                                        <span>
                                            {profile.job_title || 'Employee'}
                                        </span>
                                    </p>
                                    <p className="flex items-start gap-2 leading-snug">
                                        <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-500" />
                                        <span>
                                            {profile.job_organization ||
                                                str(
                                                    t?.find_tutors
                                                        ?.modal_not_specified,
                                                    'Not specified',
                                                )}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Preferred locations */}
                        {profile.preferred_locations.length > 0 && (
                            <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                                <h2 className="mb-3 text-base font-semibold text-ink-900">
                                    {str(
                                        t?.find_tutors?.modal_locations,
                                        'Preferred Locations',
                                    )}
                                </h2>
                                <div className="flex flex-wrap gap-1.5">
                                    {profile.preferred_locations.map((loc) => (
                                        <span
                                            key={loc.id}
                                            className="inline-flex items-center gap-1 rounded-full border border-facet-location-border bg-facet-location-surface px-2.5 py-1 text-xs font-semibold text-facet-location-ink"
                                        >
                                            <MapPin className="h-3 w-3" />
                                            {loc.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Teaching details */}
                        <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                            <h2 className="mb-4 text-base font-semibold text-ink-900">
                                {str(
                                    t?.tutors?.teaching_details_heading,
                                    'Teaching Details',
                                )}
                            </h2>
                            <div className="divide-y divide-ink-100">
                                <div className="pb-4">
                                    <h3 className="mb-2 text-xs font-extrabold tracking-[0.14em] text-ink-500 uppercase">
                                        {str(
                                            t?.find_tutors?.modal_subjects,
                                            'Subjects',
                                        )}
                                    </h3>
                                    <div className="flex flex-wrap gap-1.5">
                                        {profile.subjects.map((s) => (
                                            <span
                                                key={s.id}
                                                className="rounded-full border border-facet-subject-border bg-facet-subject-surface px-2.5 py-1 text-xs font-semibold text-facet-subject-ink"
                                            >
                                                {s.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="py-4">
                                    <h3 className="mb-2 text-xs font-extrabold tracking-[0.14em] text-ink-500 uppercase">
                                        {str(
                                            t?.find_tutors?.modal_levels,
                                            'Class Levels',
                                        )}
                                    </h3>
                                    <div className="flex flex-wrap gap-1.5">
                                        {profile.teachable_classes?.length ? (
                                            profile.teachable_classes.map(
                                                (level) => (
                                                    <span
                                                        key={level}
                                                        className="rounded-full border border-facet-class-border bg-facet-class-surface px-2.5 py-1 text-xs font-semibold text-facet-class-ink"
                                                    >
                                                        {classLabel(level)}
                                                    </span>
                                                ),
                                            )
                                        ) : (
                                            <p className="text-sm text-ink-500">
                                                {str(
                                                    t?.find_tutors
                                                        ?.modal_not_specified,
                                                    'Not specified',
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="py-4">
                                    <h3 className="mb-2 text-xs font-extrabold tracking-[0.14em] text-ink-500 uppercase">
                                        {str(
                                            t?.tutors?.groups_heading,
                                            'Groups',
                                        )}
                                    </h3>
                                    <div className="flex flex-wrap gap-1.5">
                                        {profile.teachable_groups?.length ? (
                                            profile.teachable_groups.map(
                                                (group) => (
                                                    <span
                                                        key={group}
                                                        className="rounded-full border border-facet-class-border bg-facet-class-surface px-2.5 py-1 text-xs font-semibold text-facet-class-ink capitalize"
                                                    >
                                                        {group}
                                                    </span>
                                                ),
                                            )
                                        ) : (
                                            <p className="text-sm text-ink-500">
                                                {str(
                                                    t?.find_tutors
                                                        ?.modal_not_specified,
                                                    'Not specified',
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-4">
                                    <h3 className="mb-2 text-xs font-extrabold tracking-[0.14em] text-ink-500 uppercase">
                                        {str(
                                            t?.tutors?.mediums_heading,
                                            'Teaching Mediums',
                                        )}
                                    </h3>
                                    <div className="flex flex-wrap gap-1.5">
                                        {profile.teachable_mediums?.length ? (
                                            profile.teachable_mediums.map(
                                                (medium) => (
                                                    <span
                                                        key={medium}
                                                        className="rounded-full border border-facet-university-border bg-facet-university-surface px-2.5 py-1 text-xs font-semibold text-facet-university-ink"
                                                    >
                                                        {str(
                                                            t?.show?.mediums?.[
                                                                medium
                                                            ],
                                                            medium,
                                                        )}
                                                    </span>
                                                ),
                                            )
                                        ) : (
                                            <p className="text-sm text-ink-500">
                                                {str(
                                                    t?.find_tutors
                                                        ?.modal_not_specified,
                                                    'Not specified',
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="w-full space-y-4 lg:sticky lg:top-20 lg:w-72">
                        <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                            {auth.user ? (
                                (auth.user as any).role === 'guardian' ? (
                                    <button
                                        onClick={openRequestModal}
                                        className="w-full rounded-lg bg-brand-700 py-3 text-center font-semibold text-white hover:bg-brand-800"
                                    >
                                        {str(
                                            t?.tutors?.request_tutor,
                                            'Request Tutor',
                                        )}
                                    </button>
                                ) : (
                                    <p className="text-sm text-ink-500">
                                        {str(
                                            t?.tutors?.guardians_only,
                                            'Only guardians can request tutors.',
                                        )}
                                    </p>
                                )
                            ) : (
                                <div className="space-y-2">
                                    <p className="mb-3 text-xs text-ink-500">
                                        {str(
                                            t?.tutors?.login_prompt,
                                            'Log in as a guardian to request this tutor.',
                                        )}
                                    </p>
                                    <a
                                        href={`/login?redirect=/tutors/${tutor.id}`}
                                        className="block w-full rounded-lg bg-brand-700 py-3 text-center font-semibold text-white hover:bg-brand-800"
                                    >
                                        {str(
                                            t?.tutors?.log_in_to_request,
                                            'Log in to Request',
                                        )}
                                    </a>
                                    <a
                                        href={`/register?redirect=/tutors/${tutor.id}`}
                                        className="block w-full rounded-lg border border-brand-700 py-3 text-center font-semibold text-brand-700 hover:bg-brand-50"
                                    >
                                        {str(
                                            t?.show?.create_account,
                                            'Create Account',
                                        )}
                                    </a>
                                </div>
                            )}
                        </div>

                        {/* At a glance */}
                        <div className="space-y-3 rounded-xl border border-ink-200 bg-white p-5 shadow-sm">
                            <h3 className="text-sm font-semibold text-ink-700">
                                {str(t?.show?.quick_summary, 'Quick Summary')}
                            </h3>
                            <div className="space-y-2 text-sm text-ink-600">
                                <div className="flex justify-between">
                                    <span>
                                        {str(
                                            t?.show?.summary_subjects,
                                            'Subjects',
                                        )}
                                    </span>
                                    <span className="font-medium text-ink-900">
                                        {profile.subjects.length}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>
                                        {str(
                                            t?.tutors?.summary_locations,
                                            'Locations',
                                        )}
                                    </span>
                                    <span className="font-medium text-ink-900">
                                        {profile.preferred_locations.length}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>
                                        {str(
                                            t?.find_tutors?.modal_experience,
                                            'Experience',
                                        )}
                                    </span>
                                    <span className="font-medium text-ink-900">
                                        {experienceLabel}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <Link
                            href="/find-tutors"
                            className="block text-center text-sm text-brand-700 hover:underline"
                        >
                            {str(
                                t?.tutors?.view_all_tutors,
                                '← View all tutors',
                            )}
                        </Link>
                    </div>
                </div>
            </div>

            <PublicFooter labels={footerLabels(t)} />

            {/* Request Tutor Modal */}
            <Dialog
                open={requestModalOpen}
                onOpenChange={(open) => !open && closeRequestModal()}
            >
                <DialogContent className="w-[94vw] max-w-2xl rounded-2xl bg-white p-0 shadow-2xl sm:max-w-2xl sm:rounded-[1.25rem]">
                    <DialogHeader className="border-b border-ink-200 px-6 py-4">
                        <DialogTitle className="text-lg font-bold text-ink-900">
                            {str(t?.tutors?.request_tutor, 'Request Tutor')}
                        </DialogTitle>
                        <DialogDescription className="text-sm text-ink-500">
                            {replaceVars(
                                str(t?.tutors?.requesting, 'Requesting :name'),
                                { name: tutor.name },
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="max-h-[70vh] space-y-6 overflow-y-auto px-6 py-5">
                        {/* Location */}
                        <div>
                            <p className="mb-3 text-xs font-extrabold tracking-[0.14em] text-ink-500 uppercase">
                                {str(t?.tutors?.location_heading, 'Location')}
                            </p>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-ink-700">
                                        {str(t?.tutors?.division, 'Division')}
                                    </label>
                                    <select
                                        value={divisionId}
                                        onChange={(e) => {
                                            setDivisionId(
                                                Number(e.target.value),
                                            );
                                            setDistrictId(0);
                                            setSubdistrictId(0);
                                            clearError('division_id');
                                            clearError('district_id');
                                        }}
                                        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-brand-600 ${formErrors.division_id ? 'border-danger' : 'border-ink-300'}`}
                                    >
                                        <option value={0}>
                                            {str(
                                                t?.tutors?.any_division,
                                                'Any division',
                                            )}
                                        </option>
                                        {divisions.map((d) => (
                                            <option key={d.id} value={d.id}>
                                                {d.name}
                                            </option>
                                        ))}
                                    </select>
                                    {formErrors.division_id && (
                                        <p className="text-xs text-danger">
                                            {formErrors.division_id}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-ink-700">
                                        {str(t?.tutors?.district, 'District')}
                                    </label>
                                    <select
                                        value={districtId}
                                        onChange={(e) => {
                                            setDistrictId(
                                                Number(e.target.value),
                                            );
                                            setSubdistrictId(0);
                                            clearError('district_id');
                                        }}
                                        disabled={!divisionId}
                                        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-brand-600 disabled:opacity-60 ${formErrors.district_id ? 'border-danger' : 'border-ink-300'}`}
                                    >
                                        <option value={0}>
                                            {divisionId
                                                ? str(
                                                      t?.tutors?.any_district,
                                                      'Any district',
                                                  )
                                                : str(
                                                      t?.tutors
                                                          ?.select_division_first,
                                                      'Select division first',
                                                  )}
                                        </option>
                                        {filteredDistricts.map((d) => (
                                            <option key={d.id} value={d.id}>
                                                {d.name}
                                            </option>
                                        ))}
                                    </select>
                                    {formErrors.district_id && (
                                        <p className="text-xs text-danger">
                                            {formErrors.district_id}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-ink-700">
                                        {str(t?.tutors?.area, 'Area')}
                                    </label>
                                    <ReactSelect
                                        instanceId="tutor-req-subdistrict"
                                        isSearchable
                                        styles={selectStyles<{
                                            value: number;
                                            label: string;
                                        }>({
                                            invalid:
                                                !!formErrors.subdistrict_id,
                                        })}
                                        options={subdistrictOptions}
                                        value={
                                            subdistrictOptions.find(
                                                (o) =>
                                                    o.value === subdistrictId,
                                            ) ?? null
                                        }
                                        onChange={(opt) => {
                                            setSubdistrictId(opt?.value ?? 0);
                                            clearError('subdistrict_id');
                                        }}
                                        placeholder={
                                            !districtId
                                                ? str(
                                                      t?.tutors
                                                          ?.select_district_first,
                                                      'Select district first',
                                                  )
                                                : str(
                                                      t?.tutors?.search_area,
                                                      'Search area...',
                                                  )
                                        }
                                        isDisabled={!districtId}
                                        isClearable
                                    />
                                    {formErrors.subdistrict_id && (
                                        <p className="text-xs text-danger">
                                            {formErrors.subdistrict_id}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Students */}
                        <div>
                            <div className="mb-3 flex items-center justify-between">
                                <p className="text-xs font-extrabold tracking-[0.14em] text-ink-500 uppercase">
                                    {students.length > 1
                                        ? str(
                                              t?.tutors?.student_plural,
                                              'Students',
                                          )
                                        : str(
                                              t?.tutors?.student_singular,
                                              'Student',
                                          )}
                                </p>
                                <button
                                    type="button"
                                    onClick={addStudent}
                                    className="flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    {str(t?.tutors?.add_student, 'Add Student')}
                                </button>
                            </div>

                            <div className="space-y-4">
                                {students.map((student, index) => (
                                    <div
                                        key={index}
                                        className="space-y-3 rounded-xl border border-ink-200 bg-ink-50 p-4"
                                    >
                                        {students.length > 1 && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-semibold text-ink-500">
                                                    {replaceVars(
                                                        str(
                                                            t?.tutors
                                                                ?.student_number,
                                                            'Student :n',
                                                        ),
                                                        { n: index + 1 },
                                                    )}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeStudent(index)
                                                    }
                                                    className="text-ink-400 transition hover:text-danger"
                                                    aria-label={str(
                                                        t?.tutors
                                                            ?.remove_student,
                                                        'Remove student',
                                                    )}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        )}
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-ink-700">
                                                    {str(
                                                        t?.tutors
                                                            ?.class_level_label,
                                                        'Class Level',
                                                    )}{' '}
                                                    <span className="text-danger">
                                                        *
                                                    </span>
                                                </label>
                                                <select
                                                    value={student.class_level}
                                                    onChange={(e) => {
                                                        updateStudent(index, {
                                                            class_level:
                                                                e.target.value,
                                                            academic_group: '',
                                                        });
                                                        clearError(
                                                            `students.${index}.class_level`,
                                                        );
                                                        clearError(
                                                            `students.${index}.academic_group`,
                                                        );
                                                    }}
                                                    className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-brand-600 ${formErrors[`students.${index}.class_level`] ? 'border-danger' : 'border-ink-300'}`}
                                                >
                                                    <option value="">
                                                        {str(
                                                            t?.tutors
                                                                ?.select_class,
                                                            'Select class',
                                                        )}
                                                    </option>
                                                    {CLASS_OPTIONS.map(
                                                        (opt) => (
                                                            <option
                                                                key={opt.value}
                                                                value={
                                                                    opt.value
                                                                }
                                                            >
                                                                {opt.label}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                                {formErrors[
                                                    `students.${index}.class_level`
                                                ] && (
                                                    <p className="text-xs text-danger">
                                                        {
                                                            formErrors[
                                                                `students.${index}.class_level`
                                                            ]
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                            {NEEDS_GROUP.includes(
                                                student.class_level,
                                            ) && (
                                                <div className="space-y-1">
                                                    <label className="text-sm font-medium text-ink-700">
                                                        {str(
                                                            t?.tutors
                                                                ?.academic_group_label,
                                                            'Academic Group',
                                                        )}{' '}
                                                        <span className="text-danger">
                                                            *
                                                        </span>
                                                    </label>
                                                    <select
                                                        value={
                                                            student.academic_group
                                                        }
                                                        onChange={(e) => {
                                                            updateStudent(
                                                                index,
                                                                {
                                                                    academic_group:
                                                                        e.target
                                                                            .value,
                                                                },
                                                            );
                                                            clearError(
                                                                `students.${index}.academic_group`,
                                                            );
                                                        }}
                                                        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-brand-600 ${formErrors[`students.${index}.academic_group`] ? 'border-danger' : 'border-ink-300'}`}
                                                    >
                                                        <option value="">
                                                            {str(
                                                                t?.tutors
                                                                    ?.select_group,
                                                                'Select group',
                                                            )}
                                                        </option>
                                                        <option value="science">
                                                            Science
                                                        </option>
                                                        <option value="commerce">
                                                            Commerce
                                                        </option>
                                                        <option value="arts">
                                                            Arts
                                                        </option>
                                                    </select>
                                                    {formErrors[
                                                        `students.${index}.academic_group`
                                                    ] && (
                                                        <p className="text-xs text-danger">
                                                            {
                                                                formErrors[
                                                                    `students.${index}.academic_group`
                                                                ]
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-ink-700">
                                                {str(
                                                    t?.tutors?.message_label,
                                                    'Message',
                                                )}
                                            </label>
                                            <textarea
                                                value={student.message}
                                                onChange={(e) => {
                                                    updateStudent(index, {
                                                        message: e.target.value,
                                                    });
                                                    clearError(
                                                        `students.${index}.message`,
                                                    );
                                                }}
                                                rows={3}
                                                className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-brand-600 ${formErrors[`students.${index}.message`] ? 'border-danger' : 'border-ink-300'}`}
                                                placeholder={str(
                                                    t?.tutors
                                                        ?.message_placeholder,
                                                    'Any specific requirements for this student...',
                                                )}
                                            />
                                            {formErrors[
                                                `students.${index}.message`
                                            ] && (
                                                <p className="text-xs text-danger">
                                                    {
                                                        formErrors[
                                                            `students.${index}.message`
                                                        ]
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="border-t border-ink-200 px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={closeRequestModal}
                        >
                            {str(t?.tutors?.cancel, 'Cancel')}
                        </Button>
                        <Button
                            type="button"
                            onClick={submitTutorRequest}
                            disabled={isSubmittingRequest}
                            className="bg-brand-700 text-white hover:bg-brand-800"
                        >
                            {isSubmittingRequest
                                ? str(t?.tutors?.submitting, 'Submitting...')
                                : str(
                                      t?.tutors?.submit_request,
                                      'Submit Request',
                                  )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
