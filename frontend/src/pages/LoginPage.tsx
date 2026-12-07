import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LoginForm } from '../components/auth/LoginForm';
import { AuthShell } from '../components/auth/AuthShell';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  return (
    <AuthShell
      kicker="welcome back"
      title={<>Pick up where<br /><em className="italic text-[#c2412d] dark:text-[#ff8a70]">you left off.</em></>}
      subtitle="Sign in to your notes, folders and versions."
      footer={<>New to Afterword? <Link to="/register" className="font-semibold text-gray-900 underline decoration-[#ffd84d] decoration-2 underline-offset-4 hover:decoration-[#ff5a3c]">Create a free account</Link></>}
    >
      <LoginForm onSuccess={() => navigate(from, { replace: true })} />
    </AuthShell>
  );
}
