"use client";

import React from 'react';
import { AuthProvider as OIDCAuthProvider } from "react-oidc-context";
import { User } from "oidc-client-ts";

export const cognitoAuthConfig = {
  authority: process.env.NEXT_PUBLIC_COGNITO_ISSUER || "https://cognito-idp.eu-north-1.amazonaws.com/eu-north-1_hVxEOsWJf",
  client_id: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || "443nahnbpb2qtk6buce6bhcajn",
  redirect_uri: process.env.NEXT_PUBLIC_APP_URL || "https://d21eyvnboypzo6.cloudfront.net",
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
