/* Pictures that can't be fetched: a cover, a camera, a person. The card draws what it would have drawn without a picture
   and asks for the picture again by itself, so it comes back when the server does. A new picture for something whose last one
   failed is fetched before it is shown, so a camera that is down doesn't blink every time its address changes. */

interface Host { isConnected: boolean; requestUpdate(): void }
interface Bad { owner: string; tries: number; timer?: ReturnType<typeof setTimeout>; hosts: Set<Host> }

const bad = new Map<string, Bad>();
/** 10 s, 20 s, 40 s ... up to five minutes between the tries */
const wait = (tries: number) => Math.min(300, 5 * 2 ** tries) * 1000;

const drop = (url: string) => { clearTimeout(bad.get(url)?.timer); bad.delete(url); };
const redraw = (b: Bad) => { const l = [...b.hosts].filter((h) => h.isConnected); b.hosts.clear(); for (const h of l) h.requestUpdate(); };

function ask(url: string) {
  const b = bad.get(url);
  if (!b) return;
  // nobody shows it any longer. If it is shown again it is simply tried again
  if (![...b.hosts].some((h) => h.isConnected)) return drop(url);
  const i = new Image();
  i.onload = () => { if (bad.get(url) === b) { for (const [u, x] of bad) if (x.owner === b.owner && u !== url) { for (const h of x.hosts) b.hosts.add(h); drop(u); } drop(url); redraw(b); } };
  // those that still show it come back when they are drawn again
  i.onerror = () => { if (bad.get(url) !== b) return; b.tries++; plan(url, b); redraw(b); };
  i.src = url;
}
function plan(url: string, b: Bad) { clearTimeout(b.timer); b.timer = setTimeout(() => ask(url), wait(b.tries)); }

/** the picture could not be fetched */
export function pictureFailed(url: string, owner: string, host: Host) {
  let b = bad.get(url);
  if (!b) { b = { owner, tries: 1, hosts: new Set() }; bad.set(url, b); plan(url, b); }
  b.hosts.add(host);
  host.requestUpdate();
}

/** the address, or nothing while the picture can't be fetched. owner: what the picture is of */
export function pictureOf(url: string | undefined, owner: string, host: Host): string | undefined {
  if (!url) return undefined;
  let b = bad.get(url);
  if (!b) {
    if (![...bad.values()].some((x) => x.owner === owner)) return url;
    b = { owner, tries: 0, hosts: new Set() };
    bad.set(url, b); b.hosts.add(host); ask(url);
  }
  b.hosts.add(host);
  return undefined;
}
