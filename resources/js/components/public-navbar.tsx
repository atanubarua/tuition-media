import { Link, router, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    LayoutDashboard,
    LogOut,
    Menu,
    Sparkles,
    User,
} from 'lucide-react';
import { useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { login, logout, register } from '@/routes';

type PublicNavbarProps = {
    canRegister?: boolean;
    active?: 'find-tutors' | 'tuition-jobs' | null;
    position?: 'fixed' | 'sticky';
    maxWidthClass?: string;
};

export default function PublicNavbar({
    canRegister = true,
    active = null,
    position = 'sticky',
    maxWidthClass = 'max-w-7xl',
}: PublicNavbarProps) {
    const { auth, unread_notifications_count, locale, translations } = usePage()
        .props as any;
    useFlashToast();
    const isFixed = position === 'fixed';
    const nav = translations?.nav ?? {};
    const [drawerOpen, setDrawerOpen] = useState(false);
    // The assistant is for guardians; visitors are sent to log in first.
    const showAssistant = !auth.user || auth.user.role === 'guardian';

    const switchLanguage = (target: 'en' | 'bn') => {
        router.post('/lang', { locale: target }, { preserveScroll: true });
    };

    return (
        <nav
            className={`${isFixed ? 'fixed top-0 right-0 left-0' : 'sticky top-0'} z-50 border-b border-ink-200 bg-white/90 backdrop-blur-md transition-all`}
        >
            <div
                className={`mx-auto flex ${maxWidthClass} items-center justify-between px-4 py-4 lg:px-8`}
            >
                <div className="flex items-center gap-10">
                    <Link
                        href="/"
                        className="flex items-center gap-3 text-brand-900"
                    >
                        <AppLogoIcon className="h-10 w-10 shrink-0 rounded-xl shadow-sm shadow-brand-700/20" />
                        <div className="flex flex-col leading-none">
                            <span className="text-lg font-extrabold tracking-tight text-brand-900 sm:text-xl">
                                Faruqe Sir
                            </span>
                            <span className="text-[0.95rem] font-bold tracking-[0.08em] text-gold-700 sm:text-base">
                                Tuition Media
                            </span>
                        </div>
                    </Link>

                    <div className="hidden items-center gap-6 md:flex">
                        <Link
                            href="/find-tutors"
                            className={`text-sm font-semibold transition ${active === 'find-tutors' ? 'font-bold text-brand-800' : 'text-ink-600 hover:text-brand-700'}`}
                        >
                            {nav.find_tutors ?? 'Find Tutors'}
                        </Link>
                        <Link
                            href="/tuition-jobs"
                            className={`text-sm font-semibold transition ${active === 'tuition-jobs' ? 'font-bold text-brand-800' : 'text-ink-600 hover:text-brand-700'}`}
                        >
                            {nav.tuition_jobs ?? 'Tuition Jobs'}
                        </Link>
                        {showAssistant && (
                            <Link
                                href="/guardian/assistant"
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 transition hover:text-brand-700"
                            >
                                <Sparkles className="h-4 w-4 text-brand-700" />
                                {nav.ai_assistant ?? 'AI Assistant'}
                            </Link>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="inline-flex rounded-lg border border-ink-200 bg-ink-50 p-1">
                        <button
                            type="button"
                            onClick={() => switchLanguage('en')}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${locale === 'en' ? 'bg-white text-brand-800 shadow-sm' : 'text-ink-600'}`}
                        >
                            EN
                        </button>
                        <button
                            type="button"
                            onClick={() => switchLanguage('bn')}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${locale === 'bn' ? 'bg-white text-brand-800 shadow-sm' : 'text-ink-600'}`}
                        >
                            বাংলা
                        </button>
                    </div>

                    {auth.user ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    aria-label="Open user menu"
                                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-brand-300 bg-white px-2.5 text-brand-800 shadow-sm transition hover:border-brand-400 hover:bg-brand-50"
                                >
                                    <User className="h-4 w-4" />
                                    <span className="hidden max-w-28 truncate text-sm font-semibold sm:inline">
                                        {auth.user.name}
                                    </span>
                                    {unread_notifications_count > 0 && (
                                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-[10px] leading-none font-bold text-white">
                                            {unread_notifications_count > 99
                                                ? '99+'
                                                : unread_notifications_count}
                                        </span>
                                    )}
                                    <ChevronDown className="h-4 w-4" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem asChild>
                                    <Link
                                        href="/dashboard"
                                        className="w-full cursor-pointer"
                                    >
                                        <LayoutDashboard className="h-4 w-4" />
                                        <span>
                                            {nav.dashboard ?? 'Dashboard'}
                                        </span>
                                        {unread_notifications_count > 0 && (
                                            <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-[10px] leading-none font-bold text-white">
                                                {unread_notifications_count > 99
                                                    ? '99+'
                                                    : unread_notifications_count}
                                            </span>
                                        )}
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link
                                        href={logout()}
                                        as="button"
                                        className="w-full cursor-pointer"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        {nav.log_out ?? 'Log out'}
                                    </Link>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : (
                        <>
                            <Link
                                href={login()}
                                className="inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold text-ink-700 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:outline-none"
                            >
                                {nav.log_in ?? 'Log in'}
                            </Link>
                            {canRegister && (
                                <Link
                                    href={register()}
                                    className="hidden items-center rounded-lg bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-700/30 transition hover:bg-brand-800 focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:outline-none md:inline-flex"
                                >
                                    {nav.register ?? 'Register'}
                                </Link>
                            )}
                        </>
                    )}

                    <button
                        type="button"
                        aria-label={nav.open_menu ?? 'Open menu'}
                        onClick={() => setDrawerOpen(true)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-300 bg-white text-brand-800 shadow-sm transition hover:border-brand-400 hover:bg-brand-50 md:hidden"
                    >
                        <Menu className="h-5 w-5" />
                    </button>
                </div>
            </div>

            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetContent side="left">
                    <SheetHeader>
                        <SheetTitle>{nav.menu ?? 'Menu'}</SheetTitle>
                    </SheetHeader>

                    <div className="flex flex-col gap-1 px-4">
                        <Link
                            href="/find-tutors"
                            onClick={() => setDrawerOpen(false)}
                            className={`rounded-lg px-3 py-2.5 text-base font-semibold transition ${active === 'find-tutors' ? 'bg-brand-50 text-brand-800' : 'text-ink-700 hover:bg-ink-50'}`}
                        >
                            {nav.find_tutors ?? 'Find Tutors'}
                        </Link>
                        <Link
                            href="/tuition-jobs"
                            onClick={() => setDrawerOpen(false)}
                            className={`rounded-lg px-3 py-2.5 text-base font-semibold transition ${active === 'tuition-jobs' ? 'bg-brand-50 text-brand-800' : 'text-ink-700 hover:bg-ink-50'}`}
                        >
                            {nav.tuition_jobs ?? 'Tuition Jobs'}
                        </Link>
                        {showAssistant && (
                            <Link
                                href="/guardian/assistant"
                                onClick={() => setDrawerOpen(false)}
                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-base font-semibold text-ink-700 transition hover:bg-ink-50"
                            >
                                <Sparkles className="h-4 w-4 text-brand-700" />
                                {nav.ai_assistant ?? 'AI Assistant'}
                            </Link>
                        )}
                    </div>

                    <Separator />

                    <div className="px-4">
                        <div className="inline-flex w-full rounded-lg border border-ink-200 bg-ink-50 p-1">
                            <button
                                type="button"
                                onClick={() => switchLanguage('en')}
                                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-semibold ${locale === 'en' ? 'bg-white text-brand-800 shadow-sm' : 'text-ink-600'}`}
                            >
                                EN
                            </button>
                            <button
                                type="button"
                                onClick={() => switchLanguage('bn')}
                                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-semibold ${locale === 'bn' ? 'bg-white text-brand-800 shadow-sm' : 'text-ink-600'}`}
                            >
                                বাংলা
                            </button>
                        </div>
                    </div>

                    <SheetFooter>
                        {auth.user ? (
                            <>
                                <div className="flex items-center gap-2 px-1 py-2 text-sm font-semibold text-ink-900">
                                    <User className="h-4 w-4" />
                                    <span className="truncate">
                                        {auth.user.name}
                                    </span>
                                </div>
                                <Link
                                    href="/dashboard"
                                    onClick={() => setDrawerOpen(false)}
                                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
                                >
                                    <LayoutDashboard className="h-4 w-4" />
                                    <span>{nav.dashboard ?? 'Dashboard'}</span>
                                    {unread_notifications_count > 0 && (
                                        <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-[10px] leading-none font-bold text-white">
                                            {unread_notifications_count > 99
                                                ? '99+'
                                                : unread_notifications_count}
                                        </span>
                                    )}
                                </Link>
                                <Link
                                    href={logout()}
                                    as="button"
                                    onClick={() => setDrawerOpen(false)}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-ink-700 hover:bg-ink-50"
                                >
                                    <LogOut className="h-4 w-4" />
                                    {nav.log_out ?? 'Log out'}
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link
                                    href={login()}
                                    onClick={() => setDrawerOpen(false)}
                                    className="flex items-center justify-center rounded-lg border border-ink-200 px-4 py-2.5 text-sm font-semibold text-ink-700 hover:bg-ink-50"
                                >
                                    {nav.log_in ?? 'Log in'}
                                </Link>
                                {canRegister && (
                                    <Link
                                        href={register()}
                                        onClick={() => setDrawerOpen(false)}
                                        className="flex items-center justify-center rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-700/30 hover:bg-brand-800"
                                    >
                                        {nav.register ?? 'Register'}
                                    </Link>
                                )}
                            </>
                        )}
                    </SheetFooter>
                </SheetContent>
            </Sheet>
        </nav>
    );
}
