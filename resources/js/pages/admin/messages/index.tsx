import { Head, Link, router, useForm } from '@inertiajs/react';
import { MessageSquarePlus, MessagesSquare, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChatAvatar } from '@/components/messaging/chat-avatar';
import { MessageComposer } from '@/components/messaging/message-composer';
import { MessageThread } from '@/components/messaging/message-thread';
import type { ThreadMessage } from '@/components/messaging/message-thread';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { dashboard } from '@/routes';

type ConversationSummary = {
    id: number;
    user: { id: number; name: string; role: string };
    unread_count: number;
    last_message_at: string | null;
    preview: string | null;
};

type ActiveThread = {
    id: number;
    user: { id: number; name: string; role: string };
    messages: ThreadMessage[];
};

type Props = {
    conversations: ConversationSummary[];
    filters: { role: string; search: string };
    active?: ActiveThread;
};

type SearchUser = { id: number; name: string; phone: string; role: string };

function roleBadgeClass(role: string): string {
    return role === 'tutor'
        ? 'bg-emerald-100 text-emerald-700'
        : 'bg-amber-100 text-amber-700';
}

/** Compact relative time for the conversation list (e.g. "5m", "3h", "Jul 12"). */
function listTime(dateStr: string): string {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);

    if (diff < 60) {
        return 'now';
    }

    if (diff < 3600) {
        return `${Math.floor(diff / 60)}m`;
    }

    if (diff < 86400) {
        return `${Math.floor(diff / 3600)}h`;
    }

    if (diff < 604800) {
        return `${Math.floor(diff / 86400)}d`;
    }

    return new Date(dateStr).toLocaleDateString('en-BD', {
        month: 'short',
        day: 'numeric',
    });
}

