import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

export const GoogleCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();

  useEffect(() => {
    const code = searchParams.get('code') || searchParams.get('credential') || 'demo-google-token';
    const completeLogin = async () => {
      try {
        await loginWithGoogle(code);
      } finally {
        navigate('/', { replace: true });
      }
    };
    completeLogin();
  }, [searchParams, loginWithGoogle, navigate]);

  return (
    <main id="main-content" className="min-h-[50vh] flex flex-col items-center justify-center p-6">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-slate-600 mt-3 font-medium">Completing Google authentication...</p>
    </main>
  );
};
