import { Link, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useUnreadCounts } from '@/hooks/use-unread-counts';

type NotificationItem = {
    id: number;
    title: string;
    message: string;
    link: string | null;
    read_at: string | null;
    created_at: string;
};

function timeAgo(dateStr: string): string {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);

    if (diff < 60) {
        return 'just now';
    }

    if (diff < 3600) {
        return `${Math.floor(diff / 60)}m ago`;
    }

    if (diff < 86400) {
        return `${Math.floor(diff / 3600)}h ago`;
    }

    return `${Math.floor(diff / 86400)}d ago`;
}

export function NotificationsMenu() {
    const { latest_notifications } = usePage().props as {
        latest_notifications: NotificationItem[];
    };
    const { notifications: unread_notifications_count } = useUnreadCounts();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative h-9 w-9"
                >
                    <Bell className="size-5" />
                    {unread_notifications_count > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-4 font-semibold text-white">
                            {unread_notifications_count > 9
                                ? '9+'
                                : unread_notifications_count}
                        </span>
                    )}
                    <span className="sr-only">Notifications</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="w-96 overflow-hidden p-0"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <h3 className="text-sm font-semibold text-foreground">
                        Notifications
                    </h3>
                    {unread_notifications_count > 0 && (
                        <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-medium text-white">
                            {unread_notifications_count} new
                        </span>
                    )}
                </div>

                {/* Items */}
                <div className="max-h-[360px] divide-y divide-border overflow-y-auto">
                    {latest_notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                            <Bell className="mb-2 h-8 w-8 text-muted-foreground/40" />
                            <p className="text-sm font-medium text-muted-foreground">
                                No notifications yet
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground/60">
                                You're all caught up!
                            </p>
                        </div>
                    ) : (
                        latest_notifications.map((n) => {
                            const isUnread = !n.read_at;
                            const inner = (
                                <div
                                    className={`flex gap-3 px-4 py-3 transition-colors hover:bg-muted/50 ${isUnread ? 'bg-brand-50/60 dark:bg-brand-950/20' : ''}`}
                                >
                                    <div className="mt-1 flex-shrink-0">
                                        <span
                                            className={`inline-block h-2 w-2 rounded-full ${isUnread ? 'bg-brand-600' : 'border border-muted-foreground/30 bg-transparent'}`}
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p
                                            className={`text-sm leading-snug ${isUnread ? 'font-semibold text-foreground' : 'font-medium text-foreground/80'}`}
                                        >
                                            {n.title}
                                        </p>
                                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                            {n.message}
                                        </p>
                                        <p className="mt-1 text-[11px] text-muted-foreground/60">
                                            {timeAgo(n.created_at)}
                                        </p>
                                    </div>
                                </div>
                            );

                            return n.link ? (
                                <a
                                    key={n.id}
                                    href={`/notifications/${n.id}/read`}
                                    className="block cursor-pointer"
                                >
                                    {inner}
                                </a>
                            ) : (
                                <div key={n.id}>{inner}</div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-border px-4 py-2.5">
                    <Link
                        href="/notifications"
                        className="block text-center text-xs font-medium text-brand-700 transition-colors hover:text-brand-800"
                    >
                        See all notifications
                    </Link>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
