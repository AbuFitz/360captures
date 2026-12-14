import { IconWhatsApp } from './Icons';
import { SITE } from '@/lib/site';

/** Round button on every public page: opens a WhatsApp chat with the owner's number. */
export function WhatsAppButton() {
  return <a className="wa" href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Message us on WhatsApp"><IconWhatsApp /></a>;
}
