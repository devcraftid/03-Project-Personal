import { HubItem, HubMatchStatus } from '../types';

export interface HubMatchResult {
  matchStatus: HubMatchStatus;
  detectedHubCode: string | null;
}

/**
 * Checks whether a scanned bagging number contains a known Hub code.
 * - Matches hub codes separated by delimiters (e.g. "BAG-JKT-001", "JKT_02", "BDO 123")
 *   or prefix/suffix tokens like "JKT00123" / "00123BDO".
 * - If no hub code is detected in the bagging number (e.g. purely numeric),
 *   it is treated as matching the currently selected Hub.
 * - If the selected Hub code is present, it is a match; if only a different hub
 *   code is detected, it is flagged as mismatch so the outbound operator knows!
 */
export function evaluateBagHubMatch(
  bagNumber: string,
  selectedHubCode: string,
  hubs: HubItem[]
): HubMatchResult {
  const upper = bagNumber.trim().toUpperCase();
  const target = selectedHubCode.trim().toUpperCase();
  if (!upper) {
    return { matchStatus: 'match', detectedHubCode: null };
  }

  const allCodes = hubs.map((h) => h.code.toUpperCase()).filter(Boolean);

  // 1. Check token-delimited matches first (most reliable: BAG-BDO-01, BDO/001, etc.)
  const tokens = upper.split(/[^A-Z0-9]+/).filter(Boolean);
  const tokenMatchedCodes = allCodes.filter((code) => tokens.includes(code));

  if (tokenMatchedCodes.length > 0) {
    if (tokenMatchedCodes.includes(target)) {
      return { matchStatus: 'match', detectedHubCode: target };
    }
    return { matchStatus: 'mismatch', detectedHubCode: tokenMatchedCodes[0] };
  }

  // 2. Check prefix or glued codes like "BDO001234" or "BAGBDO01"
  // Sort longest codes first to avoid partial collisions
  const sortedCodes = [...allCodes].sort((a, b) => b.length - a.length);
  const prefixMatched = sortedCodes.filter((code) => upper.startsWith(code));
  if (prefixMatched.length > 0) {
    if (prefixMatched.includes(target)) {
      return { matchStatus: 'match', detectedHubCode: target };
    }
    return { matchStatus: 'mismatch', detectedHubCode: prefixMatched[0] };
  }

  // 3. Check boundary-like embedded uppercase hub codes (e.g. "BGJKT001" where JKT is surrounded by non-letters or known prefixes)
  const embeddedMatches = sortedCodes.filter((code) => {
    const regex = new RegExp(`(?:^|[^A-Z]|BAG|OUT)${code}(?:$|[^A-Z])`);
    return regex.test(upper);
  });

  if (embeddedMatches.length > 0) {
    if (embeddedMatches.includes(target)) {
      return { matchStatus: 'match', detectedHubCode: target };
    }
    return { matchStatus: 'mismatch', detectedHubCode: embeddedMatches[0] };
  }

  // 4. Pure numeric or custom bag code with no embedded hub code -> accepted under selected hub
  return { matchStatus: 'match', detectedHubCode: null };
}
