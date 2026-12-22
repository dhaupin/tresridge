/**
 * familyStatus.js - the family origins the status island reads, and the one
 * list the CSP is checked against.
 *
 * Every entry serves family-status@1 at the fixed path /status.json. The list
 * is data, not markup, because two things read it: the island (which fetches)
 * and the status battery (which proves web/public/_headers allows every fetch
 * target - a sibling added here and not to `connect-src` fails closed, in the
 * browser, as "Failed to fetch").
 *
 * This site is a member of its own list: the row it renders for itself is its
 * own served file, not a claim about itself.
 */
export const FAMILY_STATUS_ORIGINS = [
  'https://tresridge.creadev.org',
  'https://eyestruct.creadev.org',
  'https://poststruct.creadev.org',
  'https://packstruct.creadev.org',
  'https://crashtest.creadev.org',
  'https://govstruct.creadev.org',
  'https://monoforge.creadev.org',
  'https://gamestruct.creadev.org',
  'https://memstruct.creadev.org',
]

export default FAMILY_STATUS_ORIGINS

/**
 * The reader half of the contract, kept here rather than in the island so the
 * battery can drive the same functions the page renders with.
 *
 * `memberProblem` answers "can this file be read at all" - a sibling that
 * serves the dialect but not its `legs` array used to throw inside the render
 * and take the whole table down, which is the opposite of the rule that one bad
 * sibling degrades only its own row.
 */
export function memberProblem(data) {
  if (!data || typeof data !== 'object') return 'the file is not an object'
  if (data.schema !== 1 || data.contract !== 'family-status@1') {
    return `unsupported dialect${data.contract ? ` (${data.contract})` : ''}`
  }
  if (!Array.isArray(data.legs)) return 'legs is not an array'
  if (!Array.isArray(data.packs)) return 'packs is not an array'
  return null
}

// A leg with no verdict is unjudged, never a PASS: the reader does not fill in
// what the member did not say.
export function legLines(legs) {
  return legs.map((l) => {
    const leg = l && typeof l === 'object' ? l : {}
    const name = typeof leg.leg === 'string' && leg.leg ? leg.leg : 'unnamed leg'
    const cases = leg.cases === undefined ? '?' : leg.cases
    const verdict = typeof leg.verdict === 'string' && leg.verdict ? leg.verdict : 'unjudged'
    return `${name} ${cases} ${verdict}`
  })
}

export function packLine(packs) {
  const checks = packs.reduce((n, p) => n + ((p && p.cases) || 0), 0)
  const judged = packs.filter((p) => p && (p.verdict === 'PASS' || p.verdict === 'RED'))
  if (!judged.length) return `${packs.length} (${checks} checks)`
  const red = judged.filter((p) => p.verdict === 'RED')
  return `${packs.length} (${checks} checks) \u00b7 ${judged.length - red.length}/${judged.length} ${red.length ? `RED: ${red.map((p) => p.name).join(', ')}` : 'PASS'}`
}

// The member's own single boolean, as it is: true, false, or null when the file
// does not carry one. A file whose legs are all PASS can still say `ok: false`
// for a reason the legs do not carry, and a reader that drops the boolean shows
// that member as green.
export function okOf(data) {
  return data && typeof data.ok === 'boolean' ? data.ok : null
}
