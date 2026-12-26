// The sole owner-controlled contract/social configuration. Never populate with
// a third-party token or an unverified profile. A blank launch is intentional.
export const siteConfig = Object.freeze({
  contractAddress: "Hk9WqJGgnNytSTHR1D9fPVdTXKu2UNb53FU4BaVapump",
  ticker: "NFLY",
  // Optional absolute HTTPS link to the exact announced Solana CA on Pump.fun or Jupiter.
  buyUrl: "https://pump.fun/coin/Hk9WqJGgnNytSTHR1D9fPVdTXKu2UNb53FU4BaVapump?highlight_callout=f807c518-b069-415a-8136-56cd95073460    ",
  officialX: "https://x.com/NeuroFly_",
});

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function isSolanaAddress(value) {
  if (typeof value !== 'string' || value.length < 32 || value.length > 44) return false;
  let n = 0n;
  for (const c of value) {
    const digit = ALPHABET.indexOf(c);
    if (digit < 0) return false;
    n = n * 58n + BigInt(digit);
  }
  let bytes = 0;
  while (n > 0n) { n >>= 8n; bytes++; }
  const leading = value.match(/^1*/)[0].length;
  return leading + bytes === 32 && !/^1+$/.test(value);
}
export function officialProfile(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' && url.hostname === 'x.com' &&
      !url.username && !url.password && !url.port &&
      /^\/[A-Za-z0-9_]{1,15}\/?$/.test(url.pathname) && !url.search && !url.hash) return url.href;
  } catch { /* not announced or invalid */ }
  return null;
}
export function confirmedLaunch(config = siteConfig) {
  const ca = isSolanaAddress(config.contractAddress) ? config.contractAddress : null;
  let buyUrl = null;
  if (ca && config.buyUrl) {
    try {
      const url = new URL(config.buyUrl);
      const pump = url.hostname === 'pump.fun' && url.pathname === '/coin/' + ca;
      const jupiter = url.hostname === 'jup.ag' && url.pathname === '/swap/SOL-' + ca;
      if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
          !url.search && !url.hash && (pump || jupiter)) buyUrl = url.href;
    } catch { /* fail closed */ }
  }
  const ticker = ca && typeof config.ticker === 'string' && /^[A-Z0-9]{1,12}$/.test(config.ticker) ? '$' + config.ticker : null;
  return { ca, buyUrl, ticker, officialX: officialProfile(config.officialX) };
}
