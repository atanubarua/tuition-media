import { Head, Link, router } from '@inertiajs/react';
import {
    BadgeCheck,
    FilePlus2,
    MessageSquarePlus,
    SendHorizontal,
    Sparkles,
    Trash2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Fragment, useEffect, useRef, useState } from 'react';
import AssistantController from '@/actions/App/Http/Controllers/Guardian/AssistantController';
import TuitionPostController from '@/actions/App/Http/Controllers/Guardian/TuitionPostController';
import { AI_POST_DRAFT_KEY } from '@/components/ai-post-assistant';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { getXsrfToken } from '@/lib/xsrf';
import { dashboard } from '@/routes';

type TutorCard = {
    tutor_id: number;
    name: string;
    gender: string | null;
    verified: boolean;
    university: string | null;
    subjects: string[];
    classes: string[];
    experience: string | null;
    areas: string[];
    bio: string;
    match: number | null;
    profile_url: string;
};

type ChatMessage = {
    id: number | string;
    role: 'user' | 'assistant';
    content: string;
    tutors: TutorCard[];
    draft: string | null;
};

type Props = {
    available: boolean;
    maxLength: number;
    conversations: { id: number; title: string; updated_at: string | null }[];
    conversation: {
        id: number;
        title: string | null;
        budget_used: number;
        messages: ChatMessage[];
    } | null;
};

const EXAMPLES = [
    'I need a patient female tutor for my class 8 daughter in Panchlaish, Chattogram. She is weak in math.',
    'Class 10 science er jonno physics ar chemistry tutor lagbe, Double Mooring. Board exam focus.',
    'How much commission does the platform take?',
    'Help me post a tuition job for my son in class 5.',
];

const TOOL_LABELS: Record<string, string> = {
    lookup_area: 'Looking up the area…',
    lookup_subjects: 'Matching subjects…',
    search_tutors: 'Searching tutors…',
    get_tutor_profile: 'Reading the tutor’s profile…',
    answer_policy: 'Checking the Terms and Privacy Policy…',
    draft_tuition_post: 'Preparing your tuition post…',
};

/** Renders the little markdown the model uses (bold, bullet lists) without injecting HTML. */
function FormattedText({ text }: { text: string }) {
    const inline = (line: string) =>
        line
            .split(/(\*\*[^*]+\*\*)/g)
            .map((part, i) =>
                part.startsWith('**') && part.endsWith('**') ? (
                    <strong key={i}>{part.slice(2, -2)}</strong>
                ) : (
                    <Fragment key={i}>{part}</Fragment>
                ),
            );

    const blocks: ReactNode[] = [];
    let list: string[] = [];

    const flushList = () => {
        if (list.length > 0) {
            blocks.push(
                <ul
                    key={`l${blocks.length}`}
                    className="list-disc space-y-1 pl-5"
                >
                    {list.map((item, i) => (
                        <li key={i}>{inline(item)}</li>
                    ))}
                </ul>,
            );
            list = [];
        }
    };

    for (const line of text.split('\n')) {
        const bullet = line.match(/^\s*(?:[*-]|\d+\.)\s+(.*)$/);

        if (bullet) {
            list.push(bullet[1]);
            continue;
        }

        flushList();

        if (line.trim() !== '') {
            blocks.push(<p key={`p${blocks.length}`}>{inline(line)}</p>);
        }
    }

    flushList();

    return <div className="space-y-2">{blocks}</div>;
}

