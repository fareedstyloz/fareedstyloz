// Everything the page lists: briefs, films and project views.
const briefs = [
  {"id": "original", "name": "My original render", "text": "Pale stone, oak and soft wool, as I first rendered it. Choose a brief to see AI redesign it.", "colours": ["#d9e3eb", "#b7a38f", "#846957", "#463631"]},
  {"id": "majlis", "name": "Emirati majlis", "text": "Carved gypsum wall panels, mashrabiya timber screens at the windows, low majlis seating in deep pomegranate and sand wool, handwoven sadu cushions and rug, brass dallah coffee pots on the table, warm limestone. Late afternoon sun through the screens casting patterned light.", "colours": ["#ccb69c", "#a7886b", "#6c5240", "#5e2d29", "#321914"]},
  {"id": "chettinad", "name": "Chettinad house", "text": "Polished dark Burma teak column and joinery, handmade Athangudi patterned cement floor tiles, lime-plastered egg-shell walls, cane and teak seating with indigo and turmeric cotton, brass lamps and vessels, jasmine in bowls. Bright tropical morning light.", "colours": ["#c39975", "#ac9e90", "#866c56", "#8b5a32", "#523323"]},
  {"id": "deco", "name": "Art Deco salon", "text": "Fluted emerald lacquer walls, black and cream marble floor in a sunburst pattern, polished brass inlay, peacock velvet seating, stepped plaster ceiling, tiered crystal chandelier. Evening, lamps lit, dusk outside.", "colours": ["#d9c2a8", "#637da9", "#897563", "#44664d", "#4a3f33"]},
  {"id": "concrete", "name": "Raw concrete", "text": "Board-marked cast concrete walls, ceiling and steps, blackened steel, one long seat in cognac saddle leather, smoked glass, a single large abstract painting in black. Overcast soft daylight, moody and quiet.", "colours": ["#90937d", "#7a5c4c", "#55514c", "#472c22", "#242320"]},
  {"id": "garden", "name": "Indoor garden", "text": "Living moss and fern walls, trees growing beside the steps, a shallow reflecting pool running along the pit, rammed earth walls, raw oak, olive linen seating, skylight above. Humid soft morning light with shafts through leaves.", "colours": ["#b4a584", "#89744f", "#575a35", "#5c432f", "#30321d"]},
  {"id": "70s", "name": "1970s conversation pit", "text": "Burnt orange and tobacco corduroy modular seating, deep shag rug, walnut panelling, smoked amber glass globe lights, a chrome arc lamp, terracotta tile, large monstera plants. Low golden evening sun.", "colours": ["#d99c68", "#b06037", "#83614c", "#7a3e26", "#3e1f12"]},
  {"id": "island", "name": "Overwater villa", "text": "Bleached driftwood, woven rattan ceiling, white linen, pale coral stone, sea-glass blue cushions; outside the windows a turquoise lagoon and horizon. Bright equatorial noon with water caustics on the ceiling.", "colours": ["#a0cad7", "#ceb29e", "#9c7c64", "#675f58", "#563f2e"]},
  {"id": "riad", "name": "Marrakech riad", "text": "Tadelakt walls in rose clay, zellige tile in cobalt and white on the steps, carved cedar, pierced brass lanterns throwing star patterns, layered Berber rugs, low banquettes. Evening lantern light, violet sky outside.", "colours": ["#bf9a7e", "#6c5a8a", "#89523f", "#554757", "#4d2b20"]},
  {"id": "chalet", "name": "Alpine chalet", "text": "Reclaimed dark timber beams and cladding, grey quartzite stone, cream boucle and sheepskin seating, a long linear fire in the low wall; outside the windows snow covered mountains and falling snow. Blue winter dusk outside, firelight inside.", "colours": ["#809ec0", "#9f7350", "#5c6d8a", "#6f5f55", "#433228"]},
  {"id": "desert", "name": "Desert modern", "text": "Curved sand-coloured rammed earth, smooth ochre plaster, travertine, undyed wool, sculptural cactus, bronze; outside the windows rolling orange dunes. Strong low desert sunset.", "colours": ["#dfb88b", "#d09062", "#866b5b", "#8f5f3d", "#5f3a21"]},
  {"id": "noir", "name": "Night lounge", "text": "Black stained oak, Nero Marquina marble with white veins, charcoal velvet, polished black ceiling reflecting the room, crimson accent chairs, thin lines of concealed white light. Night city outside.", "colours": ["#a09792", "#625b57", "#2b3b54", "#353231", "#0b0b0b"]},
  {"id": "memphis", "name": "Memphis colour block", "text": "Terrazzo with bold chips, cobalt, coral, mint and butter yellow lacquered blocks, squiggle and grid laminate, tubular steel, glossy resin tables, playful geometric lamps. Crisp bright midday light.", "colours": ["#dec483", "#be9646", "#c06d5a", "#7d3d2c", "#193962"]}
];

