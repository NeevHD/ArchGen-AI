"use client";

import React from 'react';
import Link from 'next/link';
import { Cloud, Zap, LayoutTemplate, LogOut } from 'lucide-react';
import { useAuth } from 'react-oidc-context';

export default function Navigation() {
  const auth = useAuth();

  const handleLogout = async () => {
    const clientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
    const logoutUri =
      process.env.NEXT_PUBLIC_APP_URL ||
      window.location.origin;
    const cognitoDomain =
      process.env.NEXT_PUBLIC_COGNITO_DOMAIN?.replace(/\/+$/, '');

    try {
      await auth.removeUser();
    } catch (error) {
      console.error('Failed to clear the local login session:', error);
    }

    if (cognitoDomain && clientId) {
      const logoutUrl = new URL(`${cognitoDomain}/logout`);
      logoutUrl.searchParams.set('client_id', clientId);
      logoutUrl.searchParams.set('logout_uri', logoutUri);

      window.location.assign(logoutUrl.toString());
    } else {
      window.location.assign('/');
    }
  };

  const handleLogin = async () => {
    try {
      await auth.signinRedirect();
    } catch (error) {
      console.error('Unable to start sign-in:', error);
    }
  };

  return (
    <nav className="flex gap-6 text-sm font-medium text-slate-400 items-center">
      <Link
        href="/"
        className="hover:text-slate-100 flex items-center gap-1 transition-colors"
      >
        <Cloud size={16} /> Home
      </Link>

      <Link
        href="/generator"
        className="hover:text-slate-100 flex items-center gap-1 transition-colors"
      >
        <Zap size={16} /> Generator
      </Link>

      <Link
        href="/architectures"
        className="hover:text-slate-100 flex items-center gap-1 transition-colors"
      >
        <LayoutTemplate size={16} /> My Architectures
      </Link>

      <Link
        href="/compare"
        className="hover:text-slate-100 flex items-center gap-1 transition-colors"
      >
        <LayoutTemplate size={16} /> Compare
      </Link>

      {auth.isLoading ? (
        <span className="text-slate-500 ml-4">Loading...</span>
      ) : auth.isAuthenticated ? (
        <div className="flex items-center gap-4 ml-4">
          <span
            className="text-slate-200 text-sm truncate max-w-[150px]"
            title={auth.user?.profile.email as string | undefined}
          >
            {auth.user?.profile.email}
          </span>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="hover:text-red-400 flex items-center gap-1 transition-colors border border-slate-700 px-3 py-1 rounded-full text-slate-300"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void handleLogin()}
          className="hover:text-slate-100 flex items-center gap-1 transition-colors ml-4 border border-slate-700 px-3 py-1 rounded-full text-slate-300"
        >
          <Zap size={14} /> Login
        </button>
      )}
    </nav>
  );
}