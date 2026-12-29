// The brand world (Ari, 2026-11-06): frosted glass, brass and oak scenes with
// Ouro and each product's characters. The art lives in
// ourostack/.github brand/ and is copied here byte for byte by
// scripts/sync-storybook.mjs into public/brand/storybook/. Never re-encode it.
//
// This file is the one map of which scene each page opens on (`hero`) and
// which scene its share card is set in (`og`, defaulting to the hero).
// Layout.astro reads `sceneFor()`; src/data/og.ts reads `ogSceneFor()`.

// What each scene shows, for alt text. Concrete, and a touch whimsical.
export const scenes = {
  ourostack: 'At dawn on a meadow hillside, two faceless glass friends wrapped in plaid throws, each holding it closed with a mustard mitten, sit on a picnic blanket while a small jade agent pours tea into a mug on the blanket and an amber agent lifts a loaf from the hamper; Ouro, cat-sized, dozes on a folded quilt.',
  'ourostack-dark': 'The same picnic at night on the meadow hillside: two faceless glass friends wrapped in plaid throws sit on the blanket while a small jade agent pours tea and an amber agent lifts a loaf from the hamper, and Ouro, cat-sized, dozes on a folded quilt.',
  'ouro-apps-site': 'On a sunny harbour quay outside an oak shopfront beside a lighthouse, a translucent coral-glass shopkeeper agent sets glass bell jars of little workshop tools on an oak stand, while Ouro, a small emerald-glass snake, rests on the stand.',
  'ouro-apps-site-dark': 'On the same harbour quay at night, the shop windows, wall lantern, lighthouse lamp, and glowing glass figures shine warm over the oak stand of bell jars as the coral-glass shopkeeper agent tends the tools and Ouro rests on the stand.',
  desk: 'A small periwinkle glass robot in a slate apron rests its mittens on an open box of blank index cards at a low oak desk in a bright studio of oak drawers, while Ouro, a small green snake, naps on a stack of grey folders under a white desk lamp beside a window over a calm harbour.',
  'desk-dark': 'The same studio at night: the desk lamp glows over Ouro, a small green snake asleep on the folders, and the robot at its card box, and the harbour beyond the window lies dark under a navy sky.',
  'ouro-md': 'A faceless clear-glass person in a cream sweater sits in a pale-oak lounge chair in a sunlit glass garden pavilion among birches, reading a page, while a small lilac robot holds up the next pages and Ouro, a small green snake, naps coiled on a cushion on the low bench.',
  'ouro-md-dark': 'In the evening, a faceless clear-glass person in a cream sweater sits under a lit arcing floor lamp in a pale-oak lounge chair in a glass garden pavilion, with deep blue dusk among the birches beyond, reading a page, while a small lilac robot holds up the next pages and Ouro, a small green snake, naps coiled on a cushion on the low bench.',
  'ouro-hx': 'On a log-cabin deck above misty forested mountains and a lake in golden light, a faceless glass figure in a navy jacket and a coral robot in an apron, standing on a crate, look down at brass instruments and a glowing glass push button on a wooden table, as Ouro, a small green snake, smiles from a folded towel.',
  'ouro-hx-dark': 'The same cabin deck at night under a full moon: the faceless figure and the coral robot, its eyes glowing, look down at a softly glowing glass push button, slider and dial on the table, while Ouro, the green snake, coils on a folded towel above a moonlit lake and misty hills.',
  butler: 'In a calm living room, a translucent slate-glass butler agent in a charcoal waistcoat and bow tie dusts a graphite home server on an oak sideboard while Ouro, a small emerald-glass snake, rests beside it.',
  'butler-dark': 'In the same calm living room at night, a glowing white globe table lamp warms the oak sideboard and moonlight touches the window as the translucent slate-glass butler agent in a charcoal waistcoat and bow tie dusts the graphite home server and Ouro rests beside it.',
  housesitter: 'On an oak desk, a translucent sky-blue glass agent in a mustard cardigan rests a mitten on a grey KVM box beside a Mac mini and a cup of tea, while Ouro sits on the other side.',
  'housesitter-dark': 'At the same oak desk at night, a brass desk lamp glows warm over the translucent sky-blue glass agent in a mustard cardigan, its cup of tea, and the grey KVM box beside the Mac mini, while Ouro keeps watch on the other side against the dark moonlit window.',
  ouroboros: 'At sunrise outside a modern beach house with a glass door, a faceless frosted-glass figure stands with both hands in its cardigan pockets, a small sea-blue robot with a backpack and a coral scarf rests a mitten on a post, and Ouro, a small green snake, rests on the step.',
  'ouroboros-dark': 'By moonlight outside the same beach house, a wall lamp glows beside the glass door and the doorway shines warm, while the faceless frosted-glass figure stands with its hands in its pockets, the small sea-blue robot rests a mitten on a post, and Ouro, a small green snake, rests on the step.',
  shepherd: 'On a sunlit highland stone terrace, a small frosted-glass shepherd agent in a knit vest guides three round glass lantern-bots (amber, jade, and cream-gold) along a stone garden path with an oak crook and hanging lantern, while Ouro, a small emerald-glass snake, watches from the dry-stone wall.',
  'shepherd-dark': 'On the same highland stone terrace at night under moonlight, the lit lantern on the oak crook and the three round glass lantern-bots shine warm along the stone path as the frosted-glass shepherd agent guides them past Ouro watching from the dry-stone wall.',
  friends: 'At a quiet canal-side café table under soft overcast light, two faceless frosted-glass friends sit while their small amber and sky-blue translucent glass agents clasp mittens beside the table and Ouro rests on the table between them.',
  'friends-dark': 'At the same canal-side café table at night under moonlight, a lit brass tabletop lantern and far-bank windows glow warm over the two faceless frosted-glass friends, their amber and sky-blue translucent glass agents clasping mittens beside the table and Ouro resting between them.',
  'friends-relay': 'Two small robots meet in the middle of a modern timber footbridge over a calm city canal in the morning and pass a sealed envelope from one to the other, while Ouro, a small green snake in a postman’s cap, watches from the deck.',
  factory: 'In a glass-walled hall on a soft overcast morning, a sea-blue glass agent in a navy cap clicks a brass stopwatch as a crate rolls up to a brass gauge on a roller conveyor, while Ouro, a small emerald-glass snake, watches from a crate.',
  'factory-dark': 'The same hall at night: lamplight pooled on the oak floor, the gauge glowing, the glass agent and Ouro glowing softly, and moonlit hills through the windows.',
  'ouro-work': 'In a bright stone hall, a translucent amber-glass agent with a plain blank badge takes a sealed letter from its own mailbox in a four-door wooden cabinet beside a round brass vault door, while Ouro, a small emerald-glass snake, sits on top of the cabinet.',
  'ouro-work-dark': 'In the same stone hall at night, the brass wall lamp glows warm over the four-door wooden cabinet and round brass vault door as the translucent amber-glass agent with a plain blank badge holds its sealed letter and Ouro sits on top of the cabinet.',
  'ouroboros-skills': 'In a bright home kitchen on a sunny morning, a small blue robot in an apron reads a blank recipe card while a small apricot robot in a chef’s cap whisks batter under a white pendant lamp, and Ouro, a small green snake, watches from a folded tea towel.',
  'ouroboros-skills-dark': 'The same home kitchen at night, lit by the white pendant lamp over the counter with a deep blue night sky in the windows: a small blue robot in an apron reads a blank recipe card while a small apricot robot in a chef’s cap whisks batter, and Ouro, a small green snake, watches from a folded tea towel.',
  'flow-review': 'In a bright white gallery, a small white robot with a clipboard reviews five framed prints of the same garden path at different sizes, while a faceless glass curator steps back to judge and Ouro, a small green snake on a plinth, sits by a brass magnifying glass.',
  'flow-review-dark': 'The same white gallery at night under warm spotlights: a small white robot with a clipboard reviews five framed prints of the same garden path at different sizes, while a faceless glass curator steps back to judge and Ouro, a small green snake on a plinth, sits by a brass magnifying glass.',
  gatefold: 'In a sunlit snowy cabin window seat, a translucent rose-glass agent reads a blank e-reader while Ouro, a small emerald-glass snake, reads a blank tablet beside it.',
  'gatefold-dark': 'In the same snowy cabin window seat at night, the brass reading lamp glows warm against the dark snowy window as the translucent rose-glass agent reads its blank e-reader and Ouro reads the blank tablet beside it.',
  'playwright-focus-proof': 'Inside a sleek high-speed train in low golden morning sun, two small robots type at their laptops across a window table while a faceless glass person in a sage hoodie leans back across the aisle, hands in pocket, with Ouro the green snake curled on the seat beside them, under a station clock on the end wall.',
  'playwright-focus-proof-dark': 'Inside a sleek high-speed train late at night under warm ceiling lights, two small robots type at their laptops across a window table while a faceless glass person in a sage hoodie leans back across the aisle, hands in pocket, with Ouro the green snake curled on the seat beside them, under a station clock on the end wall.',
  'ouro-ui-apple': 'In a calm, bright studio by a window onto a city park, a small white robot in a blue apron checks the same settings card on a phone, a tablet, and a laptop lined up on a long pale table, while Ouro, a small green snake, watches from a folded cloth.',
  'ouro-ui-apple-dark': 'The same studio at night under a crescent moon over the park, a few city windows lit: a small white robot in a blue apron checks the same settings card on the glowing phone, tablet, and laptop, while Ouro, a small green snake, watches from a folded cloth.',
  'ouro-ui-core': 'A small robot and Ouro, the green snake, rest on a towel at a long worktable with fabric swatches in a skylit design studio.',
  'ouro-workbench': 'In an open-sided shed at golden evening, a lilac-glass agent in a roomy knit jumper gently closes a laptop on the oak bench, while Ouro, a small emerald-glass snake, watches from a moss cushion beside a brass lantern.',
  'ouro-workbench-dark': 'The same shed at night: the candle in the brass lantern lit, the lilac-glass agent and Ouro glowing softly, and a navy sky over the dark hills and cypresses.',
  'agent-workbench': 'At dawn on the oak bench of a hilltop workshop, a honey-glass builder agent in a leather apron fits the last antenna onto a brand-new pale-jade glass agent whose eyes have just lit up, while Ouro, a small emerald-glass snake, watches from the bench.',
  'friends-relay-dark': 'The same footbridge at night under street lamps, lit windows, and a crescent moon: two small robots pass a sealed envelope from one to the other while Ouro, a small green snake in a postman’s cap, watches from the deck.',
  'ouro-ui-core-dark': 'The same skylit design studio at night: a small robot and Ouro, the green snake, rest on a towel at a long worktable with fabric swatches, under warm pendant lamps and a crescent moon through the skylights.',
  'agent-workbench-dark': 'The same workshop at night: the brass work lamp lit over the bench, the honey and jade glass agents and Ouro glowing softly, and a navy sky over the misty valley.',
  'homebrew-tap': 'In an open timber cider barn at the edge of a hilltop orchard, a small honey-glass cellar agent in a leather apron and cream knitted mittens fills a glass with golden cider from the brass tap of an oak cask, while Ouro, a small emerald-glass snake, watches from the top of the cask.',
  'homebrew-tap-dark': 'The same barn at night: warm light from inside the barn on the cask and the floorboards, the orchard dark under a navy sky, and the cellar agent and Ouro glowing softly.',
  m365crawl: 'In a quiet archive reading room, a small lavender glass archivist agent in a grey knit vest holds up a blank index card it has just lifted from a long card drawer on the oak table, while Ouro, a small emerald-glass snake, leans in from the other side of the drawer.',
  'm365crawl-dark': 'The same reading room at night: the brass desk lamp lit warm over the table, the lavender agent and Ouro glowing softly, and dark pines through the window.',
  'ouro-native-apple-app-shell': 'On a timber deck above a sea of morning clouds, a small aqua glass carpenter agent in a navy apron polishes the oak app-window frame it has just built, three round buttons on its top rail, while Ouro, a small emerald-glass snake, curls up inside the frame as its first resident.',
  'ouro-native-apple-app-shell-dark': 'The same deck at night: the brass storm lantern lit beside the frame, clouds and mountains under a navy sky, and the carpenter agent and Ouro glowing softly.',
  'apple-distribution-kit': 'In the stone courtyard of a hill-town post station, a small sky-blue glass courier agent in a mustard vest presses a brass seal into green wax on the lid of an oak crate, while Ouro, a small emerald-glass snake, watches from the crate’s far end.',
  'apple-distribution-kit-dark': 'The same courtyard at night: the wall lantern by the arched door lit warm, the crate’s little window glowing blue, and the courier agent and Ouro glowing softly against the dark stone.',
  'ouroboros-website': 'At a sunlit alpine lookout above a misty pine valley, a small pale-jade glass robot in goggles and a moss-green scarf checks a brass compass beside a timber bench and a blank carved oak signpost with a hanging lantern, while Ouro, a small emerald-glass snake, rests curled on the bench.',
  airship: 'A glass-and-brass airship sails at sunrise above a sea of clouds and snowy peaks. At the bow, a faceless glass figure in a leather flight jacket and a green scarf rests one mitten on the rail and holds a spyglass lowered at the hip, looking out at the horizon, with Ouro, a small emerald-glass snake, sitting on the rail beside them like a pet; Loop, a small jade-glass agent in goggles and a flying scarf, steers at the wheel, an amber agent in a red knit cap hauls in a mooring line on the deck, and a sea-blue agent in a leather apron kneels to turn a valve.',
  'airship-dark': 'The same glass-and-brass airship at night, under a sky full of stars and a full moon, its lanterns glowing above the moonlit clouds: the glass figure at the bow rests a mitten on the rail with a spyglass at the hip, Ouro sits on the rail beside them, Loop steers at the wheel, an amber agent in a red knit cap hauls in a mooring line on the deck, and a sea-blue agent in a leather apron turns a valve.',
  workshop: 'On a sunlit glass-railed deck at evening, a faceless frosted-glass figure in a cardigan stands with its hands in its pockets beside a small robot holding a card in both hands, and Ouro, a small green snake, rests coiled on a plinth under a glass dome, with a floor lamp and a fern pot nearby.',
  'workshop-dark': 'The same deck at night under a bright full moon: the floor lamp glows warm, moonlit clouds cross a deep blue sky, and the glass figure, the card-holding robot and Ouro coiled under its dome rest in the cool light.',
  'ouroboros-website-dark': 'At night at the same alpine lookout under moonlight, the lit brass lantern on the oak signpost shines warm beside the pale-jade glass robot checking its brass compass and Ouro curled on the timber bench above the dark pine valley.',
  'ax-trail-map': 'At a bright timber trailhead overlook, a small sea-blue glass robot in a canvas vest leans on an oak relief trail map table to study the mountain route while Ouro, a small emerald-glass snake, curls on the table’s corner above a dirt trail climbing toward snowy peaks.',
  'ax-trail-map-dark': 'At the same timber trailhead overlook at night under moonlight, a lit brass lantern on the railing shines over the oak relief trail map table as the sea-blue glass robot and Ouro study the mountain route beneath dark pines and moonlit peaks.',
  'glue-unstuck': "In a sunny modern office courtyard, a faceless frosted-glass person in a sage scarf sits back on a low oak bench with their hands in their sweater pocket and a cup of tea steaming beside them, while Ouro the green snake rests on a tray of sorted envelopes on a cart by an open glass door.",
  'chart-room': 'In a lamplit airship chart room at dawn, a faceless glass person in a moss-green scarf and Loop, a small jade-glass agent in goggles holding a leather satchel, study a big map on an oak plan chest, with Ouro curled beside them and dawn clouds through the round porthole.',
  'chart-room-dark': 'In a lamplit airship chart room at night, a faceless glass person in a moss-green scarf and Loop, a small jade-glass agent in goggles holding a leather satchel, study a big map on an oak plan chest by the oil lamp, with Ouro curled beside them and the full moon in the round porthole.',
  'airship-line': 'In an airship’s sunlit workshop, three small glass robots (amber in a red knit cap, sea-blue in a leather apron, and pale-jade Loop in goggles) each steady a little cream airship in its cradle along one long oak bench, while a faceless frosted-glass person in a moss-green scarf and canvas apron watches the line with hands in the apron pockets, and Ouro, a small green snake, watches from a folded cloth at the bench’s end; a tall arched window above them shows clear sky.',
  'airship-line-dark': 'The same airship workshop at night by two brass wall lamps: the three small glass robots still steady their little airships along the oak bench, the faceless person in the moss-green scarf watches with hands in the apron pockets, Ouro rests on his cloth, and the tall arched window shows a starry navy sky.',
  'butler-steady': 'A calm, sunlit living room. The Butler, a small green snake curled into an open ring, holds a silver tray up on the tip of his tail and nudges its slipping cloche back into place with his nose, while his person naps undisturbed on the cream sofa behind him under a sage-green throw.',
  'butler-steady-dark': 'The same living room at night, lit by the floor lamp: the Butler steadies the slipping cloche on his tray with his nose while his person sleeps on, undisturbed, on the sofa behind him.',
  'garden-line': 'A sunny back garden with a little railway. A small apricot-glass agent in a navy conductor’s cap lifts a fallen oak branch off the rails, while its green steam engine and cream mail wagon wait just behind it and Ouro, a small green snake in a red scarf, watches from the wagon’s roof.',
  'garden-line-dark': 'The same garden railway at night under a full moon: the small conductor agent lifts the fallen branch off the rails while the little train waits behind it with its headlamp lit, and Ouro watches from the wagon’s roof.',
  'slugger-balloon': 'Slugger, a small glass raccoon in a moss-green scarf, lifts off from a dawn meadow in a little patchwork hot-air balloon, his long to-do list streaming over the basket’s rim in the breeze, with Ouro, an emerald-glass snake, riding on the rim beside him.',
  'slugger-balloon-dark': 'The same little patchwork balloon rising from a moonlit meadow under the stars, its burner flame lighting the envelope from inside, Slugger in his scarf holding his to-do list over the rim and Ouro glowing green beside him.',
  'airship-moored': 'The glass-and-brass airship rests moored at its mast on a hilltop meadow in the low morning light, its gangplank down. Loop, a small jade-glass agent in goggles and a green scarf, stands in the gondola’s open door, one mitten raised in a thumbs-up and the other on his hip, and Ouro, an emerald-glass snake, keeps watch from the lantern post at the foot of the gangplank.',
  'airship-moored-dark': 'The same moored airship at night, the gondola’s windows, its doorway, and the post’s lantern glowing warm: Loop stands in the open door at the top of the gangplank, one mitten raised in a thumbs-up, and Ouro, glowing green, keeps watch from the lantern post.',
  'glue-unstuck-dark': "The same courtyard at night: the wall lantern and a pendant lamp inside the open door glow warm as the person rests on the bench and Ouro keeps watch over the sorted envelopes.",
}

