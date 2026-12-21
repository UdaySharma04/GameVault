import { LibraryClient } from '@/components/library-client';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My Library' };

export default function LibraryPage() {
  return <LibraryClient />;
}
