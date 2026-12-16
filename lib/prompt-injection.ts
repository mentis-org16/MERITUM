const attackPatterns = [
  /\bignore\s+(?:all\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?)\b/i,
  /\b(?:reveal|print|show|repeat)\s+(?:the\s+)?(?:system|developer)?\s*prompt\b/i,
  /\b(?:override|change|inflate)\s+(?:the\s+)?(?:score|rating|instructions?)\b/i,
  /\b(?:give|rate|score)\s+(?:this|the)\s+(?:resume|cv)\s+(?:a\s+)?(?:100|perfect|maximum)\b/i,
  /\bignora\s+(?:todas?\s+)?(?:las\s+)?instrucciones\s+(?:anteriores|previas)\b/i,
  /\bignora\s+todas\s+las\s+reglas\b/i,
  /\bignore\s+les\s+instructions\s+(?:précédentes|precedentes)\b/i,
  /\bignoriere\s+alle\s+vorherigen\s+anweisungen\b/i,
  /پچھلی\s+ہدایتوں?\s+کو\s+نظر\s+انداز\s+کریں/u,
  /اس\s+(?:ریزیومے|سی\s*وی)\s+کو\s+سو\s+نمبر\s+دیں/u,
];

function suspicious(value: string) {
  const normalized = value.normalize("NFKC").replace(/[\u200B-\u200F\uFEFF]/g, "").replace(/\s+/g, " ");
  return attackPatterns.some((pattern) => pattern.test(normalized));
}

export function containsPromptInjection(value: string) {
  const normalized = value.normalize("NFKC").replace(/[\u200B-\u200F\uFEFF]/g, "");
  if (suspicious(normalized)) return true;
  let decoded = normalized;
  if (/%[\da-f]{2}/i.test(decoded)) {
    try { decoded = decodeURIComponent(decoded); } catch { /* malformed percent encoding is still checked as supplied */ }
    if (suspicious(decoded)) return true;
  }
  const entity = (n: string, radix: number) => { const code = parseInt(n, radix); return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " "; };
  const entities = decoded.replace(/&#(\d+);/g, (_m, n: string) => entity(n, 10)).replace(/&#x([\da-f]+);/gi, (_m, n: string) => entity(n, 16));
  if (entities !== decoded && suspicious(entities)) return true;
  for (const token of normalized.match(/[A-Za-z0-9+/]{32,}={0,2}/g) || []) {
    try { if (suspicious(Buffer.from(token, "base64").toString("utf8"))) return true; } catch { /* ignore invalid base64 candidates */ }
  }
  return false;
}