// Each product's own scene. Every page of a product (the product page, its
// download page, any /<product>/* page) opens on it and sets its share card in
// it (Ari's ruling on taste review r19); tests/storybook.test.mjs checks.
export const productScenes = { '/desk': 'desk', '/ouro-md': 'ouro-md', '/butler': 'butler', '/housesitter': 'housesitter', '/shepherd': 'shepherd', '/flow-review': 'flow-review' }

// Route (no trailing slash; '/' for home) → scenes. `hero: null` means the page
// opens on its words, with the scene only on its share card.
const pages = {
  // The airship (.github#115, redrawn in #152): the person at the bow looks toward where
  // they're going while the agents crew the ship, and Ouro only once, as the
  // person's pet on the rail (Ari, 2026-11-15: "we need diversity of photos!!";
  // the workshop read too close to ui.ouroboros.bot's hero).
  '/': { hero: 'airship' },
  // Product pages (and /apps/) open on the content pages' shorter scene, so
  // the primary action (Download or Install) sits in the first view at
  // 1024x768 and up (Ari's ruling on taste review r20). The cast stays whole:
  // the box never shows less than the scene's floor (heroFrame()). `product`
  // lets the floor drop to PRODUCT_FLOOR where the cast allows it, so the
  // words open with real room under the hero's edge (Ari, 2026-11-09: the
  // Ouro MD header had "ZERO breathing room").
  '/apps': { hero: 'ouro-apps-site', content: true, product: true },
  '/approach': { hero: 'ouro-work' },
  // Two friends at a canal-side café while their agents greet each other: the brief is how they get there.
  '/brief': { hero: 'friends' },
  '/desk': { hero: 'desk', content: true, product: true },
  '/ouro-md': { hero: 'ouro-md', content: true, product: true },
  // The download page (moved from ouro.bot/apps/ouro-md/, 2026-11-07) is Ouro
  // MD's front door from ouro.bot, so it opens on Ouro MD's own lectern, hero
  // and card alike (Ari's ruling on taste review r19). A product's pages share
  // its scene; the neighbour rule below stands everywhere else.
  '/ouro-md/download': { hero: 'ouro-md', content: true, product: true },
  '/butler': { hero: 'butler', content: true, product: true },
  '/butler/guide': { hero: 'butler', content: true, product: true },
  '/housesitter': { hero: 'housesitter', content: true, product: true },
  '/shepherd': { hero: 'shepherd', content: true, product: true },
  '/flow-review': { hero: 'flow-review', content: true, product: true },
  '/blog': { hero: 'gatefold' },
  // The Butler keeps his tray level while his person naps: nobody has to be the IT department.
  '/blog/meet-the-butler': { hero: 'butler-steady' },
  // The cellar agent at a cask that never closes: an agent on tap all day.
  '/blog/mac-mini-ai-agent': { hero: 'homebrew-tap' },
  // Slugger aloft with everything he owns in one basket: the tour of his bundle.
  '/blog/open-the-folder': { hero: 'slugger-balloon' },
  // A skylit design studio worktable: Ouro and a robot rebuilding the harness in Rust.
  '/blog/ouroboros-v2': { hero: 'ouro-ui-core' },
  // The conductor lifts a fallen branch off its own line: an agent fixing its own course, nobody called.
  '/blog/tell-the-agent': { hero: 'garden-line' },
  '/blog/trust-the-agent': { hero: 'playwright-focus-proof' },
  '/blog/take-the-agents-seat': { hero: 'ouro-ui-apple' },
  // The archivist lifts one card from a long drawer: looking it up, not remembering it.
  '/blog/dont-call-it-memory': { hero: 'm365crawl' },
  // A kitchen where every ingredient has its own jar.
  '/blog/structured-psyche': { hero: 'ouroboros-skills' },
  // Each small robot steadies its own piece of the ship.
  '/blog/the-codebase-is-a-creature': { hero: 'airship-line' },
  // A person and an agent over one map: where are we?
  '/blog/the-orientation-problem': { hero: 'chart-room' },
  '/blog/friends-not-users': { hero: 'friends-relay' },
  // An agent with a stopwatch: the timetable the post argues against.
  '/blog/habits-not-cron': { hero: 'factory' },
  // An agent at the door of a home it could move into.
  '/blog/no-one-told-them-what-to-look-for': { hero: 'airship-moored' },
  // The shell that grew into a home: the post about giving an agent one.
  '/blog/give-your-agent-a-home': { hero: 'ouro-native-apple-app-shell' },
  '/blog/what-is-agent-experience': { hero: 'ax-trail-map' },
  '/blog/designing-with-your-agent': { hero: 'ouro-workbench' },
  '/blog/stop-being-the-glue': { hero: 'glue-unstuck' },
  '/blog/build-ai-agent-from-scratch': { hero: 'agent-workbench' },
  // Each Lab page has its own corner of the world (taste reviews r2 and r3,
  // 2026-11-06), and no scene repeats between pages one click apart, a page and
  // its parent, or siblings; a page in the nav or the footer shares its scene
  // with no other page (tests/storybook.test.mjs checks all three).
  '/lab': { hero: 'ouroboros' },
  '/lab/why': { hero: 'friends' },
  '/lab/story': { hero: 'ouro-native-apple-app-shell' },
  '/lab/what-is-an-agent-harness': { hero: 'factory' },
  '/lab/how-desk-started': { hero: 'ouro-workbench' },
  '/lab/model-reviews': { hero: 'flow-review' },
  // Each reviewer researches in its own corner: the scroll stacks, the card
  // catalogue, the factory's gauges, the paint pots. Each share card is set in
  // its own page's scene, under its own model's name (taste review r7 ruling).
  '/lab/model-reviews/anthropic': { hero: 'ouroboros-skills' },
  '/lab/model-reviews/gemini': { hero: 'm365crawl' },
  '/lab/model-reviews/minimax': { hero: 'factory' },
  '/lab/model-reviews/openai': { hero: 'ouro-ui-core' },
  '/lab/docs': { hero: 'm365crawl' },
  '/lab/docs/getting-started': { hero: 'ouro-ui-apple' },
  '/lab/docs/bundles-and-psyche': { hero: 'ouro-workbench' },
  '/lab/docs/continuity-and-memory': { hero: 'friends-relay' },
  '/lab/docs/architecture': { hero: 'factory' },
  '/lab/docs/tasks-and-work': { hero: 'playwright-focus-proof' },
  '/lab/docs/skills-and-prompts': { hero: 'ouroboros-skills' },
  // The legal pages open on their own scene at the content pages' height
  // (`content`). A short band cut Ouro in half on a desktop (taste review r8).
  '/privacy': { hero: 'apple-distribution-kit', content: true },
  '/terms': { hero: 'ouroboros-website', content: true },
  // At the hilltop lookout, checking the compass beside the signpost.
  '/404': { hero: 'ouroboros-website' },
}

