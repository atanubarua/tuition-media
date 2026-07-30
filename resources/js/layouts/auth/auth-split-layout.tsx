import { Link, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import {
    AuthIllustration,
    AuthIllustrationLogin,
} from '@/components/illustrations';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const page = usePage();
    const isLogin = page.component === 'auth/login';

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
        <div className="relative grid min-h-svh flex-col items-center justify-center bg-ink-50 px-8 sm:px-0 lg:max-w-none lg:grid-cols-2 lg:px-0">
            <div className="relative hidden h-full flex-col justify-between bg-ink-900 p-10 lg:flex">
                <Link
                    href={home()}
                    className="relative z-20 flex items-center gap-3"
                >
                    <AppLogoIcon className="h-10 w-10 shrink-0 rounded-xl" />
                    <div className="flex flex-col leading-none">
                        <span className="text-lg font-extrabold tracking-tight text-white">
                            Faruqe Sir
                        </span>
                        <span className="text-[0.95rem] font-bold tracking-[0.08em] text-gold-500">
                            Tuition Media
                        </span>
                    </div>
                </Link>

                <div className="flex flex-1 items-center justify-center py-10">
                    {isLogin ? (
                        <AuthIllustrationLogin className="h-auto w-full max-w-sm shrink-0" />
                    ) : (
                        <AuthIllustration className="h-auto w-full max-w-sm shrink-0" />
                    )}
                </div>
            </div>
            <div className="flex w-full items-center py-10 lg:p-8">
                <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
                    <Link
                        href={home()}
                        className="relative z-20 flex items-center justify-center lg:hidden"
                    >
                        <AppLogoIcon className="h-10 w-10 rounded-xl" />
                    </Link>
                    <div className="flex justify-center lg:hidden">
                        {isLogin ? (
                            <AuthIllustrationLogin className="h-auto w-40 shrink-0" />
                        ) : (
                            <AuthIllustration className="h-auto w-40 shrink-0" />
                        )}
                    </div>
                    <div className="flex flex-col items-start gap-2 text-left sm:items-center sm:text-center">
                        <h1 className="text-xl font-bold text-ink-900">
                            {title}
                        </h1>
                        {description && (
                            <p className="text-sm text-balance text-ink-500">
                                {description}
                            </p>
                        )}
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
