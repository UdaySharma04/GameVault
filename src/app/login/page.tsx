import { Suspense } from 'react';
import { LoginClient } from '@/components/login-client';

export const metadata = { title: 'Sign In' };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#090A0C]" />}>
      <LoginClient />
    </Suspense>
  );
}