const films = [
  {"id": "aerial", "name": "SOL tower, drone approach", "r": 1.778},
  {"id": "kata", "name": "KATA, walking in", "r": 0.75},
  {"id": "lobby", "name": "St. Regis lobby", "r": 1.778},
  {"id": "courtyard", "name": "Villa courtyard fountain", "r": 1.778},
  {"id": "tower", "name": "SOL tower at night", "r": 0.562},
  {"id": "stair", "name": "Villa ribbon stair", "r": 1.778},
  {"id": "pool", "name": "SOL pool deck", "r": 1.778},
  {"id": "crystal", "name": "Crystal lobby", "r": 1.778},
  {"id": "apartment", "name": "Dark apartment", "r": 1.778}
];

const projects = [
  {"name": "Courtyard villa", "text": "A villa arranged around a glazed courtyard, with a ribbon stair and a sunken living room.", "lead": "villa-entry", "views": [
    {"id": "villa-entry", "alt": "Entrance hall beside the glazed courtyard", "r": 1.789},
    {"id": "villa-stair-tall", "alt": "Ribbon stair and slatted screen", "r": 0.524},
    {"id": "villa-living", "alt": "Sunken living room", "r": 1.789},
    {"id": "villa-court-tall", "alt": "Courtyard tree behind glass", "r": 0.524},
    {"id": "villa-hall", "alt": "Hall looking towards the stair", "r": 1.789},
    {"id": "villa-dining-tall", "alt": "Dining table under glass globes", "r": 0.524},
    {"id": "villa-pit", "alt": "Seating pit", "r": 1.789},
    {"id": "villa-court-top", "alt": "Courtyard fountain from above", "r": 1.828},
    {"id": "villa-vitrine-tall", "alt": "Glass display case", "r": 0.524},
    {"id": "villa-kitchen", "alt": "Stone kitchen island", "r": 1.828},
    {"id": "villa-glass-tall", "alt": "Sliding courtyard glazing", "r": 0.524},
    {"id": "villa-open", "alt": "Dining room open to the living room", "r": 1.828},
    {"id": "villa-table", "alt": "Dining table and wall art", "r": 1.789},
    {"id": "villa-stair", "alt": "Stair hall", "r": 1.789},
    {"id": "villa-tea", "alt": "Low tea table with floor seating", "r": 1.789}
  ]},
  {"name": "SOL tower", "text": "From the skyline to the pool deck, golf terrace, gym and living room.", "lead": "sol-aerial", "views": [
    {"id": "sol-aerial", "alt": "The tower above the city at sunset", "r": 1.791},
    {"id": "sol-night-tall", "alt": "The tower at night beside Burj Khalifa", "r": 0.527},
    {"id": "sol-pool", "alt": "Pool deck under the crown", "r": 1.786},
    {"id": "sol-golf-tall", "alt": "Golf terrace", "r": 0.564},
    {"id": "sol-living", "alt": "Living room at dusk", "r": 1.789},
    {"id": "sol-gym", "alt": "Gym facing the skyline", "r": 1.784}
  ]},
  {"name": "St. Regis tower", "text": "The tower at night, and the double-height lobby, lounge and gym inside it.", "lead": "regis-aerial", "views": [
    {"id": "regis-aerial", "alt": "The tower over the marina", "r": 1.503},
    {"id": "regis-night-tall", "alt": "The tower with Burj Khalifa behind", "r": 0.542},
    {"id": "regis-lobby", "alt": "Double-height lobby", "r": 1.505},
    {"id": "regis-lounge", "alt": "Lobby lounge", "r": 2.083},
    {"id": "regis-podium", "alt": "Planted podium with pool and court", "r": 1.144},
    {"id": "regis-gym", "alt": "Gym", "r": 1.504},
    {"id": "regis-gym2", "alt": "Gym with folding screens", "r": 1.642}
  ]}
];

