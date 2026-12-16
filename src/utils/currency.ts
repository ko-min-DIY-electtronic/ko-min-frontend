const amountFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format demo amounts consistently without converting their numeric values. */
export function formatCurrency(amount: number): string {
  return `${amountFormatter.format(amount)} MMK`;
}
