import { useEffect, useState, type ReactNode } from 'react';
import { useT } from '@/i18n';

/** A button for what cannot be undone: the first touch asks, the second does it. `ask={false}` does it at once. */
export function Sure({ children, onSure, className, disabled, ask = true }: { children: ReactNode; onSure: () => void; className: string; disabled?: boolean; ask?: boolean }) {
  const t = useT().bleff;
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const timer = window.setTimeout(() => setArmed(false), 3500);
    return () => window.clearTimeout(timer);
  }, [armed]);
  const press = () => {
    if (!ask || armed) { setArmed(false); onSure(); } else setArmed(true);
  };
  return <button type="button" className={className} disabled={disabled} data-armed={armed} onClick={press}>{armed ? t.sure : children}</button>;
}
