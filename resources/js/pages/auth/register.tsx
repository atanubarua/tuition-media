import { Form, Head, setLayoutProps, usePage } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import PhoneInput from '@/components/phone-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { str } from '@/lib/i18n-helpers';
import { login } from '@/routes';
import { store } from '@/routes/register';

export default function Register() {
    const { translations: t } = usePage().props as any;
    const [role, setRole] = useState<'guardian' | 'tutor'>('guardian');

    setLayoutProps({
        title: str(t?.auth?.register_title, 'Create an account'),
        description: '',
    });

    return (
        <>
            <Head title={str(t?.auth?.register_title, 'Create an account')} />
            <Form
                {...store()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid grid-cols-2 rounded-lg border border-ink-300 p-1 text-sm font-medium">
                                <button
                                    type="button"
                                    onClick={() => setRole('guardian')}
                                    className={`rounded-md px-3 py-1.5 transition-colors ${role === 'guardian' ? 'bg-primary text-primary-foreground' : 'text-ink-500 hover:text-ink-900'}`}
                                >
                                    {str(t?.auth?.role_guardian, 'Guardian')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setRole('tutor')}
                                    className={`rounded-md px-3 py-1.5 transition-colors ${role === 'tutor' ? 'bg-primary text-primary-foreground' : 'text-ink-500 hover:text-ink-900'}`}
                                >
                                    {str(t?.auth?.role_tutor, 'Tutor')}
                                </button>
                            </div>

                            <input type="hidden" name="role" value={role} />

                            <div className="grid gap-2">
                                <Label htmlFor="name">
                                    {str(t?.auth?.name_label, 'Name')}
                                </Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    name="name"
                                    placeholder={str(
                                        t?.auth?.name_placeholder,
                                        'Full name',
                                    )}
                                />
                                <InputError
                                    message={errors.name}
                                    className="mt-2"
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">
                                    {str(t?.auth?.email_label, 'Email address')}
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    name="email"
                                    placeholder={str(
                                        t?.auth?.email_placeholder,
                                        'email@example.com',
                                    )}
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="phone">
                                    {str(t?.auth?.phone_label, 'Phone number')}
                                </Label>
                                <PhoneInput
                                    tabIndex={3}
                                    placeholder={str(
                                        t?.auth?.phone_placeholder,
                                        '01812345678',
                                    )}
                                    invalidMessage={str(
                                        t?.auth?.phone_invalid_message,
                                        'Please enter an 11-digit mobile number starting with 01 (e.g. 01812345678).',
                                    )}
                                />
                                <InputError message={errors.phone} />
                            </div>

                            {role === 'tutor' && (
                                <div className="grid gap-2">
                                    <Label>
                                        {str(t?.auth?.gender_label, 'Gender')}
                                    </Label>
                                    <div className="grid grid-cols-2 rounded-lg border border-ink-300 p-1 text-sm font-medium">
                                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-1.5 has-[:checked]:bg-primary has-[:checked]:text-primary-foreground">
                                            <input
                                                type="radio"
                                                name="gender"
                                                value="male"
                                                className="sr-only"
                                                required={role === 'tutor'}
                                            />
                                            {str(t?.auth?.gender_male, 'Male')}
                                        </label>
                                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-1.5 has-[:checked]:bg-primary has-[:checked]:text-primary-foreground">
                                            <input
                                                type="radio"
                                                name="gender"
                                                value="female"
                                                className="sr-only"
                                                required={role === 'tutor'}
                                            />
                                            {str(
                                                t?.auth?.gender_female,
                                                'Female',
                                            )}
                                        </label>
                                    </div>
                                    <InputError message={errors.gender} />
                                </div>
                            )}

                            <div className="grid gap-2">
                                <Label htmlFor="password">
                                    {str(t?.auth?.password_label, 'Password')}
                                </Label>
                                <PasswordInput
                                    id="password"
                                    required
                                    minLength={4}
                                    tabIndex={4}
                                    autoComplete="new-password"
                                    name="password"
                                    placeholder={str(
                                        t?.auth?.password_placeholder,
                                        'Password',
                                    )}
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">
                                    {str(
                                        t?.auth?.password_confirmation_label,
                                        'Confirm password',
                                    )}
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
                                    minLength={4}
                                    tabIndex={5}
                                    autoComplete="new-password"
                                    name="password_confirmation"
                                    placeholder={str(
                                        t?.auth
                                            ?.password_confirmation_placeholder,
                                        'Confirm password',
                                    )}
                                />
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>

                            <Button
                                type="submit"
                                className="mt-2 w-full"
                                tabIndex={6}
                                data-test="register-user-button"
                            >
                                {processing && <Spinner />}
                                {str(
                                    t?.auth?.create_account_button,
                                    'Create account',
                                )}
                            </Button>
                        </div>

                        <div className="text-center text-sm text-ink-500">
                            {str(
                                t?.auth?.have_account_text,
                                'Already have an account?',
                            )}{' '}
                            <TextLink href={login()} tabIndex={7}>
                                {str(t?.auth?.log_in_link, 'Log in')}
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Create an account',
    description: '',
};
