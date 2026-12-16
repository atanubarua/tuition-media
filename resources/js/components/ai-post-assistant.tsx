import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import TuitionPostAiController from '@/actions/App/Http/Controllers/Guardian/TuitionPostAiController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { getXsrfToken } from '@/lib/xsrf';

const MAX_LENGTH = 1000;

export type AiStudentSuggestion = {
    student_name: string;
    academic_level: '' | 'primary' | 'high_school' | 'college' | 'honors';
    class_level: string;
    academic_group: '' | 'science' | 'commerce' | 'arts';
    honors_subject: string;
    medium: 'bangla' | 'english' | 'madrasha' | 'other';
    subject_ids: number[];
};

export type AiPostSuggestion = {
    title: string | null;
    division_id: number | null;
    district_id: number | null;
    subdistrict_id: number | null;
    address_line: string | null;
    salary_type: 'fixed' | 'range';
    salary_min: number | null;
    salary_max: number | null;
    days_per_week: number | null;
    preferred_time_slots: string[];
    duration_months: number | null;
    tutor_gender_preference: 'male' | 'female' | 'any';
    required_experience_months: number | null;
    special_requirements: string | null;
    students: AiStudentSuggestion[];
};

type AiParseResponse = {
    post: AiPostSuggestion;
    missing_fields: string[];
    assumptions: string[];
};

const MISSING_LABELS: Record<string, string> = {
    location: 'Location (division, district and area)',
    area: 'Area (upazila/thana)',
    salary: 'Salary',
    days_per_week: 'Days per week',
    class_level: 'Class of each student',
    academic_group: 'Group (science, commerce or arts)',
    honors_subject: 'Honors subject',
    subjects: 'Subjects',
};

const EXAMPLE =
    'Class 8 er jonno math ar science tutor lagbe, Double Mooring, week e 3 din, 4000-5000 tk, female preferred';

/** Where the chat assistant leaves a post description for this form to pick up. */
export const AI_POST_DRAFT_KEY = 'ai-post-draft';

function takeDraftFromAssistant(): string {
    if (typeof window === 'undefined') {
        return '';
    }

    const draft = window.sessionStorage.getItem(AI_POST_DRAFT_KEY);
    window.sessionStorage.removeItem(AI_POST_DRAFT_KEY);

    return draft ?? '';
}

export default function AiPostAssistant({
    onFill,
}: {
    onFill: (post: AiPostSuggestion) => void;
}) {
    const [text, setText] = useState(takeDraftFromAssistant);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<Omit<AiParseResponse, 'post'> | null>(
        null,
    );

    const fill = async () => {
        setError(null);
        setResult(null);

        if (text.trim().length < 10) {
            setError(
                'Add a little more detail, for example class, subjects and area.',
            );

            return;
        }

        setLoading(true);

        try {
            const action = TuitionPostAiController();
            const response = await fetch(action.url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({ text }),
            });

            const body = await response.json().catch(() => null);

            if (response.status === 429) {
                setError(
                    'You have used the AI assistant a lot just now. Please wait a minute, or fill in the form yourself.',
                );

                return;
            }

            if (!response.ok) {
                setError(
                    body?.errors?.text?.[0] ??
                        body?.message ??
                        'The AI assistant is not available right now. Please fill in the form yourself.',
                );

                return;
            }

            const parsed = body as AiParseResponse;
            onFill(parsed.post);
            setResult({
                missing_fields: parsed.missing_fields,
                assumptions: parsed.assumptions,
            });
        } catch {
            setError(
                'Could not reach the server. Check your connection and try again.',
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <section
            aria-labelledby="ai-assistant-heading"
            className="space-y-3 rounded-lg border border-dashed bg-muted/30 p-4"
        >
            <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden />
                <h2 id="ai-assistant-heading" className="text-sm font-medium">
                    Fill with AI
                </h2>
            </div>
            <div>
                <Label htmlFor="ai-request">
                    Describe the tuition you need, in English or Bangla
                </Label>
                <textarea
                    id="ai-request"
                    className="mt-1 min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm"
                    placeholder={EXAMPLE}
                    maxLength={MAX_LENGTH}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={loading}
                />
                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                    <span>
                        The form below is filled in for you to check. Nothing is
                        posted until you submit it.
                    </span>
                    <span>
                        {text.length}/{MAX_LENGTH}
                    </span>
                </div>
                <InputError message={error ?? undefined} />
            </div>
            <Button
                type="button"
                variant="secondary"
                onClick={fill}
                disabled={loading}
            >
                {loading ? <Spinner /> : <Sparkles aria-hidden />}
                {loading ? 'Reading your request…' : 'Fill the form'}
            </Button>

            {result && (
                <div className="space-y-2 text-sm" role="status">
                    <p className="text-green-700 dark:text-green-400">
                        The form is filled in. Please check every field before
                        you submit.
                    </p>
                    {result.missing_fields.length > 0 && (
                        <div>
                            <p className="font-medium">Still to fill in:</p>
                            <ul className="list-inside list-disc text-muted-foreground">
                                {result.missing_fields.map((field) => (
                                    <li key={field}>
                                        {MISSING_LABELS[field] ?? field}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {result.assumptions.length > 0 && (
                        <div>
                            <p className="font-medium">Guesses to check:</p>
                            <ul className="list-inside list-disc text-muted-foreground">
                                {result.assumptions.map((line) => (
                                    <li key={line}>{line}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
