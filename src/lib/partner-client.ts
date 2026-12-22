// Which partner (if any) brought this visitor, as seen in the browser.
// Strict rule: a partner only gets the credit while the visitor arrived through the partner's link.
// If someone opens the site any other way (typing the address, Google, WhatsApp of the main link...),
// the partner tag is cleared, so the sale belongs to the owner. Typing the promo code still works.
import { AFFILIATES, REF_COOKIE, isAffiliate } from "./affiliates-config";

let checked = false;

function clearIfNotFromPartnerLink() {
  if (checked) return;
  checked = true;
  try {
    const fromLink = new URLSearchParams(window.location.search).get("ref");
    if (fromLink && isAffiliate(fromLink)) return; // just came through the partner's link
    const ref = document.referrer ? new URL(document.referrer).host : "";
    if (ref === window.location.host) return; // moving between pages of our own site
    document.cookie = `${REF_COOKIE}=; path=/; max-age=0; samesite=lax`;
  } catch {}
}

export function currentPartner(): string | undefined {
  clearIfNotFromPartnerLink();
  const code = document.cookie.match(new RegExp(`(?:^|;\\s*)${REF_COOKIE}=([a-z0-9]+)`))?.[1];
  return isAffiliate(code) ? code : undefined;
}

export const partnerInfo = (code: string | undefined) => (code ? AFFILIATES[code] : undefined);
