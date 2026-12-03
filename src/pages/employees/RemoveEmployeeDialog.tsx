import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button';
import ErrorMessage from '../../components/ui/ErrorMessage';

export type RemoveEmployeeDialogProps = {
  name: string;
  /** How many active subscriptions this person owns; they stay, without an owner. */
  activeSubscriptions: number;
  onDismiss: () => void;
  onConfirm: () => void | Promise<void>;
};

export default function RemoveEmployeeDialog({ name, activeSubscriptions, onDismiss, onConfirm }: RemoveEmployeeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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

  async function confirm() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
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
      <p className="rb-muted" id="rb-remove-consequence">
        {name} will be taken off your team.
        {activeSubscriptions > 0 && ` Their ${activeSubscriptions === 1 ? 'subscription stays' : `${activeSubscriptions} subscriptions stay`}, without an owner.`}
      </p>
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
