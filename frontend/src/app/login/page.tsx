"use client";

import React, { useEffect } from 'react';
import { useAuth } from 'react-oidc-context';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (auth.isAuthenticated) {
      router.push('/');
    }
  }, [auth.isAuthenticated, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-full p-4 bg-slate-950">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-lg shadow-md p-8">
        <h1 className="text-2xl font-bold mb-6 text-center text-slate-100">Login to ArchGen AI</h1>
        {!process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID && (
          <div className="bg-yellow-900/50 border-l-4 border-yellow-500 text-yellow-200 p-4 mb-4" role="alert">
            <p className="font-bold">Notice</p>
            <p>Cloud persistence (Cognito) is not configured. Authentication is currently disabled.</p>
          </div>
        )}
        <div className="space-y-4">
          <button 
            onClick={() => auth.signinRedirect()} 
            disabled={auth.isLoading}
            className="w-full bg-blue-600 text-white p-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {auth.isLoading ? 'Loading...' : 'Sign In with Cognito'}
          </button>
        </div>
      </div>
    </div>
  );
}
