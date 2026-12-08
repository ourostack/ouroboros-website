// The twin's Markdown side: the decision record your agent reads, as the file or as its last
// change in Git (src/data/desk.mjs). Both panels stay in the page, stacked in one grid cell, so
// switching never moves what is below.
import { CodeBlock } from '@/components/ouro/code-block/code-block'
import { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTab } from '@/components/ouro/tabs/tabs-parts'
import { decision, decisionDiff, decisionFile } from '../../data/desk.mjs'

export default function DecisionFile() {
  return (
    <TabsRoot defaultValue="file">
      <TabsList aria-label="The decision's file">
        <TabsTab value="file">File</TabsTab>
        <TabsTab value="change">Last change</TabsTab>
        <TabsIndicator />
      </TabsList>
      <div className="desk-twin-code">
        <TabsPanel value="file" keepMounted><CodeBlock code={decisionFile} title={decision.path} language="markdown" copy={false} wrap data-copy-exempt="a sample decision to read" /></TabsPanel>
        <TabsPanel value="change" keepMounted><CodeBlock code={decisionDiff} title="git log -p -1" language="ansi" copy={false} wrap data-copy-exempt="Git's output, to read" /></TabsPanel>
      </div>
    </TabsRoot>
  )
}
