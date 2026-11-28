import { TopBar } from './components/layout';
import { CursorProvider } from './cursor';
import { Chip, Etch, Hero, Lineage, Origins, Small } from './sections/PartOne';
import { Due, Leonardo, Lily, Mega, Milestones, Uno } from './sections/PartTwo';
import { Tree } from './sections/Tree';

/** The eleven chapters, in page order — used by the end-of-page index. */
const CHAPTERS: [string, string, string][] = [
  ['origins', 'A board named after a bar', '2005'],
  ['etch', 'Print it, iron it, etch it', '2005–08'],
  ['lineage', 'One silhouette, six boards', '2005–08'],
  ['chip', 'The black centipede', '2008'],
  ['small', 'Shrinking the board', '2008'],
  ['lilypad', 'A circuit you can sew', '2009'],
  ['uno', 'Uno', '2010'],
  ['mega', 'More of everything', '2011'],
  ['leonardo', 'Two chips become one', '2012'],
  ['due', 'Leaving home', '2012'],
  ['family', 'The whole family', '2013'],
];

export default function App() {
  return (
    <CursorProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <TopBar />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Origins />
        <Etch />
        <Lineage />
        <Chip />
        <Small />
        <Lily />
        <Milestones />
        <Uno />
        <Mega />
        <Leonardo />
        <Due />
        <Tree />

        <nav className="index" id="index" aria-labelledby="index-h">
          <h2 id="index-h">Index of chapters</h2>
          <ol>
            {CHAPTERS.map(([id, name, years]) => (
              <li key={id}>
                <a href={`#${id}`}>
                  <span className="nm">{name}</span>
                  <span className="yr">{years}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </main>
      <footer className="foot" data-cursor="-on-dark">
        <div className="foot-in">
          <p className="tag" data-cursor="-exclusion">
            <b>Special</b>
            <span>Board Field Guide</span>
          </p>
          <p>
            Adapted from “Evolution of Arduino”, a two-page chart in the <i>Make:</i> Special Board Field Guide. Text
            set in blue with a rule beside it is quoted from that chart.
          </p>
          <p>
            The 3D models are built from code, not scanned. Board outlines, connector positions, pin spacing and chip
            packages follow the real hardware; the placement of small parts and the copper routing are illustrative.
          </p>
          <div className="foot-end">
            <span>Arduino Roadmap</span>
            <span className="dot" aria-hidden="true">
              ·
            </span>
            <span>2005–2013</span>
            <a className="top-link" href="#top">
              Back to top ↑
            </a>
          </div>
        </div>
      </footer>
    </CursorProvider>
  );
}