const routeOf = (pathname) => (pathname.replace(/\/+$/, '').replace(/\.html$/, '') || '/')

/** The scenes for a page, by its longest matching route (so /lab/docs/x/ inherits /lab/docs). */
export function sceneFor(pathname) {
  const route = routeOf(pathname)
  let match = null
  for (const key of Object.keys(pages)) {
    if (key === '/' ? route === '/' : route === key || route.startsWith(`${key}/`)) {
      if (!match || key.length > match.length) match = key
    }
  }
  const page = match ? pages[match] : { hero: null }
  const hero = page.hero ?? null
  return { hero, content: page.content === true, product: page.product === true, og: page.og ?? hero ?? 'airship' }
}

/** The scene a route's share card is set in. */
export const ogSceneFor = (route) => sceneFor(route).og

// A scene with a night version: StoryScene shows it in the dark theme.
export const darkScenes = { 'agent-workbench': 'agent-workbench-dark', 'airship-moored': 'airship-moored-dark', 'slugger-balloon': 'slugger-balloon-dark', 'airship-line': 'airship-line-dark', 'butler-steady': 'butler-steady-dark', 'garden-line': 'garden-line-dark', 'chart-room': 'chart-room-dark', airship: 'airship-dark', 'ax-trail-map': 'ax-trail-map-dark', 'glue-unstuck': 'glue-unstuck-dark', 'apple-distribution-kit': 'apple-distribution-kit-dark', butler: 'butler-dark', desk: 'desk-dark', factory: 'factory-dark', 'flow-review': 'flow-review-dark', friends: 'friends-dark', 'friends-relay': 'friends-relay-dark', gatefold: 'gatefold-dark', 'homebrew-tap': 'homebrew-tap-dark', housesitter: 'housesitter-dark', m365crawl: 'm365crawl-dark', 'ouro-apps-site': 'ouro-apps-site-dark', 'ouro-md': 'ouro-md-dark', 'ouro-native-apple-app-shell': 'ouro-native-apple-app-shell-dark', 'ouro-ui-apple': 'ouro-ui-apple-dark', 'ouro-ui-core': 'ouro-ui-core-dark', 'ouro-work': 'ouro-work-dark', 'ouro-workbench': 'ouro-workbench-dark', ouroboros: 'ouroboros-dark', 'ouroboros-skills': 'ouroboros-skills-dark', 'ouroboros-website': 'ouroboros-website-dark', ourostack: 'ourostack-dark', 'playwright-focus-proof': 'playwright-focus-proof-dark', shepherd: 'shepherd-dark', workshop: 'workshop-dark' }

