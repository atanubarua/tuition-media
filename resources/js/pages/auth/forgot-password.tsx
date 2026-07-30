import { Form, Head, setLayoutProps, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { str } from '@/lib/i18n-helpers';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    const { translations: t } = usePage().props as any;

    setLayoutProps({
        title: str(t?.auth?.forgot_password_title, 'Forgot password'),
        description: str(
            t?.auth?.forgot_password_description,
            'Enter your email to receive a password reset link',
        ),
    });

    return (
        <>
            <Head
                title={str(t?.auth?.forgot_password_title, 'Forgot password')}
            />

            {status && (
                <div className="mb-4 rounded-lg bg-trust/10 px-4 py-3 text-center text-sm font-medium text-trust">
                    {status}
                </div>
            )}

            <div className="space-y-6">
                <Form {...email()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="email">
                                    {str(t?.auth?.email_label, 'Email address')}
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder={str(
                                        t?.auth?.email_placeholder,
                                        'email@example.com',
                                    )}
                                />

                                <InputError message={errors.email} />
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button
                                    className="w-full"
                                    disabled={processing}
                                    data-test="email-password-reset-link-button"
                                >
                                    {processing && <Spinner />}
                                    {str(
                                        t?.auth?.email_reset_link_button,
                                        'Email password reset link',
                                    )}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 text-center text-sm text-ink-500">
                    <span>
                        {str(t?.auth?.return_to_login_text, 'Or, return to')}
                    </span>
                    <TextLink href={login()}>
                        {str(t?.auth?.log_in_link, 'Log in')}
                    </TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Forgot password',
    description: 'Enter your email to receive a password reset link',
};
