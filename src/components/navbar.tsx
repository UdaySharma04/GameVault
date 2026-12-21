'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Menu,
  X,
  User,
  LogOut,
  Bookmark,
  ChevronDown,
  FolderOpen,
  Settings,
  Shield,
} from 'lucide-react';
import { useAuth } from '@/components/providers';
import { GlobalSearch } from '@/components/global-search';
import { AuthModal } from '@/components/auth-modal';
import { BrandLogo } from '@/components/brand-logo';
import { cn } from '@/lib/utils';

const LANDING_NAV = [
  { href: '/discover', label: 'Explore' },
  { href: '/games', label: 'Discover' },
  { href: '/franchises', label: 'Franchises' },
  { href: '/community', label: 'Community' },
  { href: '/#why-gamevault', label: 'About' },
];

const APP_NAV = [
  { href: '/discover', label: 'Explore' },
  { href: '/games', label: 'Games' },
  { href: '/genres', label: 'Genres' },
  { href: '/platforms', label: 'Platforms' },
  { href: '/franchises', label: 'Franchises' },
  { href: '/community', label: 'Community' },
  { href: '/library', label: 'My Library' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, authMode } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isLanding = pathname === '/';
  const navItems = isLanding ? LANDING_NAV : APP_NAV;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href.includes('#')
      ? false
      : href === '/'
        ? pathname === '/'
        : pathname === href || pathname.startsWith(`${href}/`);

  const handleSignOut = async () => {
    setProfileOpen(false);
    await logout();
    router.push('/');
    router.refresh();
  };

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-300',
          scrolled
            ? 'border-b border-white/8 bg-[#090A0C]/90 backdrop-blur-xl'
            : 'border-b border-transparent bg-gradient-to-b from-[#090A0C]/90 via-[#090A0C]/45 to-transparent'
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" />

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors',
                    active ? 'text-[#F2F3F5]' : 'text-[#9CA3AF] hover:text-[#F2F3F5]'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-0 rounded-lg bg-white/[0.08] ring-1 ring-white/[0.08]"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-[#A1A7B3] transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-[#F2F3F5]"
              aria-label="Open global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden text-[13px] sm:inline">Search</span>
              <kbd className="hidden rounded border border-white/12 bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-[#6C7280] md:inline">
                ⌘K
              </kbd>
            </button>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-sm text-[#F2F3F5] transition-colors hover:bg-white/[0.08]"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      className="h-6 w-6 rounded-md object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#D4A853]/20 font-mono text-xs font-semibold text-[#D4A853]">
                      {user.displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate text-[13px] font-medium sm:inline">
                    {user.displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#6C7280]" />
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-white/10 bg-[#12151A] p-1.5 shadow-2xl shadow-black/70"
                    >
                      <div className="border-b border-white/8 px-3 py-2.5">
                        <p className="truncate text-sm font-medium text-[#F2F3F5]">
                          {user.displayName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-[#6C7280]">
                          @{user.username}
                          {user.role === 'admin' ? ' · Admin' : ''}
                        </p>
                      </div>
                      <Link
                        href={`/profile/${user.username}`}
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#A1A7B3] transition-colors hover:bg-white/5 hover:text-[#F2F3F5]"
                      >
                        <User className="h-4 w-4 text-[#D4A853]" />
                        My Profile
                      </Link>
                      <Link
                        href="/library"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#A1A7B3] transition-colors hover:bg-white/5 hover:text-[#F2F3F5]"
                      >
                        <Bookmark className="h-4 w-4 text-[#D4A853]" />
                        My Library
                      </Link>
                      <Link
                        href="/library?tab=collections"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#A1A7B3] transition-colors hover:bg-white/5 hover:text-[#F2F3F5]"
                      >
                        <FolderOpen className="h-4 w-4 text-[#D4A853]" />
                        My Collections
                      </Link>
                      <Link
                        href="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#A1A7B3] transition-colors hover:bg-white/5 hover:text-[#F2F3F5]"
                      >
                        <Settings className="h-4 w-4 text-[#8C93A1]" />
                        Account Settings
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          href="/admin"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#D4A853] transition-colors hover:bg-[#D4A853]/10"
                        >
                          <Shield className="h-4 w-4" />
                          Admin Console
                        </Link>
                      )}
                      <div className="my-1 border-t border-white/8" />
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#C96A6A] transition-colors hover:bg-[#C96A6A]/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="rounded-xl px-3 py-1.5 text-[13px] font-medium text-[#A1A7B3] transition-colors hover:text-[#F2F3F5]"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="rounded-xl bg-[#F2F3F5] px-3.5 py-1.5 text-[13px] font-semibold text-[#090A0C] transition-colors hover:bg-[#D4A853]"
                >
                  Sign Up
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-xl border border-white/10 p-2 text-[#A1A7B3] transition-colors hover:bg-white/5 hover:text-[#F2F3F5] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden border-t border-white/8 bg-[#090A0C]/98 backdrop-blur-xl lg:hidden"
            >
              <nav className="mx-auto grid max-w-[1440px] grid-cols-2 gap-1.5 p-4 sm:grid-cols-4">
                {APP_NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActive(item.href)
                        ? 'bg-white/10 text-[#D4A853]'
                        : 'text-[#A1A7B3] hover:bg-white/5 hover:text-[#F2F3F5]'
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              {!user && (
                <div className="flex items-center gap-2 border-t border-white/8 px-4 py-3 sm:hidden">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-xl border border-white/12 py-2 text-center text-sm font-medium text-[#F2F3F5]"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-xl bg-[#D4A853] py-2 text-center text-sm font-semibold text-[#090A0C]"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
              {authMode === 'local' && (
                <div className="border-t border-white/6 px-4 py-2 text-center font-mono text-[10px] text-[#6C7280]">
                  <User className="mr-1 inline h-3 w-3" />
                  Development Mode · Verified Steam data + local persistence
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AuthModal />
    </>
  );
}