const more = [
  {"name": "KATA restaurant", "text": "Red arches, teal velvet and a sushi counter.", "views": [
    {"id": "kata-arch", "alt": "Dining room under lit arches", "r": 0.75},
    {"id": "kata-door", "alt": "Entrance arch", "r": 1.0}
  ]},
  {"name": "Chocolate café", "text": "A green shopfront, with a counter and shelves inside.", "views": [
    {"id": "cafe-room", "alt": "Counter and shelves", "r": 1.789},
    {"id": "cafe-front-tall", "alt": "Shopfront", "r": 0.524},
    {"id": "cafe-counter", "alt": "Counter", "r": 1.843},
    {"id": "cafe-wall", "alt": "Long view towards the display wall", "r": 1.767},
    {"id": "cafe-tall", "alt": "Seating under woven lamps", "r": 0.522},
    {"id": "cafe-above", "alt": "View from above", "r": 1.789}
  ]},
  {"name": "Dark apartment", "text": "Blackened timber, blue linen and one red stool.", "views": [
    {"id": "apt-living", "alt": "Living room", "r": 1.784},
    {"id": "apt-vanity-tall", "alt": "Vanity with a red stool", "r": 0.527},
    {"id": "apt-kitchen", "alt": "Kitchen", "r": 1.789},
    {"id": "apt-tap", "alt": "Tap detail", "r": 1.0},
    {"id": "apt-bag-tall", "alt": "Bedroom detail", "r": 0.527}
  ]},
  {"name": "Crystal lobby", "text": "A white marble hall with a spiral stair and a piano.", "views": [
    {"id": "lobby-hall", "alt": "Main hall", "r": 1.791},
    {"id": "lobby-stair-tall", "alt": "Spiral stair and piano", "r": 0.557},
    {"id": "lobby-bar", "alt": "Bar", "r": 1.787}
  ]}
];


// Island film: what the board says, the camera move drawn on it, and the line under it.
const shotList = [
  { move: 'in', note: 'Drone, drifting closer', text: 'Sunrise. One boat.', alt: 'Fishing boat on a calm sea at sunrise' },
  { move: 'right', note: 'Top shot, sail with it', text: 'Straight down over the reef.', alt: 'Sailing outrigger over a clear reef, seen from above' },
  { move: 'follow', note: 'Follow the diver', text: 'Then under it.', alt: 'Diver gliding over coral in shafts of light' },
  { move: 'hold', note: 'Close, camera still', text: 'Hands that know the work.', alt: 'Hands weaving a palm basket' },
  { move: 'hold', note: 'Long lens, hold the look', text: 'Somebody has noticed us.', alt: 'Black lemur with orange eyes holding a twig' },
  { move: 'in', note: 'Slow push in', text: 'The first quiet minute.', alt: 'Person in a white robe at a round window above the sea' },
  { move: 'right', note: 'Slide along the table', text: 'Everyone stays for dinner.', alt: 'Friends and family at a candlelit table by the sea' },
  { move: 'out', note: 'Pull back, let it go', text: 'Moonrise. The same boat.', alt: 'Outrigger drifting under a full moon' }
];

const themeList = [
  { id: 'tide', name: 'Low tide', text: 'Arrive barefoot. The floor keeps the shape of the last tide, and your key is tied to a shell.', mats: [['#e9e4da', 'Foam linen'], ['#cdc4b8', 'Oyster shell'], ['#a9ccc3', 'Sea glass'], ['#b89a72', 'Rope'], ['#7d644f', 'Driftwood']] },
  { id: 'spice', name: 'Spice boat', text: 'The hall is a ship’s hull. Every drawer behind the desk smells of somewhere on the route.', mats: [['#e0a63a', 'Turmeric plaster'], ['#c9582b', 'Paprika block print'], ['#b06a45', 'Beaten copper'], ['#8b3a24', 'Clay tile'], ['#4b2919', 'Clove teak']] },
  { id: 'moon', name: 'Moon garden', text: 'Check in after dark. Nothing here opens before the flowers do.', mats: [['#eef0f4', 'Petal'], ['#a9adb5', 'Silver leaf'], ['#77657f', 'Lilac velvet'], ['#2c4166', 'Indigo limewash'], ['#15171d', 'Mica stone']] },
  { id: 'coral', name: 'Coral court', text: 'Lunch goes on until sunset. The scallops start at the gate and end at the plates.', mats: [['#fff4ef', 'Scalloped tile'], ['#f28c80', 'Coral plaster'], ['#d8301f', 'Tomato lacquer'], ['#8e1230', 'Raspberry cord'], ['#1f9fb0', 'Turquoise enamel']] }
];

