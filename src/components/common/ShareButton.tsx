import { useEffect, useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';
import { copyText, shareLink } from '../../utils/share';

interface Props {
  title: string;
  text: string;
  /** Absolute URL to share. Evaluated on click so it always reflects the current page state. */
  getUrl: () => string;
  /** 'share' tries the native share sheet first; 'copy' only copies the link. */
  mode?: 'share' | 'copy';
  label?: string;
  className?: string;
}

export function ShareButton({ title, text, getUrl, mode = 'share', label, className = 'btn-ghost' }: Props) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'shared' | 'failed'>('idle');

  useEffect(() => {
    if (status === 'idle') return;
    const t = window.setTimeout(() => setStatus('idle'), 2200);
    return () => window.clearTimeout(t);
  }, [status]);

  const onClick = async () => {
    const url = getUrl();
    if (mode === 'copy') {
      setStatus((await copyText(url)) ? 'copied' : 'failed');
      return;
    }
    const r = await shareLink({ title, text, url });
    if (r !== 'failed') setStatus(r);
    else setStatus('idle');
  };

  const Icon = status === 'copied' || status === 'shared' ? Check : mode === 'copy' ? Link2 : Share2;
  const text2 =
    status === 'copied' ? 'Link copied' : status === 'shared' ? 'Shared' : status === 'failed' ? 'Copy failed' : label ?? (mode === 'copy' ? 'Copy link' : 'Share');

  return (
    <>
      <button type="button" className={className} onClick={onClick}>
        <Icon size={16} aria-hidden="true" />
        {text2}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {status === 'copied' ? 'Link copied to clipboard' : status === 'failed' ? 'Could not copy the link' : ''}
      </span>
    </>
  );
}
