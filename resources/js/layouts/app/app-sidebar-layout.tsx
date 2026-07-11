import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { PushPrompt } from '@/components/push-prompt';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { UnreadCountsProvider } from '@/hooks/use-unread-counts';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    useFlashToast();

    return (
        <UnreadCountsProvider>
            <AppShell variant="sidebar">
                <AppSidebar />
                <AppContent variant="sidebar" className="overflow-x-hidden">
                    <AppSidebarHeader breadcrumbs={breadcrumbs} />
                    <PushPrompt />
                    {children}
                </AppContent>
            </AppShell>
        </UnreadCountsProvider>
    );
}
