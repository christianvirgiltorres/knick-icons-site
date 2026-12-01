import type { Manifest } from "@/lib/manifest/schema";
import { formatDate } from "@/lib/format";
import styles from "./releases.module.css";

export function Releases({ m }: { m: Manifest }) {
  const shown = m.history.slice(0, 12);
  return (
    <section id="releases" className="section" aria-labelledby="releases-title">
      <div className="container">
        <p className="eyebrow">Releases</p>
        <h2 id="releases-title" className="section-title">
          What&apos;s shipped. <span className="tail">Read from the library&apos;s git history and GitHub releases on every sync.</span>
        </h2>

        <div className={styles.current} data-testid="current-release">
          <div>
            <p className={styles.label}>Current version</p>
            <p className={styles.version}>v{m.current.version}</p>
          </div>
          <div className={styles.currentMeta}>
            <span className={styles.badge}>{m.current.tagged ? "Tagged release" : "Untagged"}</span>
            <p>
              {m.current.tagged ? (
                <>Published {formatDate(m.current.date)}. <a href={m.current.releaseUrl ?? m.source.url} target="_blank" rel="noreferrer">Release notes</a></>
              ) : (
                <>Version from <a href={`${m.source.url}/blob/${m.source.commit}/package.json`} target="_blank" rel="noreferrer">package.json</a>; no git tag or GitHub release exists for it yet. Latest change {formatDate(m.current.date)}.</>
              )}
            </p>
          </div>
        </div>

        <div className={styles.cols}>
          <div>
            <h3 className={styles.h3}>Published releases</h3>
            {m.releases.length ? (
              <ol className={styles.list}>
                {m.releases.map((r) => (
                  <li key={r.tag}>
                    <details>
                      <summary><span className={styles.tag}>{r.tag}</span><span className={styles.date}>{formatDate(r.date)}</span></summary>
                      <p className={styles.notes}>{r.notes || "No release notes."}</p>
                      <a href={r.url} target="_blank" rel="noreferrer">View on GitHub</a>
                    </details>
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.emptyNote}>None yet. When a version is tagged in the library, it shows up here on the next sync.</p>
            )}
          </div>
          <div>
            <h3 className={styles.h3}>Changelog <span className={styles.count}>{m.history.length} commit{m.history.length === 1 ? "" : "s"}</span></h3>
            <ol className={styles.list} data-testid="changelog">
              {shown.map((c) => (
                <li key={c.hash} className={styles.commit}>
                  <a href={c.url} target="_blank" rel="noreferrer" className={styles.hash}>{c.short}</a>
                  <span className={styles.subject}>{c.subject}</span>
                  <time className={styles.date} dateTime={c.date}>{formatDate(c.date)}</time>
                </li>
              ))}
            </ol>
            {m.history.length > shown.length && (
              <a className={styles.all} href={`${m.source.url}/commits/main`} target="_blank" rel="noreferrer">All {m.history.length} commits on GitHub</a>
            )}
            <p className={styles.tz}>Dates in Manila time (UTC+8).</p>
          </div>
        </div>
      </div>
    </section>
  );
}
