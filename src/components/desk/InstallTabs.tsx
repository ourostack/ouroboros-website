// The hero's install line: one tab per host (src/data/desk.mjs). Each panel's words come from the
// page as a slot named for its host, so they are plain server HTML with the site's own Copy
// button. Every panel stays in the page, stacked in one grid cell, so switching hosts never moves
// the art below, and an agent reading the page sees every host's lines.
import type { ReactNode } from 'react'
import { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTab } from '@/components/ouro/tabs/tabs-parts'
import { installs } from '../../data/desk.mjs'

export default function InstallTabs(slots: Record<string, ReactNode>) {
  return (
    <TabsRoot defaultValue={installs[0].value} className="desk-install">
      <TabsList aria-label="Install Desk for">
        {installs.map((install) => (
          <TabsTab key={install.value} value={install.value}>{install.label}</TabsTab>
        ))}
        <TabsIndicator />
      </TabsList>
      <div className="desk-install-panels">
        {installs.map((install) => (
          <TabsPanel key={install.value} value={install.value} keepMounted>{slots[install.value]}</TabsPanel>
        ))}
      </div>
    </TabsRoot>
  )
}
