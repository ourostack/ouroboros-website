/*
  Dynamic Open Graph image endpoint.

  HOW IT WORKS:
  - This endpoint is the SINGLE source of OG image rendering for the site.
  - It reads from src/data/og.ts (the page metadata manifest) and renders
    one JPEG per entry at build time via getStaticPaths.
  - On every push to main, the deploy runs `astro build`, which calls
    getStaticPaths() once and pre-renders every card to dist/og/og-*.jpg.
  - The result: cards are always in sync with the latest copy in
    src/data/og.ts. Update copy in one place, push, done.
  - Manual regeneration scripts are NOT needed (and the old
    scripts/generate-og.ts has been removed).

  DESIGN (the storybook world, 2026-11-06):
  - The page's canonical storybook card scene (public/brand/storybook/og/<scene>.jpg,
    the same bytes the site serves, chosen in src/data/scenes.mjs) fills the card.
  - The title stands in the scene's own title zone (TITLE_ZONE): open sky or
    grass, picked by hand so it holds no character, or a solid title plate
    above the whole scene. Nothing is laid over the art: no scrim, no wash, no
    fade (Ari, 2026-11-08: no picture fades to nothing). Each glyph carries a
    faint paper glow, so the words read on the sky.
  - The optional tag as a tracked-out fang-red eyebrow; the product's mark
    and the "ouro" wordmark sit at the top, like a storybook's running head.
  - Satori draws the words on a transparent layer; sharp lays it over the scene
    and writes one JPEG. The scene itself is never re-drawn by hand.
*/
import type { APIRoute, GetStaticPaths } from 'astro'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pageOg, slugFor, routePathForSlug, ogSceneForRoute } from '../../data/og'
import { plateFrame, featureFrame } from '../../og/frames.mjs'

const fontsDir = join(process.cwd(), 'src/og/fonts')
const cormorantRegular = readFileSync(join(fontsDir, 'CormorantGaramond-Regular.ttf'))
const outfit = readFileSync(join(fontsDir, 'Outfit-Regular.ttf'))

// Light-theme tokens from src/styles/global.css (the warm Ouro palette).
const COLOR = {
  paper: '255, 250, 240',
  fang: '#A8352A',
  ink: '#1A2118',
} as const

const marksDir = join(process.cwd(), 'src/og/marks')
const markCache = new Map<string, string>()
function markSrc(mark: string): string {
  if (!markCache.has(mark)) {
    const png = readFileSync(join(marksDir, `${mark}.png`))
    markCache.set(mark, `data:image/png;base64,${png.toString('base64')}`)
  }
  return markCache.get(mark)!
}

const div = (style: Record<string, unknown>, children?: unknown) => ({ type: 'div', props: { style, children } })
const satoriOptions = {
  width: 1200,
  height: 630,
  fonts: [
    { name: 'Cormorant Garamond', data: cormorantRegular, weight: 400, style: 'normal' as const },
    { name: 'Outfit', data: outfit, weight: 400, style: 'normal' as const },
  ],
}

const sceneDir = join(process.cwd(), 'public/brand/storybook/og')

