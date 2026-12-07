import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, AtSign, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { AuthField } from './AuthField';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../utils/helpers';

const registerSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters long')
    .max(50, 'Username must be less than 50 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
  confirmPassword: z.string(),
  full_name: z.string().optional(),
  bio: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type RegisterFormData = z.infer<typeof registerSchema>;

interface RegisterFormProps {
  onSuccess?: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const { register: registerUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const password = watch('password');

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsSubmitting(true);
      const { confirmPassword, ...registerData } = data;
      await registerUser(registerData);
      onSuccess?.();
    } catch (err) {
      const errorMessage = getErrorMessage(err);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPasswordStrength = (password: string): { strength: number; label: string; color: string } => {
    if (!password) return { strength: 0, label: '', color: '' };

    let strength = 0;
    let label = '';
    let color = '';

    // Length check
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;

    // Character type checks
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) strength++;

    if (strength <= 2) {
      label = 'Weak';
      color = 'bg-red-500';
    } else if (strength <= 4) {
      label = 'Medium';
      color = 'bg-yellow-500';
    } else {
      label = 'Strong';
      color = 'bg-green-500';
    }

    return { strength, label, color };
  };

  const passwordStrength = getPasswordStrength(password || '');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <AuthField
        {...register('email')}
        id="email"
        type="email"
        label="Email"
        icon={<Mail />}
        placeholder="you@example.com"
        autoComplete="email"
        disabled={isSubmitting}
        error={errors.email?.message}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <AuthField
          {...register('username')}
          id="username"
          label="Username"
          icon={<AtSign />}
          placeholder="harsh"
          autoComplete="username"
          disabled={isSubmitting}
          error={errors.username?.message}
        />
        <AuthField
          {...register('full_name')}
          id="full_name"
          label="Name (optional)"
          icon={<User />}
          placeholder="Your name"
          autoComplete="name"
          disabled={isSubmitting}
        />
      </div>
      <AuthField
        {...register('password')}
        id="password"
        label="Password"
        icon={<Lock />}
        revealable
        placeholder="8+ characters, with A–Z, a–z and 0–9"
        autoComplete="new-password"
        disabled={isSubmitting}
        error={errors.password?.message}
        hint={password ? (
          <div className="mt-2 flex items-center gap-3" aria-live="polite">
            <div className="flex flex-1 gap-1">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${n <= passwordStrength.strength ? passwordStrength.color : 'bg-gray-200'}`} />
              ))}
            </div>
            <span className="w-14 text-right text-xs font-medium text-gray-600">{passwordStrength.label}</span>
          </div>
        ) : null}
      />
      <AuthField
        {...register('confirmPassword')}
        id="confirmPassword"
        label="Confirm password"
        icon={<ShieldCheck />}
        revealable
        placeholder="Type it again"
        autoComplete="new-password"
        disabled={isSubmitting}
        error={errors.confirmPassword?.message}
      />
      <button type="submit" disabled={isSubmitting} className="btn-primary group flex w-full items-center justify-center gap-2 py-3.5 text-[15px]">
        {isSubmitting ? <span className="loading-spinner" /> : null}
        {isSubmitting ? 'Creating account…' : 'Create free account'}
        {!isSubmitting && <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />}
      </button>
    </form>
  );
}
