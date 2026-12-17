const amountFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format demo amounts consistently without converting their numeric values. */
export function formatCurrency(amount: number): string {
  return `${amountFormatter.format(amount)} MMK`;
}

const catalogFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

export function formatCatalogCurrency(amount: number): string {
  return 'MMK ' + catalogFormatter.format(amount)
}