// Where the words may stand in each card scene: [x0, y0, x1, y1] in the 1200x630
// card (after any FRAME below), hand-picked on a 100px grid (taste review r2,
// re-picked in r5 so every title fits at the one TITLE_SIZE). Each zone is open
// sky, distant hills or open grass, and holds no character, post, vine or
// lantern, so the words never cover anything drawn.
const TITLE_ZONE: Record<string, [number, number, number, number]> = {
  // On its title plate, because the courtyard wall, lemon tree and lantern fill the top band (ourostack/.github#610).
  'apple-distribution-kit': [16, 30, 1194, 172],
  // On its title plate (180px tall, gold rule at its foot): the words centred in it.
  'butler': [16, 30, 1194, 172],
  'desk': [280, 6, 1194, 172],
  // The plate cards below set their words as the butler's does.
  'factory': [16, 30, 1194, 172],
  'flow-review': [16, 6, 760, 268],
  // On its title plate, because both friends' heads rise into the top band (ourostack/.github#606).
  'friends': [16, 30, 1194, 172],
  // The dovecote's art is a touch taller, so its plate is 150px.
  'friends-relay': [16, 14, 1194, 142],
  // On its title plate, because the cabin walls and window mullions fill the top band (ourostack/.github#605).
  'gatefold': [16, 30, 1194, 172],
  'agent-workbench': [16, 30, 1194, 172],
  // On their title plates, like the butler's (2026-11-14 essay heroes).
  'ax-trail-map': [16, 30, 1194, 172],
  'glue-unstuck': [16, 30, 1194, 172],
  'garden-line': [16, 30, 1194, 172],
  'homebrew-tap': [16, 30, 1194, 172],
  'chart-room': [16, 30, 1194, 172],
  'airship-line': [16, 30, 1194, 172],
  'airship-moored': [16, 30, 1194, 172],
  'butler-steady': [16, 30, 1194, 172],
  // On its title plate, like the butler's.
  'housesitter': [16, 30, 1194, 172],
  // On its title plate, because the archive reading room's bookcases and window fill the top band (ourostack/.github#610).
  'm365crawl': [16, 30, 1194, 172],
  // On its title plate, so the shopkeeper, stand, Ouro and harbour stay whole (ourostack/.github#605).
  'ouro-apps-site': [16, 30, 1194, 172],
  'ouro-hx': [640, 6, 1194, 316],
  // On its title plate, like the butler's.
  'ouro-md': [16, 30, 1194, 172],
  // On its title plate, so the carpenter, app-window frame and Ouro stay whole (ourostack/.github#610).
  'ouro-native-apple-app-shell': [16, 30, 1194, 172],
  'ouro-ui-apple': [16, 30, 1194, 172],
  'ouro-ui-core': [16, 30, 1194, 172],
  // On its title plate, because Ouro and the round brass vault door rise into the top band (ourostack/.github#605).
  'ouro-work': [16, 30, 1194, 172],
  // On its title plate, like the butler's.
  'ouro-workbench': [16, 30, 1194, 172],
  'ouroboros': [680, 6, 1194, 180],
  // On its title plate, like the butler's.
  'ouroboros-skills': [16, 30, 1194, 172],
  // On its title plate, because the shelter roof and signpost rise into the top band.
  'ouroboros-website': [16, 30, 1194, 172],
  'playwright-focus-proof': [16, 30, 1194, 172],
  // The open sky left of the balloon.
  'slugger-balloon': [16, 14, 420, 260],
  // In the 180px sky band above the highland terrace (ourostack/.github#601).
  'shepherd': [40, 12, 960, 176],
  // The airship and the workshop stand on their title plates (230px tall: the 3:1 art is shorter at card width), the words centred down it.
  'airship': [16, 60, 1194, 222],
  'workshop': [16, 60, 1194, 222],
}
// A card can be set in a different framing of the same canonical art. The
// art's bytes are only resized and cropped here, never repainted.
// Taste review r5 found three scenes whose cast is wider than any card-height
// window: the canonical card crop cut the robot's head (Ouro UI for Apple), Ouro's
// coil (the paint pots, since redrawn as the painter at the easel) and the person in the armchair (the focus proof). Those,
// and the scenes below, stand on a title plate: the whole header, scaled to the
// card's width, stands at the foot of the card at full strength, and above it
// is a solid cream plate with a thin gold rule (src/og/frames.mjs, plateFrame),
// so every character is whole and the title has a clean ground. A made-up sky
// would need the art to fade into it, and no picture fades.
type PlateFrame = { file: string; plate: true }
const FRAME: Record<string, { file: string; left: number; height?: number } | PlateFrame> = {
  // The redrawn stone courtyard and hilltop timber deck stand on title plates
  // so their casts, courtyard wall, lantern and oak app-window frame stay whole
  // (ourostack/.github#610).
  'apple-distribution-kit': { file: 'headers/apple-distribution-kit.webp', plate: true },
  'ouro-native-apple-app-shell': { file: 'headers/ouro-native-apple-app-shell.webp', plate: true },
  // The redrawn harbour quay, cabin window seat and stone mail hall stand on
  // title plates so their casts and architecture stay whole and the titles
  // never collide with cabin woodwork, shopfront eaves or the brass vault door
  // (ourostack/.github#605).
  'ouro-apps-site': { file: 'headers/ouro-apps-site.webp', plate: true },
  gatefold: { file: 'headers/gatefold.webp', plate: true },
  'ouro-work': { file: 'headers/ouro-work.webp', plate: true },
  'ouro-ui-apple': { file: 'headers/ouro-ui-apple.webp', plate: true },
  'ouro-ui-core': { file: 'headers/ouro-ui-core.webp', plate: true },
  'playwright-focus-proof': { file: 'headers/playwright-focus-proof.webp', plate: true },
  // The redrawn glass-walled hall, the dovecote and the hilltop workshop keep
  // their casts and roofs whole under a title plate (factory and
  // agent-workbench redrawn in ourostack/.github#608).
  factory: { file: 'headers/factory.webp', plate: true },
  'friends-relay': { file: 'headers/friends-relay.webp', plate: true },
  'agent-workbench': { file: 'headers/agent-workbench.webp', plate: true },
  // The essay heroes' casts run wider than a card-height window.
  'ax-trail-map': { file: 'headers/ax-trail-map.webp', plate: true },
  'glue-unstuck': { file: 'headers/glue-unstuck.webp', plate: true },
  'garden-line': { file: 'headers/garden-line.webp', plate: true },
  'homebrew-tap': { file: 'headers/homebrew-tap.webp', plate: true },
  'chart-room': { file: 'headers/chart-room.webp', plate: true },
  'airship-line': { file: 'headers/airship-line.webp', plate: true },
  'airship-moored': { file: 'headers/airship-moored.webp', plate: true },
  'butler-steady': { file: 'headers/butler-steady.webp', plate: true },
  // The open-sided shed's timber roof fills the top band
  // (ourostack/.github#607): the same plate.
  'ouro-workbench': { file: 'headers/ouro-workbench.webp', plate: true },
  // The butler's living-room wall and antenna rise into the top band, leaving
  // no open sky for a title (originally set on a title plate by Ari's r14
  // ruling, kept for the redrawn scene in ourostack/.github#606).
  butler: { file: 'headers/butler.webp', plate: true },
  // The sitter's antenna reaches near the top of the study frame
  // (ourostack/.github#606): the same plate.
  housesitter: { file: 'headers/housesitter.webp', plate: true },
  // Both friends' heads rise into the top band of the canal-side café scene
  // (ourostack/.github#606): the same plate.
  friends: { file: 'headers/friends.webp', plate: true },
  // The reading lectern's loose pages fly through the top-left sky, so its
  // old title zone set the words among them (render QA Q3): the same plate.
  'ouro-md': { file: 'headers/ouro-md.webp', plate: true },
  // The archive reading room's bookcases and window (ourostack/.github#610)
  // and the kitchen shelves fill the top band: the same plate.
  m365crawl: { file: 'headers/m365crawl.webp', plate: true },
  'ouroboros-skills': { file: 'headers/ouroboros-skills.webp', plate: true },
  // The redrawn mountain lookout's shelter eaves and oak signpost rise into the
  // top band of the scene (ourostack/.github#601): the same plate.
  'ouroboros-website': { file: 'headers/ouroboros-website.webp', plate: true },
  // The workshop's cast stands tall in the middle of its art: the glass
  // figure's head and Loop's antenna reach its very top, so the only sky for
  // a title sits beside them, too narrow: the same plate, so all three, Ouro
  // too, stay whole on the home card.
  workshop: { file: 'headers/workshop.webp', plate: true },
  // The airship's envelope fills the top of its art and its cast spans the
  // deck, so its only sky sits right of the bow, too narrow: the same plate.
  airship: { file: 'headers/airship.webp', plate: true },
}

