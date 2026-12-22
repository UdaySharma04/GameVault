import type { Metadata } from 'next';
import { Inter, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import { getAuthMode, getCurrentUser } from '@/lib/auth';
import { AppProviders } from '@/components/providers';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { GameVaultIntro } from '@/components/gamevault-intro';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'GameVault — Every Game. One Universe.',
    template: '%s | GameVault',
  },
  description:
    'Discover the worlds you love. Explore 100+ verified video games, uncover legendary franchises, read reviews and more.',
  icons: {
    icon: '/gamevault-logo.png',
    shortcut: '/gamevault-logo.png',
    apple: '/gamevault-logo.png',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, mode] = await Promise.all([getCurrentUser(), Promise.resolve(getAuthMode())]);

  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#090A0C] text-[#F2F3F5] antialiased selection:bg-[#D4A853]/30 selection:text-[#F2F3F5]">
        <AppProviders initialUser={user} initialMode={mode}>
          <GameVaultIntro />
          <Navbar />
          <main className="min-h-[calc(100vh-4rem)]">{children}</main>
          <Footer mode={mode} />
        </AppProviders>
      </body>
    </html>
  );
}
