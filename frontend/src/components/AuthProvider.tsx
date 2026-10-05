"use client";

import React from 'react';
import { AuthProvider as OIDCAuthProvider } from "react-oidc-context";
import { User } from "oidc-client-ts";

export const cognitoAuthConfig = {
  authority: process.env.NEXT_PUBLIC_COGNITO_ISSUER || "",
  client_id: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || "",
  redirect_uri: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  response_type: "code",
  scope: "email openid",
  onSigninCallback: (_user: User | void): void => {
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );
  }
};

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <OIDCAuthProvider {...cognitoAuthConfig}>
      {children}
    </OIDCAuthProvider>
  );
}
