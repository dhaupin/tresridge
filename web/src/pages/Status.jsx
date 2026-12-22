/**
 * pages/Status.jsx - the family status page. Same honest-data rule as the
 * family dialect: the island fetches the siblings' served /status.json at
 * load, no server, no guessed numbers. tresridge's own row is served from its
 * own generated /status.json, which this page also links.
 */
import usePageMeta from '../hooks/usePageMeta.js'

const SITE_URL = 'https://tresridge.creadev.org'
const RAW = 'https://github.com/dhaupin/tresridge/blob/main'

export default function Status() {
  usePageMeta({
    siteUrl: SITE_URL,
    path: '/status',
    title: 'Family status | tresridge',
    description:
      'The family-status@1 dialect: every struct-family member serves its verdicts at /status.json, generated on every web build, and reads the others with the same schema.',
  })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">one dialect, every member</p>
          <h1>
            The family, <span className="accent">one status.</span>
          </h1>
          <p className="lede">
            tresridge serves its own verdicts at <code>/status.json</code>, generated on every
            web build from committed sources: the conformance fixture linted by the real CLI,
            the committed refusal matrix, and the vocabulary gate. This page reads that file
            and the family&apos;s the way a fresh agent session would - no server, no numbers
            fresher than the commits. Refresh to re-read.
          </p>
          <div className="cta-row">
            <a className="btn btn-ghost" href="/status.json">/status.json</a>
            <a className="btn btn-ghost" href={`${RAW}/labs/refusal-matrix.tresridge.json`}>the matrix</a>
            <a className="btn btn-ghost" href="https://github.com/dhaupin/tresridge">See the repo</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>The family, one dialect</h2>
          <p className="sub">
            Every member serves the same status contract: one schema, one fixed path,
            source-derived numbers only.
          </p>
          <pre-island data-pre-island="family-status" data-pre-load="idle">
            <span className="island-loading">Reading the family&apos;s served status files...</span>
          </pre-island>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>What you are looking at</h2>
          <p className="sub">
            Each number is a receipt from a committed source, not a marketing claim.
          </p>
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">&#9679;</span>the fixture leg</h3>
              <p>
                The conformance fixture, linted by the same CLI you install. Zero violations
                and zero warnings is PASS; anything else turns the leg RED, and the leg is
                never written by hand.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>the matrix leg</h3>
              <p>
                The committed refusal matrix: one row per failure class, each verdict observed
                from a real lint run over materialized bytes. A row that disagrees with the
                lint turns the leg RED.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>the vocabulary leg</h3>
              <p>
                Fifteen refusal codes, each documented, implemented, and exercised. The gate
                refuses a code that exists in one place and not the others, so the vocabulary
                cannot drift silently.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>the ok column</h3>
              <p>
                Each file carries one boolean, true only when every row it serves is PASS. It
                has a column of its own, read as the member wrote it: a member whose legs all
                read PASS can still say false, and a file that carries no boolean reads
                &quot;not stated&quot; - never a guessed true.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">&#9679;</span>one bad sibling</h3>
              <p>
                A member not serving the dialect yet renders its own honest &quot;not
                serving&quot; row - never a guessed number, never a default PASS. One bad
                sibling degrades only its own row.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
