import { Form, Head, setLayoutProps, usePage } from '@inertiajs/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { str } from '@/lib/i18n-helpers';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const { translations: t } = usePage().props as any;
    const [showRecoveryInput, setShowRecoveryInput] = useState<boolean>(false);
    const [code, setCode] = useState<string>('');

    const authConfigContent = useMemo<{
        title: string;
        description: string;
        toggleText: string;
    }>(() => {
        if (showRecoveryInput) {
            return {
                title: str(t?.auth?.two_factor_recovery_title, 'Recovery code'),
                description: str(
                    t?.auth?.two_factor_recovery_description,
                    'Please confirm access to your account by entering one of your emergency recovery codes.',
                ),
                toggleText: str(
                    t?.auth?.two_factor_toggle_to_code,
                    'login using an authentication code',
                ),
            };
        }

        return {
            title: str(t?.auth?.two_factor_title, 'Authentication code'),
            description: str(
                t?.auth?.two_factor_description,
                'Enter the authentication code provided by your authenticator application.',
            ),
            toggleText: str(
                t?.auth?.two_factor_toggle_to_recovery,
                'login using a recovery code',
            ),
        };
    }, [showRecoveryInput, t]);

    setLayoutProps({
        title: authConfigContent.title,
        description: authConfigContent.description,
    });

    const toggleRecoveryMode = (clearErrors: () => void): void => {
        setShowRecoveryInput(!showRecoveryInput);
        clearErrors();
        setCode('');
    };

    return (
        <>
            <Head title={authConfigContent.title} />

            <div className="space-y-6">
                <Form
                    {...store()}
                    className="space-y-4"
                    resetOnError
                    resetOnSuccess={!showRecoveryInput}
                >
                    {({ errors, processing, clearErrors }) => (
                        <>
                            {showRecoveryInput ? (
                                <>
                                    <Input
                                        name="recovery_code"
                                        type="text"
                                        placeholder={str(
                                            t?.auth?.recovery_code_placeholder,
                                            'Enter recovery code',
                                        )}
                                        autoFocus={showRecoveryInput}
                                        required
                                    />
                                    <InputError
                                        message={errors.recovery_code}
                                    />
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center space-y-3 text-center">
                                    <div className="flex w-full items-center justify-center">
                                        <InputOTP
                                            name="code"
                                            maxLength={OTP_MAX_LENGTH}
                                            value={code}
                                            onChange={(value) => setCode(value)}
                                            disabled={processing}
                                            pattern={REGEXP_ONLY_DIGITS}
                                            autoFocus
                                        >
                                            <InputOTPGroup>
                                                {Array.from(
                                                    { length: OTP_MAX_LENGTH },
                                                    (_, index) => (
                                                        <InputOTPSlot
                                                            key={index}
                                                            index={index}
                                                        />
                                                    ),
                                                )}
                                            </InputOTPGroup>
                                        </InputOTP>
                                    </div>
                                    <InputError message={errors.code} />
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="w-full"
                                disabled={processing}
                            >
                                {str(t?.auth?.continue_button, 'Continue')}
                            </Button>

                            <div className="text-center text-sm text-ink-500">
                                <span>
                                    {str(
                                        t?.auth?.two_factor_or_text,
                                        'or you can',
                                    )}{' '}
                                </span>
                                <button
                                    type="button"
                                    className="cursor-pointer text-ink-700 underline decoration-ink-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current!"
                                    onClick={() =>
                                        toggleRecoveryMode(clearErrors)
                                    }
                                >
                                    {authConfigContent.toggleText}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