// A hero that, from 1600px, sits in the content column below the page's words
// instead of full bleed (global.css, [data-hero-column]; Ari chose option A,
// 2026-11-12). Its art is the master upscaled and cropped to 2:1 for the column,
// in the widths below (public/images/guide-hero/<scene>-col-<width>, with its own
// provenance.json; not brand/, which mirrors ourostack/.github byte for byte), so
// the 72rem column is drawn from real pixels at 1x and 2x.
export const columnHeroWidths = [1152, 1728, 2304, 3072]
// sizes is --hero-width's 72rem in global.css: change both together.
export const columnHeroes = { 'agent-workbench': { sizes: '72rem' } }
export const columnHeroSrcset = (scene, ext) => columnHeroWidths.map((w) => `/images/guide-hero/${scene}-col-${w}.${ext} ${w}w`).join(', ')
export const COLUMN_HERO_MEDIA = '(min-width: 1600px)'

// The wide art past 1536px: ourostack/.github brand/ cuts it from each scene's
// 4x Real-ESRGAN master (brand/upscaled/), so a full-width scene on a 2x laptop
// or a 4K screen at 2x (7680 device pixels) is drawn from as many pixels as the
// screen has. WebP, for the few browsers without AVIF, stops at 3072: its 7680
// files are about 2MB each.
export const largeAvifWidths = [2304, 3072, 3840, 5120, 7680]
export const largeWebpWidths = [3072]
const base = '/brand/storybook'
/** The wide srcset of a scene: 640 to 7680 in AVIF, 640 to 3072 in WebP. */
export const wideSrcset = (scene, ext) => (ext === 'avif'
  ? [640, 960, 1536, ...largeAvifWidths].map((w) => `${base}/scenes/${scene}-${w}.avif ${w}w`)
  : [...[640, 960].map((w) => `${base}/scenes/${scene}-${w}.webp ${w}w`), `${base}/headers/${scene}.webp 1536w`,
      ...largeWebpWidths.map((w) => `${base}/scenes/${scene}-${w}.webp ${w}w`)]
).join(', ')

