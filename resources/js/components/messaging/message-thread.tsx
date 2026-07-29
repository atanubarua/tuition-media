import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { ChatAvatar } from '@/components/messaging/chat-avatar';
import { playNotificationSound } from '@/lib/notification-sound';

export type ThreadMessage = {
    id: number;
    from_support: boolean;
    body: string;
    created_at: string;
};

function timeLabel(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString('en-BD', {
        hour: 'numeric',
        minute: '2-digit',
    });
}

function dayLabel(dateStr: string): string {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const sameDay = (a: Date, b: Date) =>
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();

    if (sameDay(d, today)) {
        return 'Today';
    }

    if (sameDay(d, yesterday)) {
        return 'Yesterday';
    }

    return d.toLocaleDateString('en-BD', {
        month: 'short',
        day: 'numeric',
        year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric',
    });
}

const GROUP_GAP_MS = 4 * 60 * 1000;

type Props = {
    messages: ThreadMessage[];
    /**
     * Whose bubbles align right. On the user page, the current user's messages
     * (from_support === false) are "mine". On the admin page, Support messages
     * (from_support === true) are "mine".
     */
    mineAreSupport: boolean;
    /** Label + avatar for the party you're talking to (the non-"mine" side). */
    otherLabel: string;
    otherAvatarIcon?: ReactNode;
    emptyText?: string;
    /** Constrain the message column width (e.g. "max-w-3xl") for wide layouts. */
    innerClassName?: string;
    /**
     * Identifies the current thread. When it changes we re-baseline the
     * new-message sound so switching conversations never triggers a chime.
     */
    threadKey?: string | number;
    /** Play a chime when a new incoming (non-"mine") message arrives. */
    playSound?: boolean;
};

export function MessageThread({
    messages,
    mineAreSupport,
    otherLabel,
    otherAvatarIcon,
    emptyText = 'No messages yet. Say hello!',
    innerClassName = '',
    threadKey,
    playSound = true,
}: Props) {
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: 'end' });
    }, [messages.length]);

    // Chime on genuinely new incoming messages (not on send, mount, or thread switch).
    const lastIdRef = useRef<number | null>(null);
    const threadKeyRef = useRef<string | number | undefined>(threadKey);
    useEffect(() => {
        const newest = messages[messages.length - 1];
        const newestId = newest?.id ?? null;

        // Re-baseline on initial mount or when switching to a different thread.
        if (threadKeyRef.current !== threadKey || lastIdRef.current === null) {
            threadKeyRef.current = threadKey;
            lastIdRef.current = newestId;

            return;
        }

        if (newestId !== null && newestId !== lastIdRef.current) {
            const incoming = newest.from_support !== mineAreSupport;

            if (playSound && incoming) {
                playNotificationSound();
            }

            lastIdRef.current = newestId;
        }
    }, [messages, threadKey, mineAreSupport, playSound]);

    if (messages.length === 0) {
        return (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
                {emptyText}
            </div>
        );
    }

    return (
        <div className="flex flex-1 flex-col overflow-y-auto">
            <div
                className={`mx-auto flex w-full flex-1 flex-col gap-1 px-4 py-5 ${innerClassName}`}
            >
                {messages.map((m, i) => {
                    const prev = messages[i - 1];
                    const isMine = m.from_support === mineAreSupport;

                    const newDay =
                        !prev ||
                        dayLabel(prev.created_at) !== dayLabel(m.created_at);

                    // Group consecutive messages from the same sender within a short window.
                    const grouped =
                        !newDay &&
                        prev !== undefined &&
                        prev.from_support === m.from_support &&
                        new Date(m.created_at).getTime() -
                            new Date(prev.created_at).getTime() <
                            GROUP_GAP_MS;

                    // Is this the last message of its group? (controls timestamp + tail)
                    const next = messages[i + 1];
                    const endsGroup =
                        !next ||
                        next.from_support !== m.from_support ||
                        dayLabel(next.created_at) !== dayLabel(m.created_at) ||
                        new Date(next.created_at).getTime() -
                            new Date(m.created_at).getTime() >=
                            GROUP_GAP_MS;

                    return (
                        <div key={m.id}>
                            {newDay && (
                                <div className="my-3 flex items-center justify-center">
                                    <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">
                                        {dayLabel(m.created_at)}
                                    </span>
                                </div>
                            )}

                            <div
                                className={`flex items-end gap-2 ${grouped ? 'mt-0.5' : 'mt-2'} ${
                                    isMine ? 'flex-row-reverse' : 'flex-row'
                                }`}
                            >
                                {/* Avatar rail (only for the other party, only on the last of a group) */}
                                {!isMine ? (
                                    <div className="w-8 shrink-0">
                                        {endsGroup && (
                                            <ChatAvatar
                                                name={otherLabel}
                                                size="sm"
                                                icon={otherAvatarIcon}
                                            />
                                        )}
                                    </div>
                                ) : null}

                                <div
                                    className={`flex max-w-[78%] flex-col ${isMine ? 'items-end' : 'items-start'}`}
                                >
                                    <div
                                        className={`px-3.5 py-2 text-sm break-words whitespace-pre-wrap shadow-sm ${
                                            isMine
                                                ? 'bg-brand-700 text-white'
                                                : 'bg-muted text-foreground'
                                        } ${
                                            isMine
                                                ? `rounded-2xl ${endsGroup ? 'rounded-br-sm' : ''}`
                                                : `rounded-2xl ${endsGroup ? 'rounded-bl-sm' : ''}`
                                        }`}
                                    >
                                        {m.body}
                                    </div>
                                    {endsGroup && (
                                        <span className="mt-1 px-1 text-[11px] text-muted-foreground/70">
                                            {timeLabel(m.created_at)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={endRef} />
            </div>
        </div>
    );
}
