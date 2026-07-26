import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';

type FilterSheetProps = {
    activeCount?: number;
    triggerLabel?: string;
    title: string;
    children: ReactNode;
    onApply?: () => void;
    onReset?: () => void;
    applyLabel?: string;
    resetLabel?: string;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
};

/**
 * Generic mobile filter drawer wrapper — trigger button with an
 * active-filter-count badge, a bottom Sheet, a slot for arbitrary filter
 * form content, and an Apply/Reset footer.
 *
 * Deliberately not wired into FindTutors.tsx or tuition-jobs/index.tsx's
 * filter forms here; that's Phase 3's job, once those pages' filter-state
 * logic is being reworked anyway. This component is the reusable shell they
 * will populate via `children`.
 */
export function FilterSheet({
    activeCount = 0,
    triggerLabel = 'Filters',
    title,
    children,
    onApply,
    onReset,
    applyLabel = 'Apply',
    resetLabel = 'Reset',
    open,
    onOpenChange,
}: FilterSheetProps) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetTrigger asChild>
                <Button variant="outline" className="gap-2">
                    <SlidersHorizontal className="h-4 w-4" />
                    {triggerLabel}
                    {activeCount > 0 && (
                        <Badge variant="secondary" className="ml-1">
                            {activeCount}
                        </Badge>
                    )}
                </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[85vh]">
                <SheetHeader>
                    <SheetTitle>{title}</SheetTitle>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto px-4">{children}</div>

                {(onApply || onReset) && (
                    <SheetFooter className="flex-row gap-2">
                        {onReset && (
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={onReset}
                            >
                                {resetLabel}
                            </Button>
                        )}
                        {onApply && (
                            <Button className="flex-1" onClick={onApply}>
                                {applyLabel}
                            </Button>
                        )}
                    </SheetFooter>
                )}
            </SheetContent>
        </Sheet>
    );
}