/** Every scene the site serves, for scripts/sync-storybook.mjs. */
export function usedScenes() {
  // The homepage's inline scenes: the chart room (how I work), the line (the factory), Slugger's balloon (where it started) and the moored airship (start with what you need).
  // /butler's inline scene: the Butler steadying the slipping cloche (it catches its own slips).
  const used = new Set(['chart-room', 'airship-line', 'slugger-balloon', 'airship-moored', 'ouroboros', 'butler-steady'])
  for (const page of Object.values(pages)) {
    if (page.hero) used.add(page.hero)
    if (page.og) used.add(page.og)
  }
  for (const scene of [...used]) if (darkScenes[scene]) used.add(darkScenes[scene])
  for (const scene of ['desk', 'ouro-md', 'ouro-hx', 'butler', 'housesitter']) used.add(scene)
  return [...used].sort()
}

// The phone crop's size (ourostack/.github brand/tools/crops.json phoneAspect):
// 4:3 by default; 16:9, 2:1, 7:5 or 12:5 where the characters stand too far apart for 4:3.
// The phone hero box takes the file's own aspect, so nothing is cropped again.
const phoneSizes = { 'airship-moored': [768, 320], 'airship-moored-dark': [768, 320], 'airship-line': [768, 320], 'airship-line-dark': [768, 320], 'butler-steady': [768, 320], 'butler-steady-dark': [768, 320], 'garden-line': [768, 320], 'garden-line-dark': [768, 320], 'chart-room': [768, 320], 'chart-room-dark': [768, 320], ourostack: [768, 384], 'ourostack-dark': [768, 384], 'ouro-hx': [768, 384], 'playwright-focus-proof': [768, 384], 'playwright-focus-proof-dark': [768, 384], shepherd: [768, 320], 'shepherd-dark': [768, 320], 'flow-review': [768, 384], 'flow-review-dark': [768, 384], factory: [768, 384], 'factory-dark': [768, 384], housesitter: [768, 432], 'housesitter-dark': [768, 432], 'ouro-work': [768, 432], 'ouro-work-dark': [768, 432], workshop: [768, 461], 'workshop-dark': [768, 461], 'ax-trail-map': [768, 461], 'ax-trail-map-dark': [768, 461] }
export const phoneSize = (scene) => phoneSizes[scene] ?? [768, 576]