function TutorCards({ tutors }: { tutors: TutorCard[] }) {
    if (tutors.length === 0) {
        return null;
    }

    return (
        <div className="grid gap-3 sm:grid-cols-2">
            {tutors.map((tutor) => (
                <a
                    key={tutor.tutor_id}
                    href={tutor.profile_url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-lg border bg-card p-3 text-sm transition hover:border-primary"
                >
                    <div className="flex items-start justify-between gap-2">
                        <div className="font-medium">
                            {tutor.name}
                            {tutor.verified && (
                                <BadgeCheck
                                    className="ml-1 inline size-4 text-emerald-600"
                                    aria-label="Verified"
                                />
                            )}
                        </div>
                        {tutor.match !== null && (
                            <span
                                className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary"
                                title="How closely the profile matches what you asked for"
                            >
                                {Math.round(tutor.match * 100)}% match
                            </span>
                        )}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        {[
                            tutor.university,
                            tutor.experience &&
                                `${tutor.experience} experience`,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </div>
                    <div className="mt-2 text-xs">
                        {tutor.subjects.slice(0, 5).join(', ')}
                    </div>
                    {tutor.bio && (
                        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                            {tutor.bio}
                        </p>
                    )}
                </a>
            ))}
        </div>
    );
}

function DraftCard({ draft }: { draft: string }) {
    const openForm = () => {
        window.sessionStorage.setItem(AI_POST_DRAFT_KEY, draft);
        router.visit(TuitionPostController.create().url);
    };

    return (
        <div className="space-y-2 rounded-lg border border-dashed bg-muted/30 p-3 text-sm">
            <p className="text-xs text-muted-foreground">
                Your tuition post, ready to review:
            </p>
            <p>{draft}</p>
            <Button type="button" size="sm" onClick={openForm}>
                <FilePlus2 aria-hidden />
                Open the post form
            </Button>
            <p className="text-xs text-muted-foreground">
                Nothing is posted until you check the form and submit it.
            </p>
        </div>
    );
}

export default function GuardianAssistant({
    available,
    maxLength,
    conversations,
    conversation,
}: Props) {
    const [conversationId, setConversationId] = useState<number | null>(
        conversation?.id ?? null,
    );
    const [messages, setMessages] = useState<ChatMessage[]>(
        conversation?.messages ?? [],
    );
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [budgetExceeded, setBudgetExceeded] = useState(
        (conversation?.budget_used ?? 0) >= 100,
    );
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages, status]);

    const updateLastAssistant = (update: (m: ChatMessage) => ChatMessage) =>
        setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];

            if (last?.role === 'assistant') {
                next[next.length - 1] = update(last);
            }

            return next;
        });

    const send = async (text: string) => {
        const message = text.trim();

        if (message.length < 2 || sending) {
            return;
        }

        setError(null);
        setSending(true);
        setStatus('Thinking…');
        setInput('');
        setMessages((prev) => [
            ...prev,
            {
                id: `u${Date.now()}`,
                role: 'user',
                content: message,
                tutors: [],
                draft: null,
            },
            {
                id: `a${Date.now()}`,
                role: 'assistant',
                content: '',
                tutors: [],
                draft: null,
            },
        ]);

        const removePending = () => setMessages((prev) => prev.slice(0, -2));

        try {
            const response = await fetch(AssistantController.send().url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'text/event-stream',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    message,
                    conversation_id: conversationId,
                }),
            });

            if (!response.ok || !response.body) {
                const body = await response.json().catch(() => null);
                removePending();
                setInput(message);

                if (body?.budget_exceeded) {
                    setBudgetExceeded(true);
                }

                setError(
                    response.status === 429
                        ? 'You are sending messages quickly. Please wait a minute.'
                        : (body?.errors?.message?.[0] ??
                              body?.message ??
                              'The assistant is not available right now.'),
                );

                return;
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let failed = false;

            const handle = (event: string, data: Record<string, unknown>) => {
                if (event === 'conversation') {
                    const id = Number(data.id);
                    setConversationId(id);
                    window.history.replaceState(
                        window.history.state,
                        '',
                        AssistantController.index({
                            query: { conversation: id },
                        }).url,
                    );
                } else if (event === 'status') {
                    setStatus(TOOL_LABELS[String(data.tool)] ?? 'Working…');
                } else if (event === 'text') {
                    setStatus(null);
                    updateLastAssistant((m) => ({
                        ...m,
                        content: m.content + String(data.delta ?? ''),
                    }));
                } else if (event === 'tutors') {
                    updateLastAssistant((m) => ({
                        ...m,
                        tutors: (data.tutors as TutorCard[]) ?? [],
                    }));
                } else if (event === 'draft') {
                    updateLastAssistant((m) => ({
                        ...m,
                        draft: String(data.text),
                    }));
                } else if (event === 'done') {
                    const final = data.message as ChatMessage;
                    updateLastAssistant(() => final);
                } else if (event === 'error') {
                    failed = true;
                    setError(String(data.message));
                }
            };

            for (;;) {
                const { value, done } = await reader.read();

                if (done) {
                    break;
                }

                buffer += decoder.decode(value, { stream: true });
                let boundary;

                while ((boundary = buffer.indexOf('\n\n')) !== -1) {
                    const raw = buffer.slice(0, boundary);
                    buffer = buffer.slice(boundary + 2);
                    const event = raw.match(/^event: (.*)$/m)?.[1];
                    const data = raw.match(/^data: (.*)$/m)?.[1];

                    if (event && data) {
                        handle(event, JSON.parse(data));
                    }
                }
            }

            if (failed) {
                removePending();
                setInput(message);
            }
        } catch {
            removePending();
            setInput(message);
            setError(
                'Could not reach the server. Check your connection and try again.',
            );
        } finally {
            setSending(false);
            setStatus(null);
        }
    };

    const deleteConversation = (id: number) => {
        if (window.confirm('Delete this chat?')) {
            router.delete(AssistantController.destroy(id).url);
        }
    };

    return (
        <>
            <Head title="AI Assistant" />

            <div className="flex h-[calc(100vh-4rem)] w-full gap-4 p-4 md:p-6">
                <aside className="hidden w-60 shrink-0 flex-col gap-2 md:flex">
                    <Button asChild variant="outline" className="justify-start">
                        <Link href={AssistantController.index().url}>
                            <MessageSquarePlus aria-hidden />
                            New chat
                        </Link>
                    </Button>
                    <nav
                        className="flex-1 space-y-1 overflow-y-auto"
                        aria-label="Previous chats"
                    >
                        {conversations.map((c) => (
                            <div
                                key={c.id}
                                className={cn(
                                    'group flex items-center rounded-md text-sm hover:bg-muted',
                                    c.id === conversationId &&
                                        'bg-muted font-medium',
                                )}
                            >
                                <Link
                                    href={
                                        AssistantController.index({
                                            query: { conversation: c.id },
                                        }).url
                                    }
                                    className="flex-1 truncate px-2 py-1.5"
                                >
                                    {c.title}
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => deleteConversation(c.id)}
                                    className="px-2 text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100"
                                    aria-label={`Delete chat: ${c.title}`}
                                >
                                    <Trash2 className="size-4" />
                                </button>
                            </div>
                        ))}
                    </nav>
                </aside>

                <section className="flex min-w-0 flex-1 flex-col rounded-xl border">
                    <div className="flex-1 space-y-4 overflow-y-auto p-4">
                        {messages.length === 0 && (
                            <div className="mx-auto max-w-xl space-y-4 py-8 text-center">
                                <Sparkles
                                    className="mx-auto size-8 text-primary"
                                    aria-hidden
                                />
                                <h1 className="text-xl font-semibold">
                                    AI Assistant
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Tell me what kind of tutor you are looking
                                    for, in English or Bangla. I can also answer
                                    questions about fees and privacy, and help
                                    you post a tuition job.
                                </p>
                                {available && (
                                    <div className="grid gap-2 text-left">
                                        {EXAMPLES.map((example) => (
                                            <button
                                                key={example}
                                                type="button"
                                                onClick={() => send(example)}
                                                className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                                            >
                                                {example}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {messages.map((m, index) => (
                            <div
                                key={m.id}
                                className={cn(
                                    'flex',
                                    m.role === 'user'
                                        ? 'justify-end'
                                        : 'justify-start',
                                )}
                            >
                                <div
                                    className={cn(
                                        'max-w-[85%] space-y-3 text-sm',
                                        m.role === 'user'
                                            ? 'rounded-2xl bg-primary px-4 py-2 text-primary-foreground'
                                            : 'w-full',
                                    )}
                                >
                                    {m.role === 'user' ? (
                                        <p className="whitespace-pre-wrap">
                                            {m.content}
                                        </p>
                                    ) : (
                                        <>
                                            {m.content && (
                                                <FormattedText
                                                    text={m.content}
                                                />
                                            )}
                                            <TutorCards tutors={m.tutors} />
                                            {m.draft && (
                                                <DraftCard draft={m.draft} />
                                            )}
                                            {sending &&
                                                index === messages.length - 1 &&
                                                status && (
                                                    <p
                                                        className="flex items-center gap-2 text-muted-foreground"
                                                        role="status"
                                                    >
                                                        <Spinner />
                                                        {status}
                                                    </p>
                                                )}
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                        <div ref={bottomRef} />
                    </div>

                    <form
                        className="space-y-2 border-t p-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            send(input);
                        }}
                    >
                        {error && (
                            <p className="text-sm text-red-600" role="alert">
                                {error}
                            </p>
                        )}
                        {!available ? (
                            <p className="text-sm text-muted-foreground">
                                The assistant is not available right now. You
                                can still{' '}
                                <a href="/find-tutors" className="underline">
                                    browse tutors
                                </a>
                                .
                            </p>
                        ) : budgetExceeded ? (
                            <p className="text-sm text-muted-foreground">
                                This chat has reached its length limit.{' '}
                                <Link
                                    href={AssistantController.index().url}
                                    className="underline"
                                >
                                    Start a new chat
                                </Link>
                                .
                            </p>
                        ) : (
                            <div className="flex items-end gap-2">
                                <label
                                    htmlFor="assistant-input"
                                    className="sr-only"
                                >
                                    Your message
                                </label>
                                <textarea
                                    id="assistant-input"
                                    rows={2}
                                    maxLength={maxLength}
                                    value={input}
                                    disabled={sending}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            send(input);
                                        }
                                    }}
                                    placeholder="Describe the tutor you need…"
                                    className="min-h-12 flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm"
                                />
                                <Button
                                    type="submit"
                                    disabled={
                                        sending || input.trim().length < 2
                                    }
                                >
                                    {sending ? (
                                        <Spinner />
                                    ) : (
                                        <SendHorizontal aria-hidden />
                                    )}
                                    <span className="sr-only md:not-sr-only">
                                        Send
                                    </span>
                                </Button>
                            </div>
                        )}
                        <p className="text-xs text-muted-foreground">
                            AI answers can be wrong. Check a tutor’s full
                            profile before you send a request.
                        </p>
                    </form>
                </section>
            </div>
        </>
    );
}

GuardianAssistant.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard.url() },
        { title: 'AI Assistant', href: '/guardian/assistant' },
    ],
};
