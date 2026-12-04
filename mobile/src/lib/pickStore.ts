// The design / colour theme chosen on the website's gallery screen, handed back to the document start screen.
export type Pick = { kind: 'design' | 'theme'; id: string; name: string; pro: boolean };
let last: Pick | null = null;
export function setPick(p: Pick) {
  last = p;
}
export function takePick(): Pick | null {
  const p = last;
  last = null;
  return p;
}
