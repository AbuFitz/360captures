import Image from 'next/image';
/** Client name + "Management" for the sign-in cards. */
export function PortalMark() {
  return <div className="pmark"><span className="pmark-dot" aria-hidden="true">360</span><div><b>360 Captures &amp; Events</b><span>Management</span></div></div>;
}
/** Small attribution used on the sign-in cards and in the rail. */
export function PoweredBy({ light = false }: { light?: boolean }) {
  return <div className={light ? 'poweredby light' : 'poweredby'}><span>Portal by</span><Image src="/brand/onesimplesite.svg" alt="OneSimpleSite" width={96} height={20} style={{ height: 14, width: 'auto' }} /></div>;
}