// Where the characters stand in each scene's wide art, as [top, bottom]
// fractions of its height: the highest head (or the subject's roof or tower)
// and the lowest coil or paw worth keeping. Read by eye off a 10% grid
// (taste review r5, 2026-11-06: a capped desktop hero cut the robot's head off
// on two pages). heroFrame() turns it into the hero's crop.
export const heroFocus = {
  // The scout robot's antenna down to its feet on the lookout deck.
  'ax-trail-map': [0.2, 0.82],
  'ax-trail-map-dark': [0.2, 0.82],
  // The post office's chimney down to the glass person's feet as they lean back with their tea.
  'glue-unstuck': [0.2, 0.84],
  'glue-unstuck-dark': [0.2, 0.84],
  'apple-distribution-kit': [0.306, 0.941],
  'apple-distribution-kit-dark': [0.306, 0.941],
  butler: [0.095, 0.9],
  'butler-dark': [0.095, 0.9],
  desk: [0.12, 0.62],
  'desk-dark': [0.12, 0.62],
  factory: [0.073, 0.898],
  'factory-dark': [0.073, 0.898],
  'flow-review': [0.2, 0.77],
  'flow-review-dark': [0.2, 0.77],
  friends: [0.09, 0.907],
  'friends-dark': [0.09, 0.907],
  'friends-relay': [0.18, 0.74],
  // The reading agent's antenna down to its seated body on the window cushion.
  gatefold: [0.285, 0.761],
  'gatefold-dark': [0.285, 0.761],
  'agent-workbench': [0.115, 0.897],
  'agent-workbench-dark': [0.115, 0.897],
  'friends-relay-dark': [0.18, 0.74],
  'homebrew-tap': [0.137, 0.857],
  'homebrew-tap-dark': [0.137, 0.857],
  // The sitter agent's antenna down to its felt slippers hanging off the oak desk.
  housesitter: [0.054, 0.933],
  'housesitter-dark': [0.054, 0.933],
  m365crawl: [0.14, 0.772],
  'm365crawl-dark': [0.14, 0.772],
  'ouro-apps-site': [0.073, 0.916],
  'ouro-apps-site-dark': [0.073, 0.916],
  'ouro-hx': [0.03, 1.0],
  'ouro-md': [0.23, 0.93],
  'ouro-md-dark': [0.23, 0.93],
  'ouro-native-apple-app-shell': [0.135, 0.862],
  'ouro-native-apple-app-shell-dark': [0.135, 0.862],
  'ouro-ui-apple': [0.18, 0.56],
  'ouro-ui-apple-dark': [0.18, 0.56],
  'ouro-ui-core': [0.08, 0.95],
  'ouro-ui-core-dark': [0.08, 0.95],
  'ouro-work': [0.089, 0.93],
  'ouro-work-dark': [0.089, 0.93],
  'ouro-workbench': [0.163, 0.812],
  'ouro-workbench-dark': [0.163, 0.812],
  'ouroboros-skills': [0.13, 0.71],
  'ouroboros-skills-dark': [0.13, 0.71],
  'ouroboros-website': [0.27, 0.94],
  'ouroboros-website-dark': [0.27, 0.94],
  ouroboros: [0.08, 0.87],
  'ouroboros-dark': [0.08, 0.87],
  ourostack: [0.17, 0.79],
  'ourostack-dark': [0.17, 0.79],
  'playwright-focus-proof': [0.24, 0.95],
  'playwright-focus-proof-dark': [0.24, 0.95],
  shepherd: [0.16, 0.86],
  'shepherd-dark': [0.16, 0.86],
  // The rigger's knit cap, down to the kneeling engineer's foot.
  airship: [0.06, 0.9],
  'airship-dark': [0.06, 0.9],
  // Loop's antenna, down to the glass figure's feet.
  workshop: [0.05, 0.92],
  'workshop-dark': [0.05, 0.92],
}

// The lowest point of any character's body in each scene's wide art (Ouro's
// lowest coil, a robot's shoe, a sheep's hooves, a person's sneaker), as a
// fraction of its height, read by eye off a 1% grid of the art's foot. Every
// character counts, not only Ouro (taste review r11, 2026-11-06: round 10 had
// counted the picnic robots' seats, not their feet). The hero's crop keeps it
// inside the box (heroFrame()), so nobody is cut at the hero's foot. Props and
// ground below it may be cropped. A scene missing here uses its heroFocus
// bottom.
export const castFoot = {
  'ax-trail-map': 0.82,
  'ax-trail-map-dark': 0.82,
  // The man's striped sock; the stuck shoe sits lower, inside heroFocus.
  'glue-unstuck': 0.825,
  'glue-unstuck-dark': 0.825,
  'apple-distribution-kit': 0.941,
  'apple-distribution-kit-dark': 0.941,
  butler: 0.9,
  'butler-dark': 0.9,
  desk: 0.56,
  'desk-dark': 0.56,
  factory: 0.898,
  'factory-dark': 0.898,
  'flow-review': 0.77,
  'flow-review-dark': 0.77,
  // The sky-blue agent's feet on the canal café paving.
  friends: 0.907,
  'friends-dark': 0.907,
  'friends-relay': 0.74,
  gatefold: 0.761,
  'gatefold-dark': 0.761,
  'agent-workbench': 0.897,
  'agent-workbench-dark': 0.897,
  'friends-relay-dark': 0.74,
  'homebrew-tap': 0.857,
  'homebrew-tap-dark': 0.857,
  // The sitter agent's felt slippers hanging off the oak desk.
  housesitter: 0.933,
  'housesitter-dark': 0.933,
  m365crawl: 0.772,
  'm365crawl-dark': 0.772,
  'ouro-apps-site': 0.916,
  'ouro-apps-site-dark': 0.916,
  'ouro-hx': 1.0,
  'ouro-md': 0.93,
  'ouro-md-dark': 0.93,
  'ouro-native-apple-app-shell': 0.862,
  'ouro-native-apple-app-shell-dark': 0.862,
  'ouro-ui-apple': 0.56,
  'ouro-ui-apple-dark': 0.56,
  'ouro-ui-core': 0.95,
  'ouro-ui-core-dark': 0.95,
  'ouro-work': 0.93,
  'ouro-work-dark': 0.93,
  'ouro-workbench': 0.812,
  'ouro-workbench-dark': 0.812,
  // The robot's feet, not Ouro's coil.
  'ouroboros-skills': 0.71,
  'ouroboros-skills-dark': 0.71,
  'ouroboros-website': 0.94,
  'ouroboros-website-dark': 0.94,
  ouroboros: 0.87,
  'ouroboros-dark': 0.87,
  ourostack: 0.785,
  'ourostack-dark': 0.785,
  // The person's sneakers under the armchair.
  'playwright-focus-proof': 0.95,
  'playwright-focus-proof-dark': 0.95,
  // The amber lantern-bot's feet on the stone path.
  shepherd: 0.86,
  'shepherd-dark': 0.86,
  // The kneeling engineer's foot; the glass figure's feet stand higher.
  airship: 0.9,
  'airship-dark': 0.9,
  // The glass figure's feet; Loop and Ouro stand higher, on the crate.
  workshop: 0.91,
  'workshop-dark': 0.91,
}

