import { SettingsClient } from '@/components/settings-client';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Account Settings' };

export default function SettingsPage() {
  return <SettingsClient />;
}
