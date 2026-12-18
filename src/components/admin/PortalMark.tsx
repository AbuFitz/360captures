import Image from 'next/image';
/** Client name + "Management" for the sign-in cards. */
export function PortalMark() {
  return <div className="pmark"><Image src="/media/logo.webp" alt="360 Captures & Events" width={1176} height={873} priority style={{ height: 132, width: 'auto' }} /><span className="pmark-sub">Management portal</span></div>;
}
/** Small attribution used on the sign-in cards and in the rail. */
/** Logo for the rail and the phone top bar (artwork is made for dark backgrounds). */
export function PortalLogo({ height }: { height: number }) {
  return <Image src="/media/logo.webp" alt="360 Captures &amp; Events" width={1176} height={873} priority style={{ height, width: 'auto' }} />;
}
/** `dark` = use the white + light-green wordmark for dark backgrounds (welcome page, sidebar). */
export function PoweredBy({ light = false, dark = false }: { light?: boolean; dark?: boolean }) {
  return <div className={`poweredby${light ? ' light' : ''}${dark ? ' dk' : ''}`}><span>Portal by</span><Image src={dark ? '/brand/onesimplesite-dark.svg' : '/brand/onesimplesite.svg'} alt="OneSimpleSite" width={96} height={20} style={{ height: 14, width: 'auto' }} /></div>;
}