function NewMessageDialog() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchUser[]>([]);
    const [selected, setSelected] = useState<SearchUser | null>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        const controller = new AbortController();
        const t = setTimeout(() => {
            fetch(
                `/admin/messages/search-users?q=${encodeURIComponent(query)}`,
                {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                },
            )
                .then((r) => r.json())
                .then((d) => setResults(d.users ?? []))
                .catch(() => {});
        }, 250);

        return () => {
            controller.abort();
            clearTimeout(t);
        };
    }, [query, open]);

    return (
        <Dialog
            open={open}
            onOpenChange={(o) => {
                setOpen(o);

                if (!o) {
                    setSelected(null);
                    setQuery('');
                    setResults([]);
                }
            }}
        >
            <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-1.5">
                    <MessageSquarePlus className="size-4" />
                    New message
                </Button>
            </DialogTrigger>
            <DialogContent className="overflow-hidden p-0">
                <DialogHeader className="px-4 pt-4">
                    <DialogTitle>
                        {selected ? `Message ${selected.name}` : 'New message'}
                    </DialogTitle>
                </DialogHeader>

                {selected ? (
                    <MessageComposer
                        action="/admin/messages/start"
                        extra={{ user_id: selected.id }}
                        placeholder={`Message ${selected.name}…`}
                        onSent={() => setOpen(false)}
                    />
                ) : (
                    <div className="p-4">
                        <div className="relative">
                            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                autoFocus
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search guardians or tutors…"
                                className="pl-8"
                            />
                        </div>
                        <div className="mt-3 max-h-64 divide-y divide-border overflow-y-auto rounded-md border border-border">
                            {results.length === 0 ? (
                                <p className="p-4 text-center text-sm text-muted-foreground">
                                    No users found.
                                </p>
                            ) : (
                                results.map((u) => (
                                    <button
                                        key={u.id}
                                        type="button"
                                        onClick={() => setSelected(u)}
                                        className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-muted/60"
                                    >
                                        <span className="text-sm font-medium">
                                            {u.name}
                                        </span>
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${roleBadgeClass(u.role)}`}
                                        >
                                            {u.role}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

export default function AdminMessagesIndex({
    conversations,
    filters,
    active,
}: Props) {
    const { data, setData } = useForm({
        role: filters.role ?? '',
        search: filters.search ?? '',
    });

    const POLL_KEYS = [
        'conversations',
        'active',
        'unread_messages_count',
        'latest_notifications',
        'unread_notifications_count',
    ];

    // Poll for new messages. When a thread is open we re-request its own show
    // URL explicitly (so `active` always refreshes) regardless of what the
    // current URL is; otherwise we just refresh the conversation list.
    const activeId = active?.id;
    useEffect(() => {
        let timer: ReturnType<typeof setInterval> | null = null;

        const tick = () => {
            if (activeId) {
                router.get(
                    `/admin/messages/${activeId}`,
                    {},
                    {
                        only: POLL_KEYS,
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                    },
                );
            } else {
                router.reload({ only: POLL_KEYS });
            }
        };

        const start = () => {
            if (!timer) {
                timer = setInterval(tick, 5000);
            }
        };
        const stop = () => {
            if (timer) {
                clearInterval(timer);
                timer = null;
            }
        };
        const onVisibility = () => (document.hidden ? stop() : start());

        if (!document.hidden) {
            start();
        }

        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            stop();
            document.removeEventListener('visibilitychange', onVisibility);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeId]);

    // Debounced filter navigation — skip the initial mount so we never clobber
    // an open thread's URL right after it is selected.
    const filtersMounted = useRef(false);
    useEffect(() => {
        if (!filtersMounted.current) {
            filtersMounted.current = true;

            return;
        }

        const t = setTimeout(() => {
            router.get(
                '/admin/messages',
                {
                    role: data.role || undefined,
                    search: data.search || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    only: ['conversations', 'filters'],
                },
            );
        }, 300);

        return () => clearTimeout(t);
    }, [data.role, data.search]);

    const roleTabs = useMemo(
        () => [
            { value: '', label: 'All' },
            { value: 'guardian', label: 'Guardians' },
            { value: 'tutor', label: 'Tutors' },
        ],
        [],
    );

    return (
        <>
            <Head title="Messages" />
            <div className="flex h-[calc(100dvh-8rem)] overflow-hidden rounded-xl border border-border bg-card">
                {/* Conversation list */}
                <div className="flex w-full max-w-xs flex-col border-r border-border">
                    <div className="space-y-3 border-b border-border p-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold">
                                Conversations
                            </h2>
                            <NewMessageDialog />
                        </div>
                        <div className="relative">
                            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={data.search}
                                onChange={(e) =>
                                    setData('search', e.target.value)
                                }
                                placeholder="Search by name…"
                                className="pl-8"
                            />
                        </div>
                        <div className="flex gap-1">
                            {roleTabs.map((tab) => (
                                <button
                                    key={tab.value}
                                    type="button"
                                    onClick={() => setData('role', tab.value)}
                                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                                        data.role === tab.value
                                            ? 'bg-brand-700 text-white'
                                            : 'bg-muted text-muted-foreground hover:bg-muted/70'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 divide-y divide-border overflow-y-auto">
                        {conversations.length === 0 ? (
                            <p className="p-6 text-center text-sm text-muted-foreground">
                                No conversations yet.
                            </p>
                        ) : (
                            conversations.map((c) => {
                                const isActive = active?.id === c.id;

                                return (
                                    <Link
                                        key={c.id}
                                        href={`/admin/messages/${c.id}`}
                                        preserveScroll
                                        preserveState
                                        only={[
                                            'active',
                                            'conversations',
                                            'unread_messages_count',
                                        ]}
                                        className={`relative flex gap-3 px-3 py-3 transition-colors hover:bg-muted/50 ${
                                            isActive
                                                ? 'bg-muted before:absolute before:top-2 before:bottom-2 before:left-0 before:w-1 before:rounded-r before:bg-brand-700'
                                                : ''
                                        }`}
                                    >
                                        <ChatAvatar name={c.user.name} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span
                                                    className={`truncate text-sm ${c.unread_count > 0 ? 'font-semibold text-foreground' : 'font-medium'}`}
                                                >
                                                    {c.user.name}
                                                </span>
                                                {c.last_message_at && (
                                                    <span className="shrink-0 text-[11px] text-muted-foreground/70">
                                                        {listTime(
                                                            c.last_message_at,
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-0.5 flex items-center gap-1.5">
                                                <Badge
                                                    variant="secondary"
                                                    className={`shrink-0 text-[10px] ${roleBadgeClass(c.user.role)}`}
                                                >
                                                    {c.user.role}
                                                </Badge>
                                                {c.preview && (
                                                    <span
                                                        className={`truncate text-xs ${c.unread_count > 0 ? 'font-medium text-foreground/80' : 'text-muted-foreground'}`}
                                                    >
                                                        {c.preview}
                                                    </span>
                                                )}
                                                {c.unread_count > 0 && (
                                                    <span className="ml-auto inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white">
                                                        {c.unread_count > 9
                                                            ? '9+'
                                                            : c.unread_count}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Active thread */}
                <div className="flex flex-1 flex-col">
                    {active ? (
                        <>
                            <div className="flex items-center gap-3 border-b border-border bg-background/60 px-4 py-3">
                                <ChatAvatar name={active.user.name} />
                                <div>
                                    <p className="text-sm font-semibold">
                                        {active.user.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground capitalize">
                                        {active.user.role}
                                    </p>
                                </div>
                            </div>
                            <MessageThread
                                messages={active.messages}
                                mineAreSupport
                                otherLabel={active.user.name}
                                threadKey={active.id}
                            />
                            <MessageComposer
                                action={`/admin/messages/${active.id}`}
                                placeholder="Reply as Support…"
                            />
                        </>
                    ) : (
                        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                                <MessagesSquare className="size-7 text-muted-foreground/60" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-foreground">
                                    Your messages
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Select a conversation to view messages.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

AdminMessagesIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard.url() },
        { title: 'Messages', href: '/admin/messages' },
    ],
};
