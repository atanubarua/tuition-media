import { Link } from '@inertiajs/react';
import { useEffect } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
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

    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-ink-50 p-6 md:p-10">
            <div className="w-full max-w-sm">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col items-center gap-4">
                        <Link
                            href={home()}
                            className="flex flex-col items-center gap-2 font-medium"
                        >
                            <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-md">
                                <AppLogoIcon className="size-9 rounded-lg" />
                            </div>
                            <span className="sr-only">{title}</span>
                        </Link>

                        <div className="space-y-2 text-center">
                            <h1 className="text-xl font-bold text-ink-900">
                                {title}
                            </h1>
                            <p className="text-center text-sm text-ink-500">
                                {description}
                            </p>
                        </div>
                    </div>
                    <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
