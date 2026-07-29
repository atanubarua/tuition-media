import { Form, Head, setLayoutProps, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { str } from '@/lib/i18n-helpers';
import { store } from '@/routes/password/confirm';

export default function ConfirmPassword() {
    const { translations: t } = usePage().props as any;

    setLayoutProps({
        title: str(t?.auth?.confirm_password_title, 'Confirm your password'),
        description: str(
            t?.auth?.confirm_password_description,
            'This is a secure area of the application. Please confirm your password before continuing.',
        ),
    });

    return (
        <>
            <Head
                title={str(
                    t?.auth?.confirm_password_title,
                    'Confirm your password',
                )}
            />

            <Form {...store()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <div className="space-y-6">
                        <div className="grid gap-2">
                            <Label htmlFor="password">
                                {str(t?.auth?.password_label, 'Password')}
                            </Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder={str(
                                    t?.auth?.password_placeholder,
                                    'Password',
                                )}
                                autoComplete="current-password"
                                autoFocus
                            />

                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center">
                            <Button
                                className="w-full"
                                disabled={processing}
                                data-test="confirm-password-button"
                            >
                                {processing && <Spinner />}
                                {str(
                                    t?.auth?.confirm_password_button,
                                    'Confirm password',
                                )}
                            </Button>
                        </div>
                    </div>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Confirm your password',
    description:
        'This is a secure area of the application. Please confirm your password before continuing.',
};