// Inner padding inside a zone, and the running head (mark, wordmark, tag) above the title.
const INSET = 10
const HEAD = 34
const HEAD_GAP = 8
const CHAR_EM = 0.4 // Cormorant runs about 0.4em a character (measured on these cards)
// One type scale on every card (taste review r5): the title is always this size,
// and only the line count changes. A zone too small for it fails the build.
export const TITLE_SIZE = 46

// The feature card (src/data/og.ts, `feature`): for the few pages shared widely
// on their own, the title is set larger, because feeds show these cards at a
// third of their size. The plate takes the left of the card and the scene's
// cast stands beside it: `plateW` sets the plate's width, `height` scales the
// canonical header and `left` slides the window to its cast. Only the header
// is resized and cropped, never repainted.
export const FEATURE_TITLE_SIZE = 84
const FEATURE: Record<string, { file: string; plateW: number; height: number; left: number }> = {
  // The builder agent fitting the new agent's antenna on the bench, and Ouro beside them (ourostack/.github#608).
  'agent-workbench': { file: 'headers/agent-workbench.webp', plateW: 480, height: 630, left: 505 },
}

export const getStaticPaths: GetStaticPaths = () => {
  return Object.keys(pageOg).map((routePath) => ({
    params: { slug: slugFor(routePath) },
  }))
}

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug as string
  const routePath = routePathForSlug(slug)
  if (!routePath) return new Response('Not found', { status: 404 })

  const entry = pageOg[routePath]
  if (!entry) return new Response('Not found', { status: 404 })

  const { title, tag } = entry
  const mark = entry.mark ?? 'ouro'
  const scene = ogSceneForRoute(routePath)
  if (entry.feature) return featureCard({ title, tag, mark, scene, deck: entry.feature.deck })

  // The words stand in the scene's own title zone (TITLE_ZONE), never on a character.
  const zone = TITLE_ZONE[scene]
  if (!zone) throw new Error(`og: no title zone for scene ${scene}`)
  const colLeft = zone[0] + INSET
  const colTop = zone[1] + INSET
  const colWidth = zone[2] - zone[0] - INSET * 2
  // The tag rides beside the wordmark, or on its own line under it when the zone is narrow.
  const headWidth = HEAD + 12 + 56 + (tag ? 26 + tag.length * 16 * 0.86 : 0)
  const tagBelow = Boolean(tag) && headWidth > colWidth
  const headH = HEAD + (tagBelow ? 30 : 0)
  const titleRoom = zone[3] - zone[1] - INSET * 2 - headH - HEAD_GAP

  // Balanced lines broken only between words (so "to-do" stays whole), each
  // drawn on its own so none can wrap again. Take the fewest lines, up to five,
  // that fit the zone's width at TITLE_SIZE, and check they fit its height.
  const words = title.split(' ')
  const balance = (n: number): string[] => {
    if (n === 1) return [title]
    let best: string[] = [title]
    let bestCost = Infinity
    const go = (from: number, left: number, acc: string[]) => {
      if (left === 1) {
        const lines = [...acc, words.slice(from).join(' ')]
        const cost = Math.max(...lines.map((l) => l.length))
        if (cost < bestCost) { bestCost = cost; best = lines }
        return
      }
      for (let i = from + 1; i <= words.length - left + 1; i++) go(i, left - 1, [...acc, words.slice(from, i).join(' ')])
    }
    go(0, n, [])
    return best
  }
  const titleSize = TITLE_SIZE
  let lines: string[] | null = null
  for (let n = 1; n <= Math.min(5, words.length) && !lines; n++) {
    const candidate = balance(n)
    const longest = Math.max(...candidate.map((l) => l.length))
    if (longest * CHAR_EM * titleSize <= colWidth && n * titleSize * 1.04 <= titleRoom) lines = candidate
  }
  if (!lines) throw new Error(`og: "${title}" does not fit the ${scene} title zone at ${TITLE_SIZE}px`)

  const glow = `0 0 ${Math.round(titleSize * 0.28)}px rgba(${COLOR.paper}, 0.95)`

  const svg = await satori(
    div({
      width: '1200px',
      height: '630px',
      display: 'flex',
      position: 'relative',
      fontFamily: 'Outfit',
    }, [
      div({
        position: 'absolute',
        left: `${colLeft}px`,
        top: `${colTop}px`,
        width: `${colWidth}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
      }, [
        // Running head: mark, wordmark, tag
        div({ display: 'flex', alignItems: 'center', gap: '12px', height: `${HEAD}px` }, [
          { type: 'img', props: { src: markSrc(mark), width: HEAD, height: HEAD } },
          div({ display: 'flex', fontFamily: 'Cormorant Garamond', fontWeight: 400, fontSize: '30px', color: COLOR.ink, lineHeight: 1 }, 'ouro'),
          ...(tag && !tagBelow ? [
            div({ display: 'flex', width: '2px', height: '24px', background: 'rgba(26, 33, 24, 0.25)', marginLeft: '6px', marginRight: '6px' }),
            div({ display: 'flex', fontSize: '16px', letterSpacing: '0.2em', textTransform: 'uppercase', color: COLOR.fang }, tag),
          ] : []),
        ]),
        ...(tagBelow ? [div({ display: 'flex', marginTop: '8px', height: '22px', fontSize: '17px', letterSpacing: '0.18em', textTransform: 'uppercase', color: COLOR.fang, whiteSpace: 'nowrap' }, tag)] : []),
        div({
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          marginTop: `${HEAD_GAP}px`,
          fontFamily: 'Cormorant Garamond',
          fontWeight: 400,
          fontSize: `${titleSize}px`,
          lineHeight: 1.04,
          letterSpacing: '-0.01em',
          color: COLOR.ink,
          textShadow: glow,
        }, lines.map((line) => div({ display: 'flex', whiteSpace: 'nowrap' }, line))),
      ]),
    ]),
    satoriOptions
  )

  const wordsLayer = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  const frame = FRAME[scene]
  const framePath = frame ? join(process.cwd(), 'public/brand/storybook', frame.file) : ''
  const base = frame && 'plate' in frame
    ? (await plateFrame(framePath)).base
    : frame
    ? await sharp(join(process.cwd(), 'public/brand/storybook', frame.file)).resize({ height: frame.height ?? 630 }).extract({ left: frame.left, top: 0, width: 1200, height: 630 }).toBuffer()
    : join(sceneDir, `${scene}.jpg`)
  const jpeg = await sharp(base)
    .composite([{ input: Buffer.from(wordsLayer) }])
    .jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer()

  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg' },
  })
}

// The feature card: the running head, the tag as an eyebrow, the title in up to
// three balanced lines at FEATURE_TITLE_SIZE and the deck, all on the plate.
async function featureCard({ title, tag, mark, scene, deck }: { title: string; tag?: string; mark: string; scene: string; deck: string }): Promise<Response> {
  const frame = FEATURE[scene]
  if (!frame) throw new Error(`og: no feature frame for scene ${scene}`)
  const PAD = 52
  const colWidth = frame.plateW - PAD * 2
  const size = FEATURE_TITLE_SIZE
  const words = title.split(' ')
  let lines: string[] | null = null
  for (let n = 1; n <= Math.min(3, words.length) && !lines; n++) {
    // The fewest lines that fit, balanced, broken only between words.
    let best: string[] | null = null
    const go = (from: number, left: number, acc: string[]) => {
      if (left === 1) {
        const cand = [...acc, words.slice(from).join(' ')]
        if (!best || Math.max(...cand.map((l) => l.length)) < Math.max(...best.map((l) => l.length))) best = cand
        return
      }
      for (let i = from + 1; i <= words.length - left + 1; i++) go(i, left - 1, [...acc, words.slice(from, i).join(' ')])
    }
    go(0, n, [])
    if (best && Math.max(...(best as string[]).map((l) => l.length)) * CHAR_EM * size <= colWidth) lines = best
  }
  if (!lines) throw new Error(`og: "${title}" does not fit the feature plate at ${size}px`)
  if (deck.length > 90) throw new Error(`og: the feature deck "${deck}" runs past 90 characters`)

  const svg = await satori(
    div({ width: '1200px', height: '630px', display: 'flex', position: 'relative', fontFamily: 'Outfit' }, [
      div({
        position: 'absolute',
        left: `${PAD}px`,
        top: '0px',
        width: `${colWidth}px`,
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        paddingTop: '48px',
        paddingBottom: '52px',
      }, [
        div({ display: 'flex', alignItems: 'center', gap: '12px', height: `${HEAD}px` }, [
          { type: 'img', props: { src: markSrc(mark), width: HEAD, height: HEAD } },
          div({ display: 'flex', fontFamily: 'Cormorant Garamond', fontSize: '30px', color: COLOR.ink, lineHeight: 1 }, 'ouro'),
        ]),
        div({ display: 'flex', flexDirection: 'column' }, [
          ...(tag ? [div({ display: 'flex', fontSize: '20px', letterSpacing: '0.2em', textTransform: 'uppercase', color: COLOR.fang, marginBottom: '18px', whiteSpace: 'nowrap' }, tag)] : []),
          div({
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'Cormorant Garamond',
            fontSize: `${size}px`,
            lineHeight: 0.98,
            letterSpacing: '-0.015em',
            color: COLOR.ink,
          }, lines.map((line) => div({ display: 'flex', whiteSpace: 'nowrap' }, line))),
        ]),
        div({ display: 'flex', fontSize: '25px', lineHeight: 1.36, color: COLOR.ink, textWrap: 'balance' }, deck),
      ]),
    ]),
    satoriOptions
  )

  const wordsLayer = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  const { base } = await featureFrame(join(process.cwd(), 'public/brand/storybook', frame.file), frame)
  const jpeg = await sharp(base)
    .composite([{ input: Buffer.from(wordsLayer) }])
    .jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer()
  return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': 'image/jpeg' } })
}
