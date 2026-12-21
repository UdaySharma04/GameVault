import { getCurrentUser } from '@/lib/auth';
import { getCommunitySnapshot } from '@/lib/db/catalog';
import { CommunityClient } from '@/components/community-client';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Community' };

export default async function CommunityPage() {
  const user = await getCurrentUser();
  const { reviews, collections } = await getCommunitySnapshot(user?.id);
  return <CommunityClient initialReviews={reviews} initialCollections={collections} />;
}
