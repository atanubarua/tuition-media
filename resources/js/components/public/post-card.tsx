import { Link } from '@inertiajs/react';
import {
    Calendar,
    Clock,
    GraduationCap,
    Heart,
    MapPin,
    Sparkles,
    User,
} from 'lucide-react';
import { replaceVars, str } from '@/lib/i18n-helpers';

type T = Record<string, any>;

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

function salaryLabel(post: Post, t: T, locale?: 'en' | 'bn') {
    const negotiable = str(t?.card?.salary_negotiable, 'Negotiable');

    if (post.salary_type === 'negotiable') {
        return negotiable;
    }

    const fmt = (n: number) =>
        `৳${n.toLocaleString(locale === 'bn' ? 'bn-BD' : 'en-US')}`;

    if (post.salary_type === 'range' && post.salary_min && post.salary_max) {
        return `${fmt(post.salary_min)} - ${fmt(post.salary_max)}`;
    }

    return post.salary_min ? fmt(post.salary_min) : negotiable;
}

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

function timeAgo(dateStr: string, t: T): string {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);

    if (diff < 3600) {
        const mins = Math.max(1, Math.floor(diff / 60));

        if (diff < 60) {
            return str(t?.tuition_jobs?.posted_just_now, 'Posted just now');
        }

        return replaceVars(
            str(t?.tuition_jobs?.posted_minutes, 'Posted :count min ago'),
            { count: mins },
        );
    }

    if (diff < 86400) {
        return replaceVars(
            str(t?.tuition_jobs?.posted_hours, 'Posted :count hr ago'),
            { count: Math.floor(diff / 3600) },
        );
    }

    return replaceVars(
        str(t?.tuition_jobs?.posted_days, 'Posted :count days ago'),
        { count: Math.floor(diff / 86400) },
    );
}

function matchReasonLabels(reasons: MatchReasons, t: T): string[] {
    const labels: string[] = [];

    if (reasons.in_area) {
        labels.push(str(t?.tuition_jobs?.reason_in_area, 'In your area'));
    }

    if (reasons.subjects === 1) {
        labels.push(str(t?.tuition_jobs?.reason_subject, 'Matches 1 subject'));
    } else if (reasons.subjects > 1) {
        labels.push(
            replaceVars(
                str(
                    t?.tuition_jobs?.reason_subjects,
                    'Matches :count subjects',
                ),
                { count: reasons.subjects },
            ),
        );
    }

    if (reasons.class_match) {
        labels.push(str(t?.tuition_jobs?.reason_class, 'Teaches this class'));
    }

    return labels;
}

type PostCardProps = {
    post: Post;
    t: T;
    locale?: 'en' | 'bn';
    showReasons?: boolean;
    showClassLevels?: boolean;
    showPostedTime?: boolean;
    saveable?: boolean;
    saved?: boolean;
    onToggleSave?: (post: Post) => void;
};

/**
 * Shared job-post card. The base markup (header, subject chips, footer row)
 * reproduces welcome.tsx's original TuitionCard exactly, since that's the
 * only page currently adopting this component — every additive feature below
 * (match-reason chips, class-level chips, posted-time, save button) is
 * gated behind an explicit opt-in prop that welcome.tsx never passes, so its
 * rendered output is unchanged.
 *
 * tuition-jobs/index.tsx keeps its own, slightly different TuitionCard for
 * now (different translation-key namespace for some strings, and an
 * always-visible class-levels row) — migrating it onto this component is
 * Phase 3's job, once its filter-state rework is happening anyway.
 */
