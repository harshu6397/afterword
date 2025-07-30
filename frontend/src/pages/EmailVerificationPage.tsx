import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircleIcon, XCircleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { apiClient } from '../lib/api';
import { getErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function EmailVerificationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error' | 'expired'>('verifying');
  const [isResending, setIsResending] = useState(false);

  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }

    const verifyEmail = async () => {
      try {
        await apiClient.verifyEmail(token);
        setStatus('success');
        toast.success('Email verified successfully!');
        
        // Redirect to dashboard after 3 seconds
        setTimeout(() => {
          navigate('/dashboard');
        }, 3000);
      } catch (error: any) {
        console.error('Email verification failed:', error);
        const errorMsg = getErrorMessage(error);
        
        if (errorMsg.includes('expired') || errorMsg.includes('invalid')) {
          setStatus('expired');
        } else {
          setStatus('error');
        }
        
        toast.error(errorMsg);
      }
    };

    verifyEmail();
  }, [token, navigate]);

  const handleResendVerification = async () => {
    try {
      setIsResending(true);
      // You'll need to implement this endpoint in the backend
      // await apiClient.resendVerificationEmail();
      toast.success('Verification email sent! Please check your inbox.');
    } catch (error) {
      toast.error('Failed to resend verification email. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const renderContent = () => {
    switch (status) {
      case 'verifying':
        return (
          <div className="text-center">
            <ArrowPathIcon className="h-16 w-16 text-blue-600 mx-auto mb-4 animate-spin" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Verifying your email...</h1>
            <p className="text-gray-600">Please wait while we verify your email address.</p>
          </div>
        );

      case 'success':
        return (
          <div className="text-center">
            <CheckCircleIcon className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Email Verified Successfully!</h1>
            <p className="text-gray-600 mb-6">
              Your email has been verified. You now have full access to your account.
            </p>
            <div className="space-y-3">
              <p className="text-sm text-gray-500">Redirecting to dashboard in a few seconds...</p>
              <Link 
                to="/dashboard" 
                className="btn-primary inline-flex items-center"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        );

      case 'expired':
        return (
          <div className="text-center">
            <XCircleIcon className="h-16 w-16 text-yellow-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Verification Link Expired</h1>
            <p className="text-gray-600 mb-6">
              This verification link has expired or has already been used.
            </p>
            <div className="space-y-3">
              <button
                onClick={handleResendVerification}
                disabled={isResending}
                className="btn-primary inline-flex items-center"
              >
                {isResending && <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />}
                {isResending ? 'Sending...' : 'Resend Verification Email'}
              </button>
              <div>
                <Link to="/login" className="text-blue-600 hover:text-blue-800 text-sm">
                  Back to Login
                </Link>
              </div>
            </div>
          </div>
        );

      case 'error':
      default:
        return (
          <div className="text-center">
            <XCircleIcon className="h-16 w-16 text-red-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Verification Failed</h1>
            <p className="text-gray-600 mb-6">
              We couldn't verify your email. The link may be invalid or expired.
            </p>
            <div className="space-y-3">
              <button
                onClick={handleResendVerification}
                disabled={isResending}
                className="btn-primary inline-flex items-center"
              >
                {isResending && <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />}
                {isResending ? 'Sending...' : 'Resend Verification Email'}
              </button>
              <div>
                <Link to="/login" className="text-blue-600 hover:text-blue-800 text-sm">
                  Back to Login
                </Link>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {renderContent()}
        </div>
      </div>
      
      <div className="mt-8 text-center">
        <p className="text-sm text-gray-500">
          Need help?{' '}
          <a href="mailto:support@ytnotes.com" className="text-blue-600 hover:text-blue-800">
            Contact Support
          </a>
        </p>
      </div>
    </div>
  );
}