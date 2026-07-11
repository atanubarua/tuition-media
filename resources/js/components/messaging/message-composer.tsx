import { useForm } from '@inertiajs/react';
import { SendHorizontal } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';

type Props = {
    action: string;
    /** Extra fields to submit alongside `body` (e.g. user_id for admin start). */
    extra?: Record<string, string | number>;
    placeholder?: string;
    onSent?: () => void;
    /** Constrain the input width (e.g. "max-w-3xl") to match the thread column. */
    innerClassName?: string;
};

export function MessageComposer({
    action,
    extra = {},
    placeholder = 'Type a message…',
    onSent,
    innerClassName = '',
}: Props) {
    const { data, setData, post, processing, reset } = useForm<
        Record<string, string | number>
    >({
        ...extra,
        body: '',
    });

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const body = String(data.body);
    const isEmpty = body.trim() === '';

    // Auto-grow the textarea up to a max height.
    useEffect(() => {
        const el = textareaRef.current;

        if (!el) {
            return;
        }

        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    }, [body]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (isEmpty) {
            return;
        }

        post(action, {
            preserveScroll: true,
            onSuccess: () => {
                reset('body');
                onSent?.();
            },
        });
    };

    return (
        <form
            onSubmit={submit}
            className="border-t border-border bg-background/60"
        >
            <div
                className={`mx-auto flex w-full items-end gap-2 p-3 ${innerClassName}`}
            >
                <div className="flex flex-1 items-end rounded-2xl border border-input bg-background focus-within:border-ring focus-within:ring-1 focus-within:ring-ring">
                    <textarea
                        ref={textareaRef}
                        value={body}
                        onChange={(e) => setData('body', e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                submit(e);
                            }
                        }}
                        rows={1}
                        placeholder={placeholder}
                        className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none"
                    />
                </div>
                <Button
                    type="submit"
                    size="icon"
                    disabled={processing || isEmpty}
                    className="h-10 w-10 shrink-0 rounded-full"
                >
                    <SendHorizontal className="size-4" />
                    <span className="sr-only">Send</span>
                </Button>
            </div>
        </form>
    );
}
