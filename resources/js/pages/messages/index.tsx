import { Head } from '@inertiajs/react';
import { LifeBuoy } from 'lucide-react';
import { MessageComposer } from '@/components/messaging/message-composer';
import { MessageThread } from '@/components/messaging/message-thread';
import type { ThreadMessage } from '@/components/messaging/message-thread';
import { usePoll } from '@/hooks/use-poll';
import { dashboard } from '@/routes';

type Props = {
    messages: ThreadMessage[];
};

export default function MessagesIndex({ messages }: Props) {
    usePoll([
        'messages',
        'unread_messages_count',
        'latest_notifications',
        'unread_notifications_count',
    ]);

    return (
        <>
            <Head title="Messages" />
            <div className="flex h-[calc(100dvh-8rem)] w-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                <div className="border-b border-border bg-background/60">
                    <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3">
                        <div className="relative">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-700 text-white">
                                <LifeBuoy className="size-5" />
                            </div>
                            <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-foreground">
                                Support
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Tuition Media team · typically replies within a
                                day
                            </p>
                        </div>
                    </div>
                </div>

                <MessageThread
                    messages={messages}
                    mineAreSupport={false}
                    otherLabel="Support"
                    otherAvatarIcon={<LifeBuoy className="size-4" />}
                    emptyText="Send a message and our team will get back to you."
                    innerClassName="max-w-3xl"
                />

                <MessageComposer
                    action="/messages"
                    placeholder="Message Support…"
                    innerClassName="max-w-3xl"
                />
            </div>
        </>
    );
}

MessagesIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard.url() },
        { title: 'Messages', href: '/messages' },
    ],
};
