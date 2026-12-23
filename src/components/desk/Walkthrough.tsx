// Desk's page, "What your agents can do on day one": three views of one sample desk in Ouro HX
// Tabs (src/data/desk.mjs). Every panel stays in the page, so an agent reading it sees all three,
// and the handoff's playback (DeskMedia, passed in as the `handoff` slot) keeps the script that
// plays it.
import { useState, type ReactNode } from 'react'
import { CodeBlock } from '@/components/ouro/code-block/code-block'
import { SegmentedControl } from '@/components/ouro/segmented-control/segmented-control'
import { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTab } from '@/components/ouro/tabs/tabs-parts'
import { board, crewAnswers, crewPeople, crewTree, pickup, signoff } from '../../data/desk.mjs'

const mdbasePack = 'https://github.com/ourostack/desk/tree/release/plugins/desk/templates/mdbase'
const link = 'text-scale underline underline-offset-4 decoration-scale/40 hover:text-glow hover:decoration-current hover:decoration-2 transition-colors'

const tasks = board.flatMap((column) => column.tasks)

function Board() {
  const [selected, setSelected] = useState('spoonjoy/recipe-import')
  const task = tasks.find((t) => t.id === selected) ?? tasks[0]
  return (
    <div className="desk-board-wrap">
    <figure className="desk-window product-media media-terminal">
      <div className="desk-window-bar"><span className="desk-window-title">my-desk</span><span className="desk-window-hint">Pick a card to open its file</span></div>
      <div className="desk-board" role="group" aria-label="Tasks by status">
        {board.map((column) => (
          <div key={column.status} className="desk-board-column" data-status={column.status}>
            <p className="desk-board-status">{column.label} <span className="desk-board-count">{column.tasks.length}</span></p>
            <ul className="desk-board-cards">
              {column.tasks.map((t) => (
                <li key={t.id} className="desk-card" data-selected={t.id === task.id || undefined}>
                  {/* The card's words stay outside the button, so the page's Markdown twin keeps them; the button covers the card. */}
                  <span className="desk-card-id">{t.id}</span>
                  <span className="desk-card-title">{t.heading}</span>
                  {t.next && <span className="desk-card-note">next: {t.next}</span>}
                  {t.blocker && <span className="desk-card-note" data-tone="blocked">blocker: {t.blocker}</span>}
                  <button type="button" className="desk-card-open" aria-label={`Open ${t.id}/task.md`} aria-pressed={t.id === task.id} onClick={() => setSelected(t.id)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </figure>
    <CodeBlock code={task.file} title={`${task.id}/task.md`} language="markdown" copy={false} wrap data-copy-exempt="a sample task card to read" />
    </div>
  )
}

function Crew() {
  const [person, setPerson] = useState(crewPeople[0])
  return (
    <div className="desk-crew">
      <figure className="desk-window product-media media-terminal">
        <div className="desk-window-bar"><span className="desk-window-title">team-desk</span></div>
        <div className="desk-crew-who">
          <SegmentedControl label="Whose agent?" items={crewPeople.map((p) => ({ value: p, label: p }))} value={person} onValueChange={setPerson} />
        </div>
        <ul className="desk-tree" aria-label={`What ${person}'s agents can do in the team's repository`}>
          {crewTree.map((row) => {
            const access = row.kind === 'shared' ? 'Pull request' : row.person === person ? 'Writes' : 'Reads'
            return (
              <li key={row.path} className="desk-tree-row" data-access={access.toLowerCase().replace(' ', '-')}>
                <code className="desk-tree-path">{row.path}</code>
                <span className="desk-tree-note">{row.note}</span>
                <span className="desk-tree-access">{access}</span>
              </li>
            )
          })}
        </ul>
      </figure>
      <dl className="desk-answers">
        {crewAnswers.map((a) => (
          <div key={a.ask} className="desk-answer">
            <dt>“{a.ask}”</dt>
            <dd><span className="desk-answer-kind">{a.kind}</span> {a.answer} <code className="desk-answer-from">{a.from}</code></dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function Walkthrough({ handoff }: { handoff?: ReactNode }) {
  return (
    <TabsRoot defaultValue="board" className="desk-views">
      <TabsList aria-label="What your agents can do">
        <TabsTab value="board">Board</TabsTab>
        <TabsTab value="handoff">Handoff</TabsTab>
        <TabsTab value="crew">Crew</TabsTab>
        <TabsIndicator />
      </TabsList>
      <TabsPanel value="board" keepMounted>
        <div className="desk-view">
          <div className="desk-view-text">
            <h3 className="heading-sub">A board made of files</h3>
            <p>Every task is a folder with a <code className="model-code">task.md</code> card, its status in the card’s frontmatter. Desk ships this board as an Obsidian Bases view, <a href={mdbasePack} className={link}>desk-board.base, with an mdbase schema</a> for the cards, so Obsidian draws it from the same files. Your agent asks <code className="model-code">desk_ready</code> for the same queue, ranked by what is ready to move.</p>
          </div>
          <Board />
        </div>
      </TabsPanel>
      <TabsPanel value="handoff" keepMounted>
        <div className="desk-view">
          <div className="desk-view-text">
            <h3 className="heading-sub">Start in one harness, finish in another</h3>
            <p>The agent picks up from the card, so it doesn’t matter which harness or machine you open next. One <code className="model-code">desk_context</code> call hands it the card, its track, and the lessons that apply, inside a token budget you set.</p>
          </div>
          <div className="desk-handoff">
            <div className="desk-handoff-play">{handoff}</div>
            <div className="desk-handoff-report">
              <CodeBlock code={pickup} title="What it reads first" copy={false} wrap data-copy-exempt="a sample tool call to read" />
              <CodeBlock code={signoff} title="How the job ends" copy={false} wrap data-copy-exempt="a sample report to read" />
            </div>
          </div>
        </div>
      </TabsPanel>
      <TabsPanel value="crew" keepMounted>
        <div className="desk-view">
          <div className="desk-view-text">
            <h3 className="heading-sub">One repository for a whole team</h3>
            <p>Everyone reads everything. Each person’s agents write only in that person’s desk, and changes to shared folders go through a pull request, so nobody’s work lands on top of someone else’s. When two agents update one card, Desk merges their changes field by field and turns back an update made from an out-of-date copy. Ask about the team and the answer says whose it is.</p>
          </div>
          <Crew />
        </div>
      </TabsPanel>
    </TabsRoot>
  )
}
