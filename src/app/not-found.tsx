import Link from 'next/link';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 pt-24 text-center">
      <Compass className="h-10 w-10 text-[#D4A853]" />
      <p className="mt-4 font-mono text-xs uppercase tracking-[0.22em] text-[#6C7280]">
        404 · Not Found
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[#F2F3F5] sm:text-4xl">
        This entry isn&apos;t in the archive
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#A1A7B3]">
        The game, franchise, or page you requested may have moved or hasn&apos;t been indexed yet.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-xl bg-[#D4A853] px-5 py-2.5 text-sm font-semibold text-[#090A0C]"
        >
          Back Home
        </Link>
        <Link
          href="/discover"
          className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-medium text-[#F2F3F5]"
        >
          Search Archive
        </Link>
      </div>
    </div>
  );
}
