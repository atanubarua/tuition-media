import { Form, Head, setLayoutProps, usePage } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { str } from '@/lib/i18n-helpers';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    const { translations: t } = usePage().props as any;

    setLayoutProps({
        title: str(t?.auth?.verify_email_title, 'Verify email'),
        description: str(
            t?.auth?.verify_email_description,
            'Please verify your email address by clicking on the link we just emailed to you.',
        ),
    });

    return (
        <>
            <Head title={str(t?.auth?.verify_email_title, 'Verify email')} />

            {status === 'verification-link-sent' && (
                <div className="mb-4 rounded-lg bg-trust/10 px-4 py-3 text-center text-sm font-medium text-trust">
                    {str(
                        t?.auth?.verification_sent_message,
                        'A new verification link has been sent to the email address you provided during registration.',
                    )}
                </div>
            )}

            <Form {...send()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <Button disabled={processing} variant="secondary">
                            {processing && <Spinner />}
                            {str(
                                t?.auth?.resend_verification_button,
                                'Resend verification email',
                            )}
                        </Button>

                        <TextLink
                            href={logout()}
                            className="mx-auto block text-sm"
                        >
                            {str(t?.auth?.log_out_link, 'Log out')}
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verify email',
    description:
        'Please verify your email address by clicking on the link we just emailed to you.',
};
