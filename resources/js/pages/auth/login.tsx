import { Form, Head, setLayoutProps, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import PhoneInput from '@/components/phone-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { str } from '@/lib/i18n-helpers';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    canRegister: boolean;
};

export default function Login({
    status,
    canResetPassword,
    canRegister,
}: Props) {
    const { translations: t } = usePage().props as any;

    setLayoutProps({
        title: str(t?.auth?.login_title, 'Log in to your account'),
    });

    return (
        <>
            <Head title={str(t?.auth?.login_title, 'Log in to your account')} />

            <Form
                {...store()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label htmlFor="phone">
                                    {str(t?.auth?.phone_label, 'Phone number')}
                                </Label>
                                <PhoneInput
                                    autoFocus
                                    tabIndex={1}
                                    placeholder={str(
                                        t?.auth?.phone_placeholder,
                                        '01812345678',
                                    )}
                                />
                                <InputError message={errors.phone} />
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center">
                                    <Label htmlFor="password">
                                        {str(
                                            t?.auth?.password_label,
                                            'Password',
                                        )}
                                    </Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="ml-auto text-sm"
                                            tabIndex={5}
                                        >
                                            {str(
                                                t?.auth?.forgot_password_link,
                                                'Forgot password?',
                                            )}
                                        </TextLink>
                                    )}
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder={str(
                                        t?.auth?.password_placeholder,
                                        'Password',
                                    )}
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center space-x-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label htmlFor="remember">
                                    {str(t?.auth?.remember_me, 'Remember me')}
                                </Label>
                            </div>

                            <Button
                                type="submit"
                                className="mt-4 w-full"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner />}
                                {str(t?.auth?.log_in_button, 'Log in')}
                            </Button>
                        </div>

                        {canRegister && (
                            <div className="text-center text-sm text-ink-500">
                                {str(
                                    t?.auth?.no_account_text,
                                    "Don't have an account?",
                                )}{' '}
                                <TextLink href={register()} tabIndex={5}>
                                    {str(t?.auth?.sign_up_link, 'Sign up')}
                                </TextLink>
                            </div>
                        )}
                    </>
                )}
            </Form>

            {status && (
                <div className="mb-4 rounded-lg bg-trust/10 px-4 py-3 text-center text-sm font-medium text-trust">
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: 'Log in to your account',
};
