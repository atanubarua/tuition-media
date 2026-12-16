import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    HandCoins,
    LayoutGrid,
    Users,
    UserCircle,
    MessageSquareMore,
    FileText,
    Send,
    Search,
    Sparkles,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useUnreadCounts } from '@/hooks/use-unread-counts';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { auth } = usePage().props as {
        auth: { user: { role: string } | null };
    };
    const { messages: unreadMessages } = useUnreadCounts();

    const dashboardHref = dashboard.url();
    const messagesHref =
        auth.user?.role === 'admin' ? '/admin/messages' : '/messages';

    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboardHref,
            icon: LayoutGrid,
        },
        {
            title: 'Messages',
            href: messagesHref,
            icon: MessageSquareMore,
            badgeCount: unreadMessages,
        },
        ...(auth.user?.role === 'guardian'
            ? [
                  {
                      title: 'AI Assistant',
                      href: '/guardian/assistant',
                      icon: Sparkles,
                  } satisfies NavItem,
                  {
                      title: 'My Tuition Posts',
                      href: '/guardian/tuition-posts',
                      icon: BookOpen,
                  } satisfies NavItem,
                  {
                      title: 'All Applications',
                      href: '/guardian/applications',
                      icon: FileText,
                  } satisfies NavItem,
                  {
                      title: 'My Tutor Requests',
                      href: '/guardian/tutor-requests',
                      icon: Send,
                  } satisfies NavItem,
              ]
            : []),
        ...(auth.user?.role === 'admin'
            ? [
                  {
                      title: 'Tuition Posts',
                      href: '/admin/tuition-posts',
                      icon: BookOpen,
                  } satisfies NavItem,
                  {
                      title: 'Tutors',
                      href: '/admin/tutors',
                      icon: Users,
                  } satisfies NavItem,
                  {
                      title: 'Guardians',
                      href: '/admin/guardians',
                      icon: Users,
                  } satisfies NavItem,
                  {
                      title: 'Applications',
                      href: '/admin/applications',
                      icon: UserCircle,
                  } satisfies NavItem,
                  {
                      title: 'Tutor Requests',
                      href: '/admin/tutor-requests',
                      icon: MessageSquareMore,
                  } satisfies NavItem,
                  {
                      title: 'Commissions',
                      href: '/admin/commissions',
                      icon: HandCoins,
                  } satisfies NavItem,
              ]
            : []),
        ...(auth.user?.role === 'tutor'
            ? [
                  {
                      title: 'Browse Tuition Jobs',
                      href: '/tuition-jobs',
                      icon: Search,
                      newTab: true,
                  } satisfies NavItem,
                  {
                      title: 'My Applications',
                      href: '/tutor/applications',
                      icon: BookOpen,
                  } satisfies NavItem,
                  {
                      title: 'My Profile',
                      href: '/tutor/profile/edit',
                      icon: UserCircle,
                  } satisfies NavItem,
              ]
            : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboardHref}>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>
        </Sidebar>
    );
}
