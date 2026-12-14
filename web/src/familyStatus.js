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