export function PostCard({
    post,
    t,
    locale,
    showReasons = false,
    showClassLevels = false,
    showPostedTime = false,
    saveable = false,
    saved = false,
    onToggleSave,
}: PostCardProps) {
    const reasonLabels =
        showReasons && post.match_reasons
            ? matchReasonLabels(post.match_reasons, t)
            : [];
    const allSubjects = [
        ...new Set(
            post.students.flatMap((s) => s.subjects.map((sub) => sub.name)),
        ),
    ];
    const levels = [
        ...new Set(post.students.map((s) => levelLabel(s.academic_level, t))),
    ];
    const classLevels = showClassLevels
        ? [
              ...new Set(
                  post.students
                      .map((s) => classLabel(s.class_level, t))
                      .filter(Boolean),
              ),
          ]
        : [];

    return (
        <Link
            href={`/tuition-posts/${post.id}`}
            className="group flex flex-col gap-4 rounded-2xl border border-ink-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-md"
        >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <h3 className="line-clamp-2 w-full min-w-0 leading-snug font-bold text-ink-900 transition-colors group-hover:text-brand-800">
                    {post.title ||
                        replaceVars(
                            str(
                                t?.card?.default_title,
                                'Tuition in :subdistrict',
                            ),
                            { subdistrict: post.subdistrict_name },
                        )}
                </h3>
                {saveable ? (
                    <div className="flex shrink-0 items-center gap-2">
                        <span className="max-w-full shrink-0 rounded-full bg-money-surface px-3 py-1 text-xs font-bold break-words text-money-ink">
                            {salaryLabel(post, t, locale)}
                        </span>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                onToggleSave?.(post);
                            }}
                            aria-pressed={saved}
                            aria-label={
                                saved
                                    ? str(
                                          t?.tuition_jobs?.unsave,
                                          'Remove from saved',
                                      )
                                    : str(t?.tuition_jobs?.save, 'Save job')
                            }
                            className="rounded-full p-1.5 text-ink-400 transition hover:bg-saved-surface hover:text-saved"
                        >
                            <Heart
                                className={`h-5 w-5 ${saved ? 'fill-saved text-saved' : ''}`}
                            />
                        </button>
                    </div>
                ) : (
                    <span className="max-w-full shrink-0 rounded-full bg-money-surface px-3 py-1 text-xs font-bold break-words text-money-ink">
                        {salaryLabel(post, t, locale)}
                    </span>
                )}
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
                    <span className="rounded-md border border-ink-200/50 bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-600">
                        {replaceVars(str(t?.card?.more_count, '+:count more'), {
                            count: allSubjects.length - 3,
                        })}
                    </span>
                )}
            </div>

            {classLevels.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {classLevels.slice(0, 3).map((label) => (
                        <span
                            key={label}
                            className="rounded-md border border-facet-class-border bg-facet-class-surface px-2.5 py-1 text-xs font-medium text-facet-class-ink"
                        >
                            {label}
                        </span>
                    ))}
                    {classLevels.length > 3 && (
                        <span className="rounded-md border border-ink-200/50 bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-600">
                            {replaceVars(
                                str(t?.card?.more_count, '+:count more'),
                                {
                                    count: classLevels.length - 3,
                                },
                            )}
                        </span>
                    )}
                </div>
            )}

            <div className="mt-auto flex flex-wrap gap-x-5 gap-y-3 border-t border-ink-100 pt-4 text-sm text-ink-500">
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                    <MapPin className="h-4 w-4 text-ink-400" />
                    <span className="min-w-0 break-words sm:truncate">
                        {post.subdistrict_name}, {post.district_name}
                    </span>
                </div>
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                    <GraduationCap className="h-4 w-4 text-ink-400" />
                    <span className="min-w-0 break-words sm:truncate">
                        {levels.join(', ')}
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-ink-400" />
                    <span>
                        {replaceVars(
                            str(t?.card?.days_per_week, ':count d/wk'),
                            { count: post.days_per_week },
                        )}
                    </span>
                </div>
                {post.tutor_gender_preference !== 'any' && (
                    <div className="flex w-full items-center gap-1.5 sm:w-auto">
                        <User className="h-4 w-4 text-ink-400" />
                        <span className="min-w-0 break-words capitalize">
                            {replaceVars(
                                str(t?.card?.tutor_suffix, ':gender Tutor'),
                                { gender: post.tutor_gender_preference },
                            )}
                        </span>
                    </div>
                )}
                {showPostedTime && post.published_at && (
                    <div className="flex items-center gap-1.5 text-ink-400">
                        <Clock className="h-4 w-4" />
                        <span>{timeAgo(post.published_at, t)}</span>
                    </div>
                )}
            </div>
        </Link>
    );
}
