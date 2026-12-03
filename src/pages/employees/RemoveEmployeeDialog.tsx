import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button';
import ErrorMessage from '../../components/ui/ErrorMessage';

export type RemoveEmployeeDialogProps = {
  name: string;
  /** How many active subscriptions this person owns. */
  activeSubscriptions: number;
  /** Their active subscriptions' monthly total, formatted (e.g. "€129.00"). */
  monthlyCost?: string;
  onDismiss: () => void;
  /** cancelSubscriptions: also cancel their active subscriptions (ticked by default). */
  onConfirm: (options: { cancelSubscriptions: boolean }) => void | Promise<void>;
};

export default function RemoveEmployeeDialog({ name, activeSubscriptions, monthlyCost, onDismiss, onConfirm }:
  RemoveEmployeeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Someone leaving usually means their tools stop too, so cancelling is the default.
  const [cancelSubscriptions, setCancelSubscriptions] = useState(true);
  useEffect(() => {
    const dialog = dialogRef.current!;
    const previouslyFocused = document.activeElement;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[data-initial-focus]')?.focus();
    return () => {
      dialog.close();
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, []);

  const hasSubscriptions = activeSubscriptions > 0;
  const them = activeSubscriptions === 1 ? 'subscription' : `${activeSubscriptions} subscriptions`;
  const consequence = !hasSubscriptions ? ''
    : cancelSubscriptions
      ? ` Their ${them} will be cancelled${monthlyCost ? `, saving ${monthlyCost}/month` : ''}.`
      : ` Their ${them} ${activeSubscriptions === 1 ? 'stays' : 'stay'} active, without an owner, and you keep paying for ${activeSubscriptions === 1 ? 'it' : 'them'}.`;

  async function confirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await onConfirm({ cancelSubscriptions: hasSubscriptions && cancelSubscriptions });
    } catch {
      setError(`${name} could not be removed. Please try again.`);
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <dialog ref={dialogRef} className="rb-cancel-dialog" aria-labelledby="rb-remove-title"
      aria-describedby="rb-remove-consequence" aria-busy={busy}
      onCancel={event => { event.preventDefault(); if (!inFlight.current) onDismiss(); }}>
      <div className="rb-sheet-handle" aria-hidden="true" />
      <h2 id="rb-remove-title">Remove {name}?</h2>
      <p className="rb-muted" id="rb-remove-consequence" aria-live="polite">
        {name} will be taken off your team.{consequence}
      </p>
      {hasSubscriptions && (
        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-md border border-line p-3 text-small">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[theme(colors.brand.DEFAULT)]"
            checked={cancelSubscriptions} disabled={busy}
            onChange={event => setCancelSubscriptions(event.target.checked)} />
          <span>
            <span className="block font-semibold">
              Also cancel their {them}{monthlyCost ? ` (${monthlyCost}/month)` : ''}
            </span>
            <span className="rb-muted block">Untick to keep {activeSubscriptions === 1 ? 'it' : 'them'}, for example to hand over to someone else.</span>
          </span>
        </label>
      )}
      {error && <ErrorMessage message={error} />}
      <Button variant="danger" className="rb-full-width" disabled={busy} onClick={confirm}>
        {busy ? 'Removing…' : 'Remove employee'}
      </Button>
      <Button variant="secondary" className="rb-full-width" disabled={busy} data-initial-focus onClick={onDismiss}>
        Go back
      </Button>
    </dialog>
  );
}
