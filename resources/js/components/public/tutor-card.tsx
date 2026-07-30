import { Link } from '@inertiajs/react';
import { CheckCircle2, GraduationCap, MapPin, Sparkles } from 'lucide-react';
import { replaceVars, str } from '@/lib/i18n-helpers';

type T = Record<string, any>;

type Subject = { id: number; name: string };
type Subdistrict = { id: number; name: string; type: string };
type University = { id: number; name: string };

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

function matchReasonLabels(reasons: MatchReasons, t: T): string[] {
    const labels: string[] = [];

    if (reasons.in_area) {
        labels.push(str(t?.find_tutors?.reason_in_area, 'In your area'));
    }

    if (reasons.subjects === 1) {
        labels.push(str(t?.find_tutors?.reason_subject, 'Matches 1 subject'));
    } else if (reasons.subjects > 1) {
        labels.push(
            replaceVars(
                str(t?.find_tutors?.reason_subjects, 'Matches :count subjects'),
                { count: reasons.subjects },
            ),
        );
    }

    if (reasons.class_match) {
        labels.push(str(t?.find_tutors?.reason_class, 'Teaches your class'));
    }

    return labels;
}

export function TutorCard({ tutor, t }: { tutor: Tutor; t: T }) {
    const profile = tutor.tutor_profile;
    const subjects = profile.subjects.map((s) => s.name);
    const locations = profile.preferred_locations.map((l) => l.name);
    const initials = tutor.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
    const reasonLabels = tutor.match_reasons
        ? matchReasonLabels(tutor.match_reasons, t)
        : [];

    return (
        <Link
            href={`/tutors/${tutor.id}`}
            className="group flex flex-col gap-3 rounded-2xl border border-ink-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
        >
            <div className="flex gap-3">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-ink-200 bg-ink-100 shadow-sm">
                    {profile.profile_photo ? (
                        <img
                            src={`/storage/${profile.profile_photo}`}
                            alt={tutor.name}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <span className="text-lg font-bold text-ink-400">
                            {initials}
                        </span>
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h3 className="truncate text-base font-bold text-ink-900 transition-colors group-hover:text-brand-800">
                            {tutor.name}
                        </h3>
                        {profile.is_verified && (
                            <CheckCircle2
                                className="h-4 w-4 shrink-0 text-trust"
                                aria-label="Verified Identity"
                            />
                        )}
                    </div>
                    {profile.university ? (
                        <p className="mt-0.5 text-sm font-medium text-ink-600">
                            {profile.university.name}
                        </p>
                    ) : (
                        <p className="mt-0.5 text-sm text-ink-500 capitalize">
                            {replaceVars(
                                str(
                                    t?.find_tutors?.gender_tutor,
                                    ':gender Tutor',
                                ),
                                { gender: tutor.gender },
                            )}
                        </p>
                    )}
                    {profile.department && (
                        <p className="mt-0.5 truncate text-xs text-ink-500">
                            {profile.department}
                        </p>
                    )}
                </div>
            </div>

            {reasonLabels.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {reasonLabels.map((label) => (
                        <span
                            key={label}
                            className="inline-flex items-center gap-1 rounded-full bg-brand-600/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700"
                        >
                            <Sparkles className="h-3 w-3" />
                            {label}
                        </span>
                    ))}
                </div>
            )}

            <div className="mt-1 flex flex-wrap gap-1.5">
                {subjects.slice(0, 3).map((s) => (
                    <span
                        key={s}
                        className="rounded-md border border-facet-subject-border bg-facet-subject-surface px-2 py-0.5 text-xs font-medium text-facet-subject-ink"
                    >
                        {s}
                    </span>
                ))}
                {subjects.length > 3 && (
                    <span className="rounded-md border border-ink-200 bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">
                        {replaceVars(
                            str(t?.find_tutors?.more_subjects, '+:count more'),
                            { count: subjects.length - 3 },
                        )}
                    </span>
                )}
            </div>

            <div className="mt-auto flex flex-col gap-1.5 border-t border-ink-100 pt-3 text-sm text-ink-500">
                <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                    <span className="line-clamp-1 leading-tight">
                        {locations.length > 0
                            ? locations.join(', ')
                            : str(t?.find_tutors?.any_location, 'Any location')}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 shrink-0 text-ink-400" />
                    <span className="truncate">
                        {profile.experience_months
                            ? replaceVars(
                                  str(
                                      t?.find_tutors?.experience,
                                      ':yrs yrs :mos mos exp.',
                                  ),
                                  {
                                      yrs: Math.floor(
                                          profile.experience_months / 12,
                                      ),
                                      mos: profile.experience_months % 12,
                                  },
                              )
                            : str(t?.find_tutors?.new_tutor, 'New Tutor')}
                    </span>
                </div>
            </div>

            <span className="mt-1.5 block w-full rounded-lg border border-brand-200 bg-white px-4 py-2 text-center text-sm font-semibold text-brand-800 transition group-hover:border-brand-400 group-hover:text-brand-900">
                {str(t?.find_tutors?.view_profile, 'View Profile')}
            </span>
        </Link>
    );
}
