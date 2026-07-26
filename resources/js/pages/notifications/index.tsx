import { Head, router } from '@inertiajs/react';
import { useEffect } from 'react';
import { dashboard } from '@/routes';

type Notification = {
    id: number;
    type: string;
    title: string;
    message: string;
    link: string | null;
    read_at: string | null;
    created_at: string;
};

export default function NotificationsIndex({
    notifications,
}: {
    notifications: Notification[];
}) {
    useEffect(() => {
        router.post(
            '/notifications/mark-read',
            {},
            { preserveState: true, preserveScroll: true },
        );
    }, []);

    return (
        <>
            <Head title="Notifications" />
            <div className="max-w-2xl space-y-4 p-4 md:p-6">
                <h1 className="text-2xl font-semibold">Notifications</h1>

                {notifications.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No notifications yet.
                    </p>
                ) : (
                    <div className="space-y-2">
                        {notifications.map((n) => (
                            <div
                                key={n.id}
                                className={`rounded-lg border p-4 ${n.read_at ? 'bg-card' : 'border-brand-200 bg-brand-50'}`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-medium">
                                            {n.title}
                                        </p>
                                        <p className="mt-0.5 text-sm text-muted-foreground">
                                            {n.message}
                                        </p>
                                    </div>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        {new Date(
                                            n.created_at,
                                        ).toLocaleDateString('en-BD', {
                                            month: 'short',
                                            day: 'numeric',
                                        })}
                                    </span>
                                </div>
                                {n.link && (
                                    <a
                                        href={n.link}
                                        className="mt-2 inline-block text-xs text-brand-700 hover:underline"
                                    >
                                        View →
                                    </a>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

NotificationsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard.url() },
        { title: 'Notifications', href: '/notifications' },
    ],
};
