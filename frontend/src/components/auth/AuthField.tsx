import { forwardRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon: ReactNode;
  error?: string;
  hint?: ReactNode;
  /** Adds a show/hide button for password fields. */
  revealable?: boolean;
}

/** Labelled input with a leading icon, used by the login and sign-up forms. */
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(
  ({ label, icon, error, hint, revealable, id, type = 'text', ...props }, ref) => {
    const [shown, setShown] = useState(false);
    const inputType = revealable ? (shown ? 'text' : 'password') : type;
    return (
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
        <div className="group relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-gray-400 transition group-focus-within:text-blue-600 [&>svg]:h-[18px] [&>svg]:w-[18px]">
            {icon}
          </span>
          <input
            ref={ref}
            id={id}
            type={inputType}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`input-field pl-11 ${revealable ? 'pr-11' : ''} ${error ? '!border-red-400 focus:!ring-red-500/15' : ''}`}
            {...props}
          />
          {revealable && (
            <button
              type="button"
              onClick={() => setShown((s) => !s)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-gray-400 hover:text-gray-700 focus:outline-none focus-visible:text-blue-600"
              aria-label={shown ? 'Hide password' : 'Show password'}
            >
              {shown ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          )}
        </div>
        {hint}
        {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">{error}</p>}
      </div>
    );
  },
);
AuthField.displayName = 'AuthField';
