export function getKbzpayWebViewOpener(): ((url: string) => void) | undefined {
  const open = (window as Window & { kominOpenKbzpay?: (url: string) => void }).kominOpenKbzpay
  return typeof open === 'function' ? open : undefined
}
