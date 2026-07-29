import { Input } from '@/components/ui/input';

function normalizePhoneDigits(value: string) {
    const digits = value.replace(/\D/g, '');

    return digits.startsWith('88') && digits.length > 11
        ? digits.slice(-11)
        : digits.startsWith('01')
          ? digits.slice(0, 11)
          : digits.startsWith('1')
            ? `0${digits.slice(0, 10)}`
            : digits.length > 11
              ? digits.slice(-11)
              : digits;
}

type PhoneInputProps = {
    id?: string;
    autoFocus?: boolean;
    tabIndex?: number;
    placeholder?: string;
    invalidMessage?: string;
};

export default function PhoneInput({
    id = 'phone',
    autoFocus,
    tabIndex,
    placeholder = '01812345678',
    invalidMessage,
}: PhoneInputProps) {
    return (
        <div className="flex rounded-md border border-ink-300 focus-within:border-brand-600 focus-within:ring-[3px] focus-within:ring-brand-600/20">
            <span className="flex items-center border-r border-ink-300 bg-ink-50 px-3 text-sm text-ink-500">
                +88
            </span>
            <Input
                id={id}
                type="tel"
                name="phone"
                required
                autoFocus={autoFocus}
                tabIndex={tabIndex}
                autoComplete="tel-national"
                inputMode="numeric"
                pattern="01[0-9]{9}"
                minLength={11}
                placeholder={placeholder}
                title={invalidMessage}
                className="border-0 shadow-none focus-visible:ring-0"
                onInvalid={
                    invalidMessage
                        ? (event) => {
                              event.currentTarget.setCustomValidity(
                                  invalidMessage,
                              );
                          }
                        : undefined
                }
                onInput={(event) => {
                    if (invalidMessage) {
                        event.currentTarget.setCustomValidity('');
                    }

                    event.currentTarget.value = normalizePhoneDigits(
                        event.currentTarget.value,
                    ).slice(0, 11);
                }}
            />
        </div>
    );
}