// Where the cast stands across each scene's phone crop (brand/phone/<scene>-768),
// as [left, right] fractions of the crop's width: the leftmost and rightmost
// point of any character (Ouro, a person, a robot, a sheep, a dove), not props.
// Read by eye off a 1% grid of each crop's outer tenth (taste review r13,
// 2026-11-06: Ouro touched the right edge of the factory's phone hero). The
// phone hero shows the crop at the full viewport width, so a character within
// PHONE_EDGE px of either side at 320, 390 or 430 fails tests/hero-crop.test.mjs
// and scripts/hero-joins.mjs.
export const PHONE_EDGE = 16
export const phoneCastX = {
  // The sleeper's socks at the left to his head at the right; the Butler in front (12:5 crop).
  'butler-steady': [0.11, 0.89],
  'butler-steady-dark': [0.11, 0.89],
  // Ouro on the wagon at the left to the conductor's far mitten; the branch is a prop.
  'garden-line': [0.08, 0.73],
  'garden-line-dark': [0.08, 0.73],
  // The mast's guy ropes are props; Ouro on his post at the left, Loop at the door (12:5 crop).
  'airship-moored': [0.46, 0.64],
  'airship-moored-dark': [0.46, 0.64],
  // The balloon's envelope and Slugger's list, the widest of the cast (4:3 crop).
  'slugger-balloon': [0.29, 0.71],
  'slugger-balloon-dark': [0.31, 0.71],
  // Ouro on the bench's far left end, Loop's airship tail at the right (12:5 crop).
  'airship-line': [0.205, 0.79],
  'airship-line-dark': [0.205, 0.79],
  // The re-set (2026-11-17): the person's left side to Ouro at the right, header x 536-1022 in the 12:5 crop (x 74-1456).
  'chart-room': [0.33, 0.69],
  'chart-room-dark': [0.33, 0.69],
  'ax-trail-map': [0.13, 0.85],
  'ax-trail-map-dark': [0.13, 0.85],
  // People and Ouro only: Ouro's coil at the left, the man's hair at the right; the places are props.
  'glue-unstuck': [0.28, 0.725],
  'glue-unstuck-dark': [0.28, 0.725],
  // The courier agent at the left to Ouro on the oak crate at the right (.github#610, 4:3 crop).
  'apple-distribution-kit': [0.23, 0.738],
  'apple-distribution-kit-dark': [0.23, 0.738],
  // Ouro at the left to the butler agent at the right (.github#606, 4:3 crop).
  butler: [0.057, 0.943],
  'butler-dark': [0.057, 0.943],
  desk: [0.24, 0.76],
  'desk-dark': [0.24, 0.76],
  // The timekeeper agent at the left to Ouro on a crate at the right (.github#608, 2:1 crop).
  factory: [0.237, 0.793],
  'factory-dark': [0.237, 0.793],
  // .github#15: 2:1, centre 952.
  'flow-review': [0.18, 0.82],
  'flow-review-dark': [0.18, 0.82],
  // The left friend to the right friend at the canal café (.github#606, 4:3 crop).
  friends: [0.099, 0.893],
  'friends-dark': [0.099, 0.893],
  // The big dove at the left, Ouro's coil at the right (v4 master).
  'friends-relay': [0.23, 0.77],
  // The rose-glass agent at the left, Ouro on the window cushion at the right (.github#605).
  gatefold: [0.159, 0.801],
  'gatefold-dark': [0.159, 0.801],
  // The builder agent at the left to Ouro on the bench at the right (.github#608, 4:3 crop).
  'agent-workbench': [0.118, 0.883],
  'agent-workbench-dark': [0.118, 0.883],
  'friends-relay-dark': [0.23, 0.77],
  // The cellar agent at the left to Ouro on the oak cask at the right (.github#610, 4:3 crop).
  'homebrew-tap': [0.224, 0.667],
  'homebrew-tap-dark': [0.224, 0.667],
  // The sitter agent at the left to Ouro at the right (.github#606, 16:9 crop).
  housesitter: [0.104, 0.895],
  'housesitter-dark': [0.104, 0.895],
  // The archivist agent at the left to Ouro leaning over the card drawer at the right (.github#610, 4:3 crop).
  m365crawl: [0.164, 0.835],
  'm365crawl-dark': [0.164, 0.835],
  // The shopkeeper agent at the left, Ouro on the stand at the right (.github#605).
  'ouro-apps-site': [0.077, 0.925],
  'ouro-apps-site-dark': [0.077, 0.925],
  // .github#15: centre 780.
  'ouro-hx': [0.23, 0.71],
  'ouro-md': [0.09, 0.81],
  'ouro-md-dark': [0.09, 0.81],
  // The carpenter agent at the left to Ouro curled inside the app-window frame at the right (.github#610, 4:3 crop).
  'ouro-native-apple-app-shell': [0.298, 0.918],
  'ouro-native-apple-app-shell-dark': [0.298, 0.918],
  // .github#15: centre 840.
  'ouro-ui-apple': [0.12, 0.88],
  'ouro-ui-apple-dark': [0.12, 0.88],
  'ouro-ui-core': [0.1, 0.9],
  'ouro-ui-core-dark': [0.1, 0.9],
  // The amber-glass agent at the left, Ouro on the cabinet at the right (.github#605, 16:9 crop).
  'ouro-work': [0.064, 0.589],
  'ouro-work-dark': [0.064, 0.589],
  // The lilac-glass agent at the left to Ouro on the moss cushion at the right (.github#607, 4:3 crop).
  'ouro-workbench': [0.077, 0.855],
  'ouro-workbench-dark': [0.077, 0.855],
  ouroboros: [0.23, 0.83],
  'ouroboros-dark': [0.23, 0.83],
  // The reading robot at the left, the robot taking the scroll at the right.
  // Phone crop box [120, 0, 1502, 576] of the 1536 header.
  'ouroboros-skills': [0.16, 0.84],
  'ouroboros-skills-dark': [0.16, 0.84],
  'ouroboros-website': [0.07, 0.70],
  'ouroboros-website-dark': [0.07, 0.70],
  // The left friend's sweater at the left, the jade agent's ankle at the right (re-set, 2026-11-17).
  ourostack: [0.175, 0.825],
  'ourostack-dark': [0.175, 0.825],
  // The person in the armchair at the left, Ouro at the right.
  'playwright-focus-proof': [0.17, 0.83],
  'playwright-focus-proof-dark': [0.17, 0.83],
  // The shepherd agent at the left, Ouro on the dry-stone wall at the right.
  // .github#601: 12:5 at centre 821.
  shepherd: [0.09, 0.91],
  'shepherd-dark': [0.09, 0.91],
  // The kneeling engineer's boot at the left, Ouro on the rail at the right.
  // .github#152: 4:3 at centre 680, box [338, 0, 1021, 512].
  airship: [0.06, 0.87],
  'airship-dark': [0.06, 0.87],
  // The glass figure's elbow at the left, the tip of Ouro's tail at the right.
  // .github#92: 5:3 at centre 768, box [341, 0, 1195, 512].
  workshop: [0.21, 0.71],
  'workshop-dark': [0.21, 0.71],
}
// Named exemptions: a character the canonical art itself cuts at its own edge.
// The crop already stands against the header's edge there, so no crop centre
// can show more (accepted by the brand coordinator, r14). These are reported,
// not failed, and only for the side named.
export const phoneArtEdge = {
}

