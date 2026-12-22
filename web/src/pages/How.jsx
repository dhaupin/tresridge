/**
 * pages/How.jsx - how a tree gets checked
 *
 * The prose lives once, in `web/src/shared/how.md`: this page renders it and
 * `coreforge sync` projects the same file into the docs lane.
 */
import { Link } from 'react-router-dom'
import usePageMeta from '../hooks/usePageMeta.js'
import site, { routeMeta } from '../site.js'
import Markdown from '../components/Markdown.jsx'
import source from '../shared/how.md?raw'

export default function How() {
  const meta = routeMeta('/how')
  usePageMeta({ siteUrl: site.url, path: '/how', title: meta.title, description: meta.description })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">how</p>
          <h1>
            Five steps, <span className="accent">one verdict.</span>
          </h1>
          <p className="lede">{meta.description}</p>
          <div className="cta-row">
            <Link className="btn btn-primary" to="/start">Adopt it</Link>
            <a className="btn btn-ghost" href="https://docs.creadev.org/tresridge/cli/">The CLI</a>
            <a className="btn btn-ghost" href="https://github.com/dhaupin/tresridge">See the repo</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <Markdown source={source} />
        </div>
      </section>
    </>
  )
}