// The manga. Panels sit on a 100 by 100 page; `cut` slants an edge like a drawn gutter.
// talk: [kind, text, x, y, width]. Kinds: box (narration), say, shout, think. sfx: [text, x, y, size, turn, colour]
const mangaPages = [
  { cover: true },
  { panels: [
    { img: '1a', at: [0, 0, 100, 31], alt: 'A desert city of dark towers at night. One window is lit.', talk: [['box', 'Every night, one window stayed lit.', 4, 70, 44]] },
    { img: '1b', at: [44, 33, 56, 67], alt: 'Mira at her desk among piles of house drawings.', talk: [['box', 'Mira drew houses.', 48, 4, 46], ['box', 'Hundreds of them. Nobody ever stood in one.', 5, 80, 56]] },
    { img: '1c', at: [0, 33, 42, 67], alt: 'Her hand finishing a drawing of a small thatched house with no ground under it.', talk: [['think', 'And you. Where do you go?', 14, 9, 68]] } ] },
  { panels: [
    { img: '2a', at: [0, 0, 100, 27], alt: 'A white seabird with long tail feathers lands on the open window.', sfx: [['バサッ', 62, 22, 11.5, -8, '#fff']] },
    { img: '2b', at: [0, 28.5, 100, 15.5], alt: 'Mira’s eyes, wide open.', pos: '50% 34%' },
    { img: '2c', at: [47, 45.5, 53, 54.5], cut: 'l', alt: 'The bird snatches the pencil out of her hair.', talk: [['shout', 'My pencil!', 44, 70, 50]] },
    { img: '2d', at: [0, 45.5, 50, 54.5], cut: 'r', alt: 'Mira leans out of the tower window as the bird flies off with the pencil.', talk: [['shout', 'Come back!', 50, 11, 41]] } ] },
  { panels: [
    { img: '3', at: [0, 0, 100, 100], alt: 'Mira in a small outrigger climbs a huge wave after the bird.', talk: [['box', 'So she went after it.', 6, 90, 40]], sfx: [['ザザーン', 7, 4, 17, 0, '#fff', 'v']] } ] },
  { panels: [
    { img: '4a', at: [0, 0, 100, 34], alt: 'An empty island with one steep mountain rises ahead of her canoe.', talk: [['box', 'An island. It was on no chart.', 4, 8, 34]] },
    { img: '4b', at: [48, 35.5, 52, 64.5], pos: '70% 50%', alt: 'Bare feet step from the canoe into clear shallow water.', talk: [['box', 'No jetty. No roof. No one.', 5, 7, 50]] },
    { img: '4c', at: [0, 35.5, 46.5, 64.5], alt: 'Her pencil stands upright in the wet sand. The bird waits beside it.', talk: [['say', 'You want me to draw?', 40, 9, 54]] } ] },
  { panels: [
    { img: '5a', at: [0, 0, 100, 34], alt: 'Mira kneels and draws one long line in the wet sand. The line begins to glow.', talk: [['box', 'One line.', 77, 9, 18]] },
    { img: '5b', at: [40, 35.5, 60, 64.5], cut: 'l', alt: 'Huge timber beams tear upward out of the sand.', sfx: [['ゴゴゴ', 68, 4, 17, 0, '#fff', 'v']] },
    { img: '5c', at: [0, 35.5, 45, 64.5], cut: 'r', alt: 'Mira looks up in wonder.', pos: '62% 50%', talk: [['say', 'It stands.', 6, 8, 40]] } ] },
  { panels: [
    { img: '6b', at: [0, 0, 100, 38], alt: 'A black tide smashes the half-built house while Mira runs.', talk: [['box', 'Then the tide came in.', 60, 76, 36]], sfx: [['ドドーン', 3, 5, 15, -6, '#fff']] },
    { img: '6a', at: [51, 39.5, 49, 60.5], alt: 'Soaked, the pencil between her teeth, Mira ties up her hair.', talk: [['think', 'Fine.', 8, 6, 30]] },
    { img: '6c', at: [0, 39.5, 49.5, 60.5], alt: 'She leaps from rock to rock, drawing the glowing outline of a house in the air.', talk: [['box', 'She drew one the sea would want to keep.', 5, 82, 72]] } ] },
  { spread: 'right', panels: [{ img: '7', at: [0, 0, 100, 100], pos: '100% 50%', wide: true, alt: 'A full moon over calm water. The white bird crosses it.', sfx: [['シーン', 66, 63, 9, 0, '#fff']] }] },
  { spread: 'left', panels: [{ img: '7', at: [0, 0, 100, 100], pos: '0% 50%', wide: true, alt: 'The thatched house stands on its headland, every window lit. Mira leans on the rail.', talk: [['box', 'That night the sea came up to the door.', 6, 5, 52], ['box', 'And stopped.', 62, 91, 30]] }] },
  { panels: [
    { img: '9a', at: [0, 0, 100, 40], alt: 'Morning. Mira and the bird sit on the edge of the deck.', talk: [['box', 'It has been standing ever since.', 62, 9, 34]] },
    { img: '9b', at: [0, 41.5, 100, 58.5], alt: 'Mira, arms wide, laughing in the sunlit timber room.', talk: [['say', 'Well? Come and stand in it.', 47, 5, 36]] } ] },
  { end: true }
];

const adFormats = [['Billboard', 21 / 9], ['Film', 16 / 9], ['Square', 1], ['Post', 4 / 5], ['Story', 9 / 16]];
const reelList = [['split', 'Look<br>under it.', 'Under and over the waterline, with the island behind'], ['bird', 'Follow the bird.', 'White tropicbird gliding over the lagoon'], ['lamp', 'The light is on.', 'The thatched house lit up at night']];
