// Settings (Nov 30): its own page from home, like Privacy, instead of a panel popping up over the menu. The
// in-match menu keeps the same sections (SettingRows.tsx).
import { useState } from 'react'
import type { Hand } from './recognition'
import { DRAW_HAND_KEY, loadDrawHand } from './settings'
import { HomeButton } from './HomeCorner'
import { BarSideSlab, DrawingZoomSlab, PushSlab, SignDelaySlab, SlabChoice, SlabSection, VolumeSlab } from './SettingRows'

const save = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* not saved: fine */
  }
}

export function SettingsPage({ onHome }: { onHome: () => void }) {
  const [draw, setDraw] = useState<Hand>(() => loadDrawHand())
  return (
    <main className="page info-page settings-page">
      <div className="info-top">
        <h1 className="logo">Settings</h1>
        <HomeButton onClick={onHome} />
      </div>
      <div className="settings-list">
        <SlabSection title="Controls">
          <SlabChoice
            label="Draw with"
            value={draw}
            options={[{ v: 'left', name: 'Left' }, { v: 'right', name: 'Right' }]}
            onChange={(n) => {
              setDraw(n)
              save(DRAW_HAND_KEY, n)
            }}
          />
          <PushSlab />
          <SignDelaySlab />
        </SlabSection>
        <SlabSection title="Display">
          <BarSideSlab />
          <DrawingZoomSlab />
        </SlabSection>
        <SlabSection title="Sound">
          <VolumeSlab />
        </SlabSection>
      </div>
    </main>
  )
}
