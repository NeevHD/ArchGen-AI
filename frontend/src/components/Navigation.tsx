"use client";

import React from 'react';
import Link from 'next/link';
import { Cloud, Zap, LayoutTemplate, LogOut } from 'lucide-react';
import { useAuth } from 'react-oidc-context';

export default function Navigation() {
  const auth = useAuth();

  const handleLogout = () => {
    auth.removeUser();
    // Redirect to Cognito logout endpoint to clear the session in the browser
    const clientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
    const logoutUri = process.env.NEXT_PUBLIC_APP_URL;
    const cognitoDomain = process.env.NEXT_PUBLIC_COGNITO_DOMAIN;
    
    if (cognitoDomain) {
      window.location.href = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${logoutUri}`;
    } else {
      window.location.href = "/";
    }
  };

  return (
    <nav className="flex gap-6 text-sm font-medium text-slate-400 items-center">
      <Link href="/" className="hover:text-slate-100 flex items-center gap-1 transition-colors"><Cloud size={16}/> Home</Link>
      <Link href="/generator" className="hover:text-slate-100 flex items-center gap-1 transition-colors"><Zap size={16}/> Generator</Link>
      <Link href="/architectures" className="hover:text-slate-100 flex items-center gap-1 transition-colors"><LayoutTemplate size={16}/> My Architectures</Link>
      <Link href="/compare" className="hover:text-slate-100 flex items-center gap-1 transition-colors"><LayoutTemplate size={16}/> Compare</Link>
      
      {auth.isLoading ? (
        <span className="text-slate-500 ml-4">Loading...</span>
      ) : auth.isAuthenticated ? (
        <div className="flex items-center gap-4 ml-4">
          <span className="text-slate-200 text-sm truncate max-w-[150px]" title={auth.user?.profile.email}>
            {auth.user?.profile.email}
          </span>
          <button 
            onClick={handleLogout}
            className="hover:text-red-400 flex items-center gap-1 transition-colors border border-slate-700 px-3 py-1 rounded-full text-slate-300"
          >
            <LogOut size={14}/> Logout
          </button>
        </div>
      ) : (
        <button 
          onClick={() => auth.signinRedirect()} 
          className="hover:text-slate-100 flex items-center gap-1 transition-colors ml-4 border border-slate-700 px-3 py-1 rounded-full text-slate-300"
        >
          <Zap size={14}/> Login
        </button>
      )}
    </nav>
  );
}