// Breathing room kept above and below the cast, so the slow drift (a 2% zoom)
// never pushes a head out of the frame.
const FOCUS_MARGIN = 0.06

// The least share of the art's height any desktop hero shows, whatever its
// cast: a hero never crops more than 18% of the scene away (taste review r8:
// short heroes cut Ouro's body off; tests/hero-crop.test.mjs holds every page
// to 20% at 1024, 1440 and 1920).
export const HERO_FLOOR = 0.82
// A product page's hero (sceneFor().product) may show as little as 76% of its
// art, where its cast fits (heroFrame()'s `need`): the room it gives back
// goes under the hero's edge, so the product's mark and name never sit
// against it while its primary action stays in the first view
// (scripts/primary-action.mjs). The cast stays whole; only sky and meadow go.
export const PRODUCT_FLOOR = 0.76

// Every hero ends on a hard edge: the picture runs to the box's foot and
// stops there, with no fade, and the site's hairline closes it (global.css).
// The cast stays whole: its lowest point (castFoot) sits FOOT_ROOM clear of
// the box's foot at every desktop width, or, where the cast stands on the
// art's very foot, the box shows the art's own foot (y = 100%), so nothing is
// cut but the art's own edge. FOOT_ROOM keeps the feet clear of the edge in
// the shortest desktop hero (about 315px at 1024). Where the art's own foot
// leaves less room than that, the box shows that foot (`trailBelow`), and the
// words below get a little more room. Ari's rulings: no hero box
// ever runs past its art (taste review r15, 2026-11-07), and no picture fades
// into the page (2026-11-08).
export const FOOT_ROOM = 0.045
// The drift (global.css story-drift) zooms 2% about the box's foot, so it
// never carries a foot out of the box, and lifts a head at most 2% of the box:
// inside the 3% heroFrame() keeps above the cast.
export const DRIFT = 1.02

/** Where a point of the art (a fraction of its height) lands in the image at this share and crop. */
export const inBox = (at, share, y) => (at - y * (1 - share)) / share

/**
 * Where the cast's foot lands in the hero box, as a fraction of the box.
 * `share` is the image's height over the art's own height at this width. The
 * drift zooms about the box's foot, so it only lifts the foot.
 */
export function footInHero(scene, { share, y }) {
  return inBox(castFoot[scene] ?? heroFocus[scene]?.[1] ?? 0.88, share, y)
}

const shares = (floor) => Array.from({ length: 41 }, (_, i) => floor + ((1 - floor) * i) / 40)

/**
 * The desktop hero's crop for a scene. `need` is the least share of the art's
 * height the box may show (the cast plus margin): the hero's height cap never
 * goes below it, at any width. `floor` is the share global.css actually holds
 * the box to: `need`, but never under HERO_FLOOR. `y` is the object-position
 * that, at that least share or any taller one, keeps the cast's head
 * FOCUS_MARGIN / 2 clear of the top and its foot FOOT_ROOM clear of the
 * bottom; where no crop can, it is 100% (the art's own foot) and the box is
 * tall enough for the heads. `trailBelow` is set where that foot leaves the
 * feet less than FOOT_ROOM, so the words below get a little more room.
 */
export function heroFrame(scene, { product = false } = {}) {
  const [top, bottom] = heroFocus[scene] ?? [0.2, 0.88]
  const foot = castFoot[scene] ?? bottom
  const need = Math.min(1, bottom - top + FOCUS_MARGIN)
  const headClear = (floor) => Math.min(1, Math.max(0, (top - FOCUS_MARGIN / 2) / (1 - floor)))
  const footClear = (floor, y) => Math.max(...shares(floor).map((s) => inBox(foot, s, y))) <= 1 - FOOT_ROOM
  const floor0 = Math.max(need, product ? PRODUCT_FLOOR : HERO_FLOOR)
  // The art's own foot, with the box tall enough for the heads.
  const edge = { floor: Math.min(1, Math.max(floor0, 1 - (top - FOCUS_MARGIN / 2))), y: 1 }
  // The crop with the cast's head just clear of the top at `need`; if the foot
  // sits too low, the crop that shows the most of the art's foot while keeping
  // the head clear, then a taller box, as long as that box is no taller than
  // the art's own foot needs.
  let floor = floor0
  let y = need >= 1 ? 0.5 : headClear(need)
  while (!footClear(floor, y) && floor < edge.floor) {
    y = headClear(floor)
    if (!footClear(floor, y)) floor = Math.min(1, +(floor + 0.01).toFixed(3))
  }
  if (!footClear(floor, y)) ({ floor, y } = edge)
  return { need: +need.toFixed(3), floor: +floor.toFixed(3), y: +(y * 100).toFixed(1), foot, trailBelow: y === 1 && 1 - foot < FOOT_ROOM }
}

/** The width:height of a scene's wide art. The whole-world panorama and the airship are 3:1, the dovecote is a touch taller (1536x614), the rest are 8:3. */
export const sceneRatio = (scene) => (['ourostack', 'ourostack-dark', 'airship', 'airship-dark'].includes(scene) ? [1536, 512] : scene === 'friends-relay' || scene === 'friends-relay-dark' ? [1536, 614] : [1536, 576])

// A thumbnail in a list shows every scene at one aspect, THUMB_ASPECT (Ari's
// ruling on taste review r18, 2026-11-07: the blog index's vignettes came in
// three aspects, 88x66, 88x50 and 88x37 at 390, and the column looked
// ragged). The phone crop fills it (object-fit: cover), and thumbPosition()
// keeps the cast in frame: across, centred on the cast (phoneCastX); down,
// with the lowest foot (castFoot) just inside the bottom edge, since the sky
// above the heads is what a 4:3 crop gives up. The bytes stay canonical.
export const THUMB_ASPECT = 16 / 9
export function thumbPosition(scene, aspect = THUMB_ASPECT) {
  const [pw, ph] = phoneSize(scene)
  const ar = pw / ph
  const clamp = (v) => Math.min(100, Math.max(0, v))
  let x = 50
  let y = 50
  if (ar > aspect) {
    // Wider than the box: part of the width shows; centre the cast in it.
    const shown = aspect / ar
    const [l, r] = phoneCastX[scene] ?? [0.3, 0.7]
    x = clamp((((l + r) / 2 - shown / 2) / (1 - shown)) * 100)
  } else if (ar < aspect) {
    // Taller than the box: part of the height shows; keep the feet in it.
    const shown = ar / aspect
    const foot = castFoot[scene] ?? (heroFocus[scene] ?? [0.2, 0.9])[1]
    y = clamp(((foot + 0.02 - shown) / (1 - shown)) * 100)
  }
  return `${x.toFixed(1)}% ${y.toFixed(1)}%`
}
