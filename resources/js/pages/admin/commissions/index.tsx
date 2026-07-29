import { Head, Link, router } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

type Application = {
    id: number;
    status: string;
    hired_at: string | null;
    commission_type: 'fixed' | 'percentage' | null;
    commission_value: string | number | null;
    commission_amount: number | null;
    commission_received_amount: number | null;
    commission_payment_status: 'unpaid' | 'partial' | 'paid' | null;
    commission_due_amount: number;
    commission_due_date: string | null;
    tuition_amount: number | null;
    post: {
        id: number;
        tuition_code: string | null;
        title: string | null;
    } | null;
    tutor: {
        id: number;
        name: string;
        email: string;
        phone: string | null;
    } | null;
    guardian: {
        id: number;
        name: string;
        email: string;
        phone: string | null;
    } | null;
    payment_history: Array<{
        id: number;
        amount: number;
        note: string | null;
        received_at: string;
        due_on: string | null;
    }>;
};

type Props = {
    applications: {
        data: Application[];
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: { search: string; payment_status: string };
};

export default function AdminCommissionsIndex({
    applications,
    filters,
}: Props) {
    const formatDate = (value: string | null) =>
        value ? new Date(value).toISOString().slice(0, 10) : '-';
    const formatCurrency = (value: number | null | undefined) =>
        `BDT ${value ?? 0}`;
    const [search, setSearch] = useState(filters.search ?? '');
    const [paymentStatus, setPaymentStatus] = useState(
        filters.payment_status ?? '',
    );
    const [loading, setLoading] = useState(false);
    const hasMounted = useRef(false);

    const hasFilters = !!(search || paymentStatus);
    const clearFilters = () => {
        setSearch('');
        setPaymentStatus('');
    };
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedApplication, setSelectedApplication] =
        useState<Application | null>(null);
    const [receivedAmountInput, setReceivedAmountInput] = useState('');
    const [paymentNoteInput, setPaymentNoteInput] = useState('');
    const [dueDateInput, setDueDateInput] = useState('');

    const openPaymentModal = (application: Application) => {
        setSelectedApplication(application);
        setReceivedAmountInput('');
        setPaymentNoteInput('');
        setDueDateInput(application.commission_due_date ?? '');
        setIsPaymentModalOpen(true);
    };

    const duePreview = useMemo(() => {
        if (!selectedApplication) {
            return null;
        }

        const total = selectedApplication.commission_amount ?? 0;
        const currentReceived =
            selectedApplication.commission_received_amount ?? 0;
        const incoming = Number(receivedAmountInput || 0);

        if (Number.isNaN(incoming) || incoming < 0) {
            return null;
        }

        return Math.max(0, total - Math.round(currentReceived + incoming));
    }, [receivedAmountInput, selectedApplication]);

    const incomingAmount = Number(receivedAmountInput || 0);
    const isIncomingAmountValid = useMemo(() => {
        if (!selectedApplication) {
            return false;
        }

        if (selectedApplication.commission_due_amount <= 0) {
            return false;
        }

        if (Number.isNaN(incomingAmount) || incomingAmount <= 0) {
            return false;
        }

        return incomingAmount <= selectedApplication.commission_due_amount;
    }, [incomingAmount, selectedApplication]);

    useEffect(() => {
        if (!hasMounted.current) {
            hasMounted.current = true;

            return;
        }

        setLoading(true);
        const timeout = setTimeout(() => {
            router.get(
                '/admin/commissions',
                {
                    search: search || undefined,
                    payment_status: paymentStatus || undefined,
                },
                {
                    preserveState: true,
                    replace: true,
                    onFinish: () => setLoading(false),
                },
            );
        }, 300);

        return () => {
            clearTimeout(timeout);
            setLoading(false);
        };
    }, [search, paymentStatus]);

    const paymentStatusBadgeClass = (
        status: Application['commission_payment_status'],
    ) => {
        if (status === 'paid') {
            return 'bg-green-100 text-green-800 border-green-200';
        }

        if (status === 'partial') {
            return 'bg-brand-100 text-brand-900 border-brand-200';
        }

        return 'bg-amber-100 text-amber-800 border-amber-200';
    };

    const confirmPaymentUpdate = () => {
        if (!selectedApplication) {
            return;
        }

        if (selectedApplication.commission_due_amount <= 0) {
            alert('Commission is already fully paid.');

            return;
        }

        const received = Number(receivedAmountInput);

        if (Number.isNaN(received) || received <= 0) {
            alert('Please enter a valid amount.');

            return;
        }

        if (received > selectedApplication.commission_due_amount) {
            alert(
                `Received amount cannot exceed due amount (BDT ${selectedApplication.commission_due_amount}).`,
            );

            return;
        }

        router.patch(
            `/admin/commissions/${selectedApplication.id}/payment`,
            {
                received_amount: Math.round(received),
                note: paymentNoteInput || undefined,
                due_date:
                    duePreview !== null && duePreview > 0
                        ? dueDateInput || undefined
                        : undefined,
            },
            {
                preserveScroll: true,
                onSuccess: () => setIsPaymentModalOpen(false),
            },
        );
    };

    return (
        <>
            <Head title="Commissions" />
            <div className="space-y-6 p-4">
                <div>
                    <h1 className="text-2xl font-semibold">Commissions</h1>
                    <p className="text-sm text-muted-foreground">
                        Track commission collection from hired placements.
                    </p>
                </div>

                <div className="flex items-end gap-4">
                    <div className="grid flex-1 gap-3 md:grid-cols-2">
                        <div>
                            <label
                                htmlFor="search"
                                className="mb-2 block text-sm font-medium"
                            >
                                Search
                            </label>
                            <Input
                                id="search"
                                placeholder="Tutor, guardian, tuition code, title, application ID"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="payment-status"
                                className="mb-2 block text-sm font-medium"
                            >
                                Payment status
                            </label>
                            <select
                                id="payment-status"
                                value={paymentStatus}
                                onChange={(event) =>
                                    setPaymentStatus(event.target.value)
                                }
                                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                            >
                                <option value="">All statuses</option>
                                <option value="unpaid">Unpaid</option>
                                <option value="partial">Partial</option>
                                <option value="paid">Paid</option>
                            </select>
                        </div>
                    </div>
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="mb-0.5 flex h-10 shrink-0 items-center gap-1.5 self-end rounded-md border px-3 text-sm text-muted-foreground hover:bg-muted"
                            title="Clear filters"
                        >
                            <X className="h-4 w-4" />
                            Clear
                        </button>
                    )}
                </div>

                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/40">
                            <tr>
                                <th className="px-4 py-3 text-left">
                                    Tuition ID
                                </th>
                                <th className="px-4 py-3 text-left">Tutor</th>
                                <th className="px-4 py-3 text-left">
                                    Tutor Phone
                                </th>
                                <th className="px-4 py-3 text-left">
                                    Guardian
                                </th>
                                <th className="px-4 py-3 text-left">
                                    Guardian Phone
                                </th>
                                <th className="px-4 py-3 text-left">
                                    Tuition Amount
                                </th>
                                <th className="px-4 py-3 text-left">
                                    Commission
                                </th>
                                <th className="px-4 py-3 text-left">
                                    Received
                                </th>
                                <th className="px-4 py-3 text-left">Due</th>
                                <th className="px-4 py-3 text-left">
                                    Payment Status
                                </th>
                                <th className="px-4 py-3 text-left">
                                    Hired At
                                </th>
                                <th className="px-4 py-3 text-left">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 8 }).map((_, i) => (
                                    <tr key={i} className="border-t">
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-20" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-28" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-24" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-28" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-24" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-20" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-20" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-16" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-16" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-5 w-16 rounded-full" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-4 w-20" />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Skeleton className="h-8 w-20 rounded-md" />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <>
                                    {applications.data.length === 0 && (
                                        <tr>
                                            <td
                                                className="px-4 py-6 text-muted-foreground"
                                                colSpan={12}
                                            >
                                                No hired placements yet.
                                            </td>
                                        </tr>
                                    )}
                                    {applications.data.map((application) => (
                                        <tr
                                            key={application.id}
                                            className="border-t"
                                        >
                                            <td className="px-4 py-3 font-mono text-xs">
                                                {application.post
                                                    ?.tuition_code ?? '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {application.tutor?.name ?? '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {application.tutor?.phone ??
                                                    '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {application.guardian?.name ??
                                                    '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {application.guardian?.phone ??
                                                    '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {application.tuition_amount
                                                    ? formatCurrency(
                                                          application.tuition_amount,
                                                      )
                                                    : '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                {formatCurrency(
                                                    application.commission_amount,
                                                )}
                                                {application.commission_type ===
                                                'percentage'
                                                    ? ` (${application.commission_value}%)`
                                                    : ''}
                                            </td>
                                            <td className="px-4 py-3">
                                                {formatCurrency(
                                                    application.commission_received_amount,
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                {formatCurrency(
                                                    application.commission_due_amount,
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge
                                                    variant="outline"
                                                    className={paymentStatusBadgeClass(
                                                        application.commission_payment_status,
                                                    )}
                                                >
                                                    {application.commission_payment_status ??
                                                        'unpaid'}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                {formatDate(
                                                    application.hired_at,
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant={
                                                            application.commission_due_amount >
                                                            0
                                                                ? 'outline'
                                                                : 'ghost'
                                                        }
                                                        onClick={() =>
                                                            openPaymentModal(
                                                                application,
                                                            )
                                                        }
                                                    >
                                                        Manage
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </>
                            )}
                        </tbody>
                    </table>
                </div>

                {applications.links.length > 3 && (
                    <div className="flex flex-wrap items-center gap-2">
                        {applications.links.map((link, index) => (
                            <Link
                                key={`${link.label}-${index}`}
                                href={link.url ?? '#'}
                                preserveState
                                preserveScroll
                                className={`rounded border px-3 py-1 text-sm ${link.active ? 'bg-primary text-primary-foreground' : 'bg-background'} ${!link.url ? 'pointer-events-none opacity-50' : ''}`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>

            <Dialog
                open={isPaymentModalOpen}
                onOpenChange={setIsPaymentModalOpen}
            >
                <DialogContent className="flex max-h-[85vh] flex-col">
                    <DialogHeader>
                        <DialogTitle>Manage Commission</DialogTitle>
                        <DialogDescription>
                            Review summary, add a payment, and track installment
                            history.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
                        <div className="grid gap-2 text-sm sm:grid-cols-3">
                            <div className="rounded-md border p-3">
                                <p className="text-xs text-muted-foreground">
                                    Total Commission
                                </p>
                                <p className="mt-1 font-semibold">
                                    {formatCurrency(
                                        selectedApplication?.commission_amount,
                                    )}
                                </p>
                            </div>
                            <div className="rounded-md border p-3">
                                <p className="text-xs text-muted-foreground">
                                    Received
                                </p>
                                <p className="mt-1 font-semibold">
                                    {formatCurrency(
                                        selectedApplication?.commission_received_amount,
                                    )}
                                </p>
                            </div>
                            <div className="rounded-md border p-3">
                                <p className="text-xs text-muted-foreground">
                                    Due
                                </p>
                                <p className="mt-1 font-semibold">
                                    {formatCurrency(
                                        selectedApplication?.commission_due_amount,
                                    )}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Due date:{' '}
                                    {selectedApplication?.commission_due_date
                                        ? formatDate(
                                              selectedApplication.commission_due_date,
                                          )
                                        : '-'}
                                </p>
                            </div>
                        </div>

                        {(selectedApplication?.commission_due_amount ?? 0) >
                        0 ? (
                            <div className="space-y-3 rounded-md border p-3">
                                <p className="text-sm font-medium">
                                    Add New Installment
                                </p>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        Amount
                                    </label>
                                    <Input
                                        type="number"
                                        min={1}
                                        max={
                                            selectedApplication?.commission_due_amount ??
                                            undefined
                                        }
                                        value={receivedAmountInput}
                                        onChange={(event) =>
                                            setReceivedAmountInput(
                                                event.target.value,
                                            )
                                        }
                                        placeholder={`Max ${formatCurrency(selectedApplication?.commission_due_amount)}`}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        You can add up to{' '}
                                        {formatCurrency(
                                            selectedApplication?.commission_due_amount,
                                        )}{' '}
                                        in this installment.
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        Note (optional)
                                    </label>
                                    <Input
                                        value={paymentNoteInput}
                                        onChange={(event) =>
                                            setPaymentNoteInput(
                                                event.target.value,
                                            )
                                        }
                                        placeholder="e.g. first installment via bKash"
                                    />
                                </div>

                                {duePreview !== null && duePreview > 0 && (
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">
                                            Due Date (optional)
                                        </label>
                                        <Input
                                            type="date"
                                            value={dueDateInput}
                                            onChange={(event) =>
                                                setDueDateInput(
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                )}

                                <div className="rounded-md border bg-muted/30 p-3 text-sm">
                                    <p className="font-medium">
                                        Due after this installment:{' '}
                                        {duePreview !== null
                                            ? formatCurrency(duePreview)
                                            : '-'}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-md border bg-muted/30 p-3 text-sm">
                                <p className="font-medium">
                                    This commission is fully paid.
                                </p>
                                <p className="text-muted-foreground">
                                    Installment updates are locked. You can
                                    review history below.
                                </p>
                            </div>
                        )}

                        <div className="space-y-2 rounded-md border p-3 text-sm">
                            <p className="font-medium">Payment History</p>
                            {selectedApplication?.payment_history.length ? (
                                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                                    {selectedApplication.payment_history.map(
                                        (payment) => (
                                            <div
                                                key={payment.id}
                                                className="rounded border px-2 py-1.5"
                                            >
                                                <p className="text-sm font-medium">
                                                    +
                                                    {formatCurrency(
                                                        payment.amount,
                                                    )}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {formatDate(
                                                        payment.received_at,
                                                    )}
                                                </p>
                                                {payment.note && (
                                                    <p className="text-xs text-muted-foreground">
                                                        {payment.note}
                                                    </p>
                                                )}
                                                {payment.due_on && (
                                                    <p className="text-xs text-muted-foreground">
                                                        Due follow-up date:{' '}
                                                        {formatDate(
                                                            payment.due_on,
                                                        )}
                                                    </p>
                                                )}
                                            </div>
                                        ),
                                    )}
                                </div>
                            ) : (
                                <p className="text-muted-foreground">
                                    No payments recorded yet.
                                </p>
                            )}
                        </div>
                    </div>

                    <DialogFooter className="mt-2 border-t pt-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsPaymentModalOpen(false)}
                        >
                            Close
                        </Button>
                        {(selectedApplication?.commission_due_amount ?? 0) >
                            0 && (
                            <Button
                                type="button"
                                onClick={confirmPaymentUpdate}
                                disabled={!isIncomingAmountValid}
                            >
                                Save Payment
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

AdminCommissionsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Commissions',
            href: '/admin/commissions',
        },
    ],
};
