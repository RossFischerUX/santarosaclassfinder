import { useState } from 'react';
import { t } from '../../strings/index.js';
import { copyText } from '../../lib/copied.js';
import { useAnnounce } from '../Announcer.jsx';
import { CheckIcon } from '../Icons.jsx';

// "Share shortlist link": the phone's share sheet where there is one, else copy the link.
// The CRNs ride after the # (spec "Technical approach"), so they never reach the server.
export default function ShareButton({ url, termName }) {
  const [copied, setCopied] = useState(false);
  const announce = useAnnounce();

  const share = async () => {
    if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: t.shortlist.shareTitle(termName), url });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    if (await copyText(url)) {
      setCopied(true);
      announce(t.shortlist.shareAnnounce);
    }
  };

  return (
    <button type="button" className="button button--secondary share-button" onClick={share}>
      {copied ? <><CheckIcon />{t.shortlist.shareCopied}</> : t.shortlist.share}
    </button>
  );
}
