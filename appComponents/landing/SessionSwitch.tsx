import React, { Suspense } from 'react';
import { isSignedIn } from '@/lib/serverUtils';

type SessionSwitchProps = { signedIn: React.ReactNode; signedOut: React.ReactNode };

async function SessionContent({ signedIn, signedOut }: SessionSwitchProps) {
  return (await isSignedIn()) ? signedIn : signedOut;
}

/** Shows `signedIn` to signed-in users. The page stays prerendered with `signedOut`; only this part is dynamic. */
export default function SessionSwitch(props: SessionSwitchProps) {
  return (
    <Suspense fallback={props.signedOut}>
      <SessionContent {...props} />
    </Suspense>
  );
}
