export function buildAccountReturnTo(returnTo: string): string {
  return new URL(returnTo, window.location.origin).toString();
}
