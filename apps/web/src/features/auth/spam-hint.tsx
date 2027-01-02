/** Shown wherever we say an email is on its way. */
export function SpamHint() {
  return (
    <p className="rounded-control border border-line bg-surface p-3 text-sm leading-relaxed">
      <strong>Can’t see the email?</strong> Check your spam or junk folder. If it is there, mark it
      as “Not spam” so the next one reaches your inbox.
    </p>
  );
}
