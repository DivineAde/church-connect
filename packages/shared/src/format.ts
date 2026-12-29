/** Timestamps are stored in UTC and shown in the church's own time zone. */
export function formatDateTime(value: Date | string, timeZone = 'Africa/Lagos'): string {
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(value));
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
}
