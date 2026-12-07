import { Link, useNavigate } from 'react-router-dom';
import { RegisterForm } from '../components/auth/RegisterForm';
import { AuthShell } from '../components/auth/AuthShell';

export default function RegisterPage() {
  const navigate = useNavigate();

  return (
    <AuthShell
      kicker="free plan · no card"
      title={<>Your first notes are<br /><em className="italic text-[#c2412d] dark:text-[#ff8a70]">a link away.</em></>}
      subtitle="Create an account, verify your email, and paste a video."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-gray-900 underline decoration-[#ffd84d] decoration-2 underline-offset-4 hover:decoration-[#ff5a3c]">Sign in</Link></>}
    >
      {/* Unverified users are shown the verification screen by ProtectedRoute. */}
      <RegisterForm onSuccess={() => navigate('/dashboard', { replace: true })} />
    </AuthShell>
  );
}
