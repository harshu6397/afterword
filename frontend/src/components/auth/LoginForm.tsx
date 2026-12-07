import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { AuthField } from './AuthField';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../utils/helpers';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface LoginFormProps {
  onSuccess?: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsSubmitting(true);
      await login(data);
      onSuccess?.();
    } catch (err) {
      console.error('LoginForm error:', err);
      const errorMessage = getErrorMessage(err);
      console.log('LoginForm extracted error message:', errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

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
      <AuthField
        {...register('password')}
        id="password"
        label="Password"
        icon={<Lock />}
        revealable
        placeholder="Your password"
        autoComplete="current-password"
        disabled={isSubmitting}
        error={errors.password?.message}
      />
      <button type="submit" disabled={isSubmitting} className="btn-primary group flex w-full items-center justify-center gap-2 py-3.5 text-[15px]">
        {isSubmitting ? <span className="loading-spinner" /> : null}
        {isSubmitting ? 'Signing in…' : 'Sign in'}
        {!isSubmitting && <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />}
      </button>
    </form>
  );
}
