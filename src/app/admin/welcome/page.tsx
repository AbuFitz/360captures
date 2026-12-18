import { requireOwner } from '@/lib/auth';
import { asMember } from '@/lib/db';
import { settingsData } from '@/lib/queries';
import { completeSetup } from '../actions';
import { Flash } from '@/components/admin/bits';
import { PortalLogo, PoweredBy } from '@/components/admin/PortalMark';
import { WelcomeWizard } from './WelcomeWizard';
export const metadata = { title: 'Welcome', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Welcome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams; const m = await requireOwner();
  const d = await asMember(m.userId, ['owner'], settingsData);
  return (
    <div className="pt welcome"><div className="welcome-in">
      <div className="welcome-logo"><PortalLogo height={64} /></div>
      <Flash error={sp.error} />
      <WelcomeWizard action={completeSetup} name={m.display_name} hours={d.hours} />
      <PoweredBy dark />
    </div></div>
  );
}
