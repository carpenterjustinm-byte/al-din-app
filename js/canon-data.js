/**
 * Al Din (al_din_app) — Canonical Character Data, Campaign Threads & Preloaded Live State
 * Synced to Source-of-Truth Google Sheet: "Al Din - Character & Campaign Tracker"
 * Governance: Strictly separates [Confirmed Fact] / [Season 1 Debrief] from
 * [Personal Suspicion], [Unconfirmed Hypothesis], [Unconfirmed Rumor],
 * [OCR Uncertain — Verify], [Unconfirmed Identification], and [Unconfirmed Meta Pitch].
 */
(function (global) {
  'use strict';

  const SCHEMA_VERSION = 2;
  const STORAGE_KEY = 'al_din_live_state_v2';

  const ABILITIES = [
    { key: 'STR', label: 'Strength', score: 8, mod: -1, saveMod: -1, saveProf: false },
    { key: 'DEX', label: 'Dexterity', score: 16, mod: 3, saveMod: 3, saveProf: false },
    { key: 'CON', label: 'Constitution', score: 13, mod: 1, saveMod: 4, saveProf: true },
    { key: 'INT', label: 'Intelligence', score: 10, mod: 0, saveMod: 0, saveProf: false },
    { key: 'WIS', label: 'Wisdom', score: 12, mod: 1, saveMod: 1, saveProf: false },
    { key: 'CHA', label: 'Charisma', score: 18, mod: 4, saveMod: 7, saveProf: true }
  ];

  const SKILLS = [
    { id: 'acrobatics', name: 'Acrobatics', ability: 'DEX', mod: 3, prof: false, note: 'Balancing on canyon ledges, leaping between terraces' },
    { id: 'animal_handling', name: 'Animal Handling', ability: 'WIS', mod: 1, prof: false },
    { id: 'arcana', name: 'Arcana', ability: 'INT', mod: 0, prof: false },
    { id: 'athletics', name: 'Athletics', ability: 'STR', mod: -1, prof: false },
    { id: 'deception', name: 'Deception', ability: 'CHA', mod: 7, prof: true, diplomacy: true, note: 'Bluffing guards, disguising true motives in Sol Cañar court' },
    { id: 'history', name: 'History', ability: 'INT', mod: 0, prof: false },
    { id: 'insight', name: 'Insight', ability: 'WIS', mod: 1, prof: false, diplomacy: true, passive: 11, note: 'Evaluating Court Scribe’s hidden agenda, reading Prince Varan' },
    { id: 'intimidation', name: 'Intimidation', ability: 'CHA', mod: 4, prof: false },
    { id: 'investigation', name: 'Investigation', ability: 'INT', mod: 0, prof: false },
    { id: 'medicine', name: 'Medicine', ability: 'WIS', mod: 1, prof: false },
    { id: 'nature', name: 'Nature', ability: 'INT', mod: 0, prof: false },
    { id: 'perception', name: 'Perception', ability: 'WIS', mod: 1, prof: false, diplomacy: true, passive: 11, note: 'Spotting ambushers, observing body language at royal council' },
    { id: 'performance', name: 'Performance', ability: 'CHA', mod: 4, prof: false, diplomacy: true, note: "Assuming 'Prince Ali' persona & impersonating Kuo-Toa whip-master (rolled 21 on bridge)" },
    { id: 'persuasion', name: 'Persuasion', ability: 'CHA', mod: 7, prof: true, diplomacy: true, note: 'Diplomacy with King Hernando, guiding Emergency Council votes' },
    { id: 'religion', name: 'Religion', ability: 'INT', mod: 0, prof: false },
    { id: 'sleight_of_hand', name: 'Sleight of Hand', ability: 'DEX', mod: 6, prof: true, diplomacy: true, note: 'Concealing lamp brass shards, lifting keys, palming items' },
    { id: 'stealth', name: 'Stealth', ability: 'DEX', mod: 6, prof: true, diplomacy: true, note: "Rooftop navigation, slipping past Lyon's Knight patrols" },
    { id: 'survival', name: 'Survival', ability: 'WIS', mod: 1, prof: false }
  ];

  const DIPLOMACY_SKILL_IDS = [
    'persuasion',
    'deception',
    'sleight_of_hand',
    'stealth',
    'performance',
    'insight',
    'perception'
  ];

  const TOOLS = [
    { id: 'thieves_tools', name: "Thieves' Tools", ability: 'DEX', mod: 6, prof: true, note: 'Wayfarer street-rat lockpicks & wire tools from Nock Hill — traps, locks, covert entry' }
  ];

  const CONDITIONS = [
    'Blinded',
    'Charmed',
    'Deafened',
    'Frightened',
    'Grappled',
    'Incapacitated',
    'Invisible',
    'Paralyzed',
    'Petrified',
    'Poisoned',
    'Prone',
    'Restrained',
    'Stunned',
    'Unconscious'
  ];

  const FLEXIBLE_CASTING_CREATE_COSTS = {
    1: 2,
    2: 3,
    3: 5,
    4: 6
  };

  const SPELLS = [
    // Combat Spells
    {
      id: 'fire_bolt',
      name: 'Fire Bolt',
      level: 0,
      school: 'Evocation',
      castTime: '1 Action',
      range: '120 ft',
      components: 'V, S',
      duration: 'Instantaneous',
      concentration: false,
      panes: ['combat'],
      attackBonus: 7,
      damageDice: '2d10',
      damageFlat: 4,
      damageType: 'Fire',
      elementalAffinity: true,
      summary: 'Hurl a mote of internalized djinn/draconic flame. Elemental Affinity adds +4 CHA fire damage. Finished the last lobby Dust Mephit.',
      tags: ['Attack +7', '2d10 + 4 Fire', 'Elemental Affinity']
    },
    {
      id: 'ray_of_frost',
      name: 'Ray of Frost',
      level: 0,
      school: 'Evocation',
      castTime: '1 Action',
      range: '60 ft',
      components: 'V, S',
      duration: 'Instantaneous',
      concentration: false,
      panes: ['combat'],
      attackBonus: 7,
      damageDice: '2d8',
      damageFlat: 0,
      damageType: 'Cold',
      summary: 'Frigid beam of blue-white light. On hit, reduces target speed by 10 ft until start of your next turn.',
      tags: ['Attack +7', '2d8 Cold', '-10 ft Speed']
    },
    {
      id: 'shield',
      name: 'Shield',
      level: 1,
      upcastMax: 4,
      school: 'Abjuration',
      castTime: '1 Reaction',
      actionType: 'reaction',
      range: 'Self',
      components: 'V, S',
      duration: '1 Round',
      concentration: false,
      panes: ['combat'],
      activatesShield: true,
      summary: 'Trigger: hit by an attack or targeted by Magic Missile. Gain +5 AC (16 → 21) until start of your next turn and negate Magic Missile.',
      tags: ['+5 AC → 21', 'Reaction']
    },
    {
      id: 'misty_step',
      name: 'Misty Step',
      level: 2,
      upcastMax: 4,
      school: 'Conjuration',
      castTime: '1 Bonus Action',
      actionType: 'bonus',
      range: 'Self (30 ft)',
      components: 'V',
      duration: 'Instantaneous',
      concentration: false,
      panes: ['combat'],
      summary: 'Teleport up to 30 ft across ledges, past guards, or out of grapples to an unoccupied space you can see.',
      tags: ['Teleport 30 ft', 'Bonus Action']
    },
    {
      id: 'scorching_ray',
      name: 'Scorching Ray',
      level: 2,
      upcastMax: 4,
      school: 'Evocation',
      castTime: '1 Action',
      range: '120 ft',
      components: 'V, S',
      duration: 'Instantaneous',
      concentration: false,
      panes: ['combat'],
      attackBonus: 7,
      raySpell: true,
      baseRays: 3,
      rayDamageDice: '2d6',
      elementalAffinityBonus: 4,
      damageType: 'Fire',
      summary: 'Create 3 rays of fire (+1 ray per slot above 2nd). Each ray makes a +7 ranged spell attack for 2d6 fire. Elemental Affinity adds +4 fire to one damage roll.',
      tags: ['3+ Rays', '2d6 Fire/ray', 'Affinity +4 once']
    },
    {
      id: 'mirror_image',
      name: 'Mirror Image',
      level: 2,
      upcastMax: 4,
      school: 'Illusion',
      castTime: '1 Action',
      range: 'Self',
      components: 'V, S',
      duration: '1 Minute',
      concentration: false,
      panes: ['combat'],
      mirrorImageHelper: true,
      summary: 'Three illusory duplicates appear in your space (AC 13, non-concentration). Redirect hits on d20 roll: 6+ (3 dupes), 8+ (2 dupes), 11+ (1 dupe).',
      tags: ['3 Duplicates', 'AC 13', 'No Conc']
    },
    {
      id: 'invisibility',
      name: 'Invisibility',
      level: 2,
      upcastMax: 4,
      school: 'Illusion',
      castTime: '1 Action',
      range: 'Touch',
      components: 'V, S, M',
      duration: 'Conc, 1 Hour',
      concentration: true,
      panes: ['combat', 'diplomacy'],
      summary: 'A creature you touch becomes invisible (+1 target per slot above 2nd). Ends for a target if it attacks or casts a spell.',
      tags: ['Concentration', 'Upcast +1 target']
    },
    {
      id: 'fly',
      name: 'Fly',
      level: 3,
      upcastMax: 4,
      school: 'Transmutation',
      castTime: '1 Action',
      range: 'Touch',
      components: 'V, S, M',
      duration: 'Conc, 10 Min',
      concentration: true,
      panes: ['combat'],
      summary: 'Target gains a 60 ft flying speed (+1 target per slot above 3rd). Magic carpet equivalent for Sol Cañar vertical cliff tiers.',
      tags: ['60 ft Fly', 'Concentration']
    },
    {
      id: 'hypnotic_pattern',
      name: 'Hypnotic Pattern',
      level: 3,
      upcastMax: 4,
      school: 'Illusion',
      castTime: '1 Action',
      range: '120 ft (30-ft cube)',
      components: 'S, M',
      duration: 'Conc, 1 Minute',
      concentration: true,
      panes: ['combat'],
      saveDC: 15,
      saveAbility: 'WIS',
      summary: 'Weave a twisting pattern of desert-gold light. Creatures that see it make a WIS Save (DC 15) or become Charmed, Incapacitated, and Speed 0. Prime pair with Subtle Spell.',
      tags: ['WIS DC 15', '30-ft Cube', 'Concentration']
    },
    {
      id: 'dimension_door',
      name: 'Dimension Door',
      level: 4,
      school: 'Conjuration',
      castTime: '1 Action',
      range: '500 ft',
      components: 'V',
      duration: 'Instantaneous',
      concentration: false,
      panes: ['combat'],
      summary: 'Emergency escape teleport for Al Din + 1 willing creature up to 500 ft (no line of sight needed). Lifesaver if claustrophobia triggers in sealed chambers.',
      tags: ['500 ft', '+1 Willing', 'V only']
    },

    // Diplomacy & Infiltration Spells
    {
      id: 'friends',
      name: 'Friends',
      level: 0,
      school: 'Enchantment',
      castTime: '1 Action',
      range: 'Self',
      components: 'S, M',
      duration: 'Conc, 1 Minute',
      concentration: true,
      panes: ['diplomacy'],
      summary: 'Advantage on all CHA checks vs one non-hostile creature (pair with Subtle Spell). Warning: target realizes magic was used when spell ends and turns hostile.',
      tags: ['Adv on CHA', 'Hostile After', 'Concentration']
    },
    {
      id: 'minor_illusion',
      name: 'Minor Illusion',
      level: 0,
      school: 'Illusion',
      castTime: '1 Action',
      range: '30 ft',
      components: 'S, M',
      duration: '1 Minute',
      concentration: false,
      panes: ['diplomacy'],
      saveDC: 15,
      summary: 'Create sounds or 5-ft object illusions for rooftop distractions and cover; Investigation DC 15 sees through it.',
      tags: ['Sound / 5-ft Obj', 'Invest. DC 15']
    },
    {
      id: 'mage_hand',
      name: 'Mage Hand',
      level: 0,
      school: 'Conjuration',
      castTime: '1 Action',
      range: '30 ft',
      components: 'V, S',
      duration: '1 Minute',
      concentration: false,
      panes: ['diplomacy'],
      summary: 'Conjure a spectral floating hand (up to 10 lb) for pickpocketing, lifting keys, and triggering traps from afar.',
      tags: ['30 ft', '10 lb Max', 'No Conc']
    },
    {
      id: 'disguise_self',
      name: 'Disguise Self',
      level: 1,
      upcastMax: 4,
      school: 'Illusion',
      castTime: '1 Action',
      range: 'Self',
      components: 'V, S',
      duration: '1 Hour',
      concentration: false,
      panes: ['diplomacy'],
      saveDC: 15,
      summary: "Alter appearance ±1 ft height (Investigation DC 15). Used as Kuo-Toa whip-master on the Sol Cañar bridge (Performance 21) and for 'Prince Ali' court infiltration.",
      tags: ['1 Hour', 'Invest. DC 15', 'No Conc']
    },
    {
      id: 'major_image',
      name: 'Major Image',
      level: 3,
      upcastMax: 4,
      school: 'Illusion',
      castTime: '1 Action',
      range: '120 ft',
      components: 'V, S, M',
      duration: 'Conc, 10 Min',
      concentration: true,
      panes: ['diplomacy'],
      saveDC: 15,
      summary: 'Create a 20-ft cube full sensory illusion (visual, sound, smell, temperature). Investigation DC 15 to discern; ideal with Subtle Spell.',
      tags: ['20-ft Cube', 'Full Sensory', 'Concentration']
    }
  ];

  const FACTIONS = [
    'Sol Cañar Court & Guilds',
    'Druid Guild / Great Baobab',
    'Party',
    'Empire / Diamond Guild HQ',
    'Maritime & Port Island',
    'Rivals / Threats'
  ];

  const STANCES = ['Ally', 'Trusted', 'Neutral', 'Wary', 'Hostile', 'Unknown'];

  const INVENTORY_LOCATIONS = [
    'Equipped',
    'In Pack',
    'Bag of Holding',
    'Stowed',
    'Used'
  ];

  const CANON_TAGS = [
    'Confirmed Fact',
    'Season 1 Debrief',
    'Personal Suspicion',
    'Unconfirmed Hypothesis',
    'Unconfirmed Rumor',
    'OCR Uncertain — Verify',
    'Unconfirmed Identification',
    'Unconfirmed Meta Pitch'
  ];

  const ROYAL_LINEAGE = {
    year: 'Sol Cañar (Solkenar) — Year 1701 · Balcon del Rey',
    matriarch: {
      name: 'Marisol (Queen Mother)',
      role: 'Elder Royal · Advocate for Common Folk & Escarabella Refugees',
      tag: 'Confirmed Fact'
    },
    generationTwo: [
      {
        name: 'King Hernando',
        note: 'Centuries-old ruler with glowing purple eyes; visibly exhausted, failing eyesight & infertility linked to annual extraplanar covenant rituals. Bound to a secret extra-planar "friend" sustaining Sol Cañar’s climate.',
        tag: 'Confirmed Fact',
        children: [
          { name: 'Prince Varan', note: 'Eldest son (with Queen Beatrice) & Council Head (quill pin). Confided King’s extra-planar pact in private; gifted Al Din a Potion of Greater Healing.', tag: 'Confirmed Fact' }
        ]
      },
      {
        name: 'Queen Beatrice',
        note: 'Royal Consort (Hernando’s 2nd wife, common desert-elf background; mother of Varan). Bar patron Alberto claims Hernando’s 1st wife was killed ("maybe by king").',
        tag: 'Unconfirmed Rumor'
      },
      {
        name: 'Princess Inesa',
        note: 'Master of Coin (Hernando’s sister). Openly hinted Hernando lacks legitimate heirs. Teagan lent her a rune-to-spell translation book; East Gardens debrief pending.',
        tag: 'Confirmed Fact'
      },
      {
        name: 'Prince Tomàs & Elena / Court Line',
        note: 'Prince Tomàs: Commander of Lyon’s Knights (pureblood River Elf, Alternanzia water-wheel pin), father of rookie knight Nadeir; rode to Escarabella. Elena’s House (blue roof) noted in city districts; Lydier & purple jaguar Princess rescued Al Din & Teagan.',
        tag: 'Confirmed Fact',
        children: [
          { name: 'Nadeir', note: "Rookie Lyon's Knight, son of Prince Tomàs. Al Din vouched for his bravery; used palm sun-tattoo to open the Sun Gate.", tag: 'Confirmed Fact' },
          { name: 'Lydier & Princess', note: 'Sand Elf border knight & purple jaguar mount who pulled Al Din & Teagan from the river.', tag: 'Confirmed Fact' }
        ]
      }
    ]
  };

  const SOL_CANAR_TIERS = [
    { tier: 'Tier 8 (Top)', name: 'Balcon del Rey', security: 'Barefoot Protocol (No Shoes, No Weapons)', landmarks: 'Throne Room, Emergency Council, Skyship Dock, House of Quiet Waters, East Gardens' },
    { tier: 'Tier 7', name: 'Hall of Echoes', security: 'Druidic Enclave', landmarks: 'Druid Sanctuaries & Canyon Listening Posts' },
    { tier: 'Tier 6', name: 'The Verdant Steps', security: 'Irrigated Gardens', landmarks: 'Agricultural Terraces fed by Under City pumps' },
    { tier: 'Tier 5', name: "The Knight's Den", security: 'Military Clearance', landmarks: "Lyon's Knights Barracks, Training Yards, Master Alvaro's Forge" },
    { tier: 'Tier 4', name: 'Las Mil Portas', security: 'Open Residential', landmarks: 'Thousand canyon-carved cliff dwellings (primary downward rooftop escape vector)' },
    { tier: 'Tier 3', name: 'The Hanging Market', security: 'Commercial Hub', landmarks: "Main Aqueduct Gate, Stables (1 gp/day), Balboma's (central pool; Noémie, Maria, Esmerelda)" },
    { tier: 'Tier 2', name: 'The Stone Works', security: 'Industrial', landmarks: "Stone & clay quarries producing Sol Cañar's clay" },
    { tier: 'Tier 1 (Base)', name: 'The Under City', security: 'Rough / Heavily Policed', landmarks: 'Waterwheels, Pumps & Filtration Systems at river level' }
  ];

  const DRUID_HANDOUTS = [
    {
      id: 'reys_covenant',
      title: "Concerning the Rey's Covenant (Author: Head Druid Umberto)",
      tag: 'Confirmed Fact',
      secondaryTag: 'OCR Uncertain — Verify',
      summary: 'Head Druid Umberto was present in person at the Emergency Council (not missing). Druid Guild began their newest ritual ~5 days ago at the Great Baobab and sealed it, missing check-ins for 2 days—contradicting the Rio Espera shifting ~2 weeks ago! [OCR Uncertain — Verify]: Hidden message noticed inside the letter mentioning trouble placating someone/something (garbled OCR: "hidden finish... placating the son of or like the hand of the kangaroo... keep convicting this") — re-check against original letter.'
    },
    {
      id: 'royal_samples',
      title: 'Research Brief: The Royal Samples',
      tag: 'Confirmed Fact',
      secondaryTag: 'OCR Uncertain — Verify',
      summary: 'Reconfirmed Rey Hernando suffers prolonged exhaustion, failing eyesight, and infertility linked to annual extraplanar covenant rituals and blood/essence depletion. Also noted a brief mention of a sun deity rendered in transcript as "the same embryum" [OCR Uncertain — Verify].'
    },
    {
      id: 'record_of_deliveries',
      title: 'Record of Deliveries',
      tag: 'Unconfirmed Hypothesis',
      secondaryTag: 'OCR Uncertain — Verify',
      summary: '[Unconfirmed Hypothesis]: One signature on the Record of Deliveries appears forged—need to verify who falsified it and why. Also verify Sanctuary accounts receivable found at reception and exact handout scan wording before staking court cover on it.'
    }
  ];

  const SLIPSTREAM_PITCH = {
    title: 'The Slipstream Dagger (Blink-Shard Blade) — Concept Pitch',
    badge: 'Unconfirmed Meta Pitch',
    status: 'For Master Alvaro (Tier 5, The Knight’s Den) & DM Matteo Review Only — NOT in Current Inventory',
    summary: 'Infiltrator’s utility dagger forged with a fragment of Al Din’s shattered planar brass lamp inlaid into the fuller. Current canon: Master Alvaro agreed to inspect the strange brass once we return alive from the Great Baobab (and requires a Leonx Knight endorsement); this weapon design has not yet been pitched or approved.',
    details: [
      'Pitch — Pocket Dimension Recall: Slip blade into or summon from extradimensional pocket as a bonus action (undetectable during palace/Barefoot Protocol pat-downs).',
      'Pitch — Blink Strike / Rooftop Step (Utility Mobility): Throw dagger at an unoccupied space/ledge within 20/60 ft & spend 1 SP (or 2/Long Rest) as a bonus action to teleport to where the blade embeds.',
      'Pitch — Recall Anchor: Bonus action to recall blade to hand within 60 ft.',
      '5-Phase Forge Roadmap (Contingent on Alvaro & DM Matteo): (1) Forge Auth via Prince Tomàs [In Progress] → (2) Deliver Planar Brass Shards & Pitch Design [Pending] → (3) Resolve 10-Day City Fuel/Iron Supply Squeeze → (4) Quench & Channel Awakened Draconic Fire → (5) Extradimensional Attunement.'
    ]
  };

  function createInitialState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      meta: {
        name: 'Al Din',
        player: 'Justin',
        title: 'Draconic Bloodline Sorcerer (Fire) · Lvl 7',
        subtitle: 'Ex-Djinn Warlock · Wayfarer · Diamond Guild',
        location: 'Sanctuary of the Great Baobab (Upstairs — Trance Chamber: 2 Druids, 6 Baby & 2 Big Mephits)',
        proficiencyBonus: 3,
        spellSaveDC: 15,
        spellAttackBonus: 7,
        initiative: 3,
        speed: 30,
        lastSavedAt: null
      },
      ui: {
        activeTab: 'combat',
        combatSub: 'spells',      // spells | status | potions
        combatSpellFilter: 'all', // all | cantrip | attack | utility
        diplomacySub: 'checks',   // checks | spells | dossier
        skillsFilter: 'key',      // key | all
        logSub: 'feed',           // feed | export
        hudCompact: null,         // auto: compact Pocket HUD on mobile (<720px), expanded on desktop
        rollMode: 'normal',       // normal | advantage | disadvantage | lucky
        skillSort: 'prof',
        relationshipFilter: 'All',
        memoryFilter: 'All',
        inventoryFilter: 'All',
        logFilter: 'All'
      },
      resources: {
        hp: 34,
        maxHp: 51,
        tempHp: 0,
        baseAc: 16,
        shieldActive: false,
        fireResistanceActive: false,
        xp: 26008,
        xpNext: 34000,
        gold: 500,
        sp: 1,
        maxSp: 7,
        luck: 2,
        maxLuck: 3,
        hd: 5,
        maxHd: 7,
        hdDie: 6,
        hdConMod: 1,
        slots: {
          1: { current: 1, max: 4 },
          2: { current: 0, max: 3 },
          3: { current: 3, max: 3 },
          4: { current: 1, max: 1 }
        },
        concentration: null,
        conditions: [],
        deathSaves: {
          successes: 0,
          failures: 0
        },
        mirrorImages: 0,
        turn: {
          actionUsed: false,
          bonusUsed: false,
          reactionUsed: false,
          slotSpellCast: false,
          quickenUsed: false
        }
      },
      lastRoll: null,
      courtNotes: 'CRITICAL TIMELINE CONTRADICTION: Rio Espera started shifting ~2 weeks ago, predating Druid Guild’s newest ritual (~5 days ago). East Gardens meetup pending between Teagan & Princess Inesa over the rune-to-spell book. Court Scribe quoted Sazed’s hidden puzzle disk proverb word-for-word. Watch Barefoot Protocol on Balcon del Rey—keep Subtle Spell (1 SP) ready.',
      relationships: [
        // Empire / Diamond Guild HQ
        {
          id: 'rel_jasmine',
          name: 'Jasmine',
          role: 'High-Born Noble Heir · Nock Hill High Court',
          faction: 'Empire / Diamond Guild HQ',
          stance: 'Trusted',
          tag: 'Confirmed Fact',
          notes: 'My anchor and North Star in Nock Hill—capital of the Northern Province of The Empire and home to Diamond Guild HQ (NOT the imperial capital). Her face appeared in my vision when the brass lamp shattered on the Sol Cañar bridge, awakening my inner flame.'
        },
        {
          id: 'rel_alvaro',
          name: 'Master Alvaro',
          role: 'Master Blacksmith · Tier 5, The Knight’s Den',
          faction: 'Empire / Diamond Guild HQ',
          stance: 'Neutral',
          tag: 'Confirmed Fact',
          notes: 'Gruff master smith hampered by Sol Cañar’s 10-day fuel/iron supply squeeze. Told Copper and me: "Survive the druids at the Great Baobab, come back alive, and we’ll talk" about inspecting my planar brass shards (also requires a Leonx Knight endorsement). [Unconfirmed Meta Pitch]: Slipstream Dagger concept awaits his anvil & DM Matteo.'
        },
        {
          id: 'rel_coraline',
          name: 'Coraline',
          role: 'Pillar of the Diamond Guild (Senior Leadership) · Nock Hill',
          faction: 'Empire / Diamond Guild HQ',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'One of the Four Pillars governing the Diamond Guild in Nock Hill. Sharp intellect, cold precision, directives treated as law. With Coppernacus slain in S1, I plan to return alive and clear my standing with Coraline.'
        },
        {
          id: 'rel_kotor',
          name: 'Kotor',
          role: 'Half-Orc Pillar (Enforcement & Ops) · Nock Hill',
          faction: 'Empire / Diamond Guild HQ',
          stance: 'Wary',
          tag: 'Confirmed Fact',
          notes: 'Battle-hardened Half-Orc Pillar commanding guild muscle and security in Nock Hill. Word is iron; does not suffer incompetence or deceit. Intend to prove I survived Coppernacus’s trap and remain an asset.'
        },
        {
          id: 'rel_djinn_patron',
          name: "Former Djinn Patron ('Zahir al-Rih' — Proposed)",
          role: 'Extraplanar Noble Djinn · Severed Warlock Pact',
          faction: 'Empire / Diamond Guild HQ',
          stance: 'Unknown',
          tag: 'Unconfirmed Hypothesis',
          notes: 'Exuberant, whirlwind comedic Djinn (Robin Williams Genie flair) once bound in my brass lamp until it shattered on the bridge. Proposed name "Zahir al-Rih" ("Manifestation of the Wind") is pending DM Matteo’s approval. [Unconfirmed Hypothesis]: Wonder if his planar whereabouts tie into King Hernando’s secret climate "friend".'
        },

        // Sol Cañar Court & Guilds
        {
          id: 'rel_hernando',
          name: 'King Hernando',
          role: 'Ruler of Sol Cañar · Balcon del Rey',
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Wary',
          tag: 'Confirmed Fact',
          notes: 'Centuries-old king with glowing purple eyes; visibly exhausted, failing eyesight, and infertility tied to annual extraplanar covenant rituals. Granted us 1 collective council vote; my Diamond Guild Letter of Introduction sat unopened on his table. [Unconfirmed Hypothesis]: Rumored his patron "might be a djinn".'
        },
        {
          id: 'rel_varan',
          name: 'Prince Varan',
          role: "King's Eldest Son & Council Head · Balcon del Rey",
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Wary',
          tag: 'Confirmed Fact',
          notes: 'Sharp council leader wearing a quill pin; son of Queen Beatrice. Confided King Hernando’s extra-planar climate pact in private and gifted me a Potion of Greater Healing. [Unconfirmed Hypothesis]: Watching him with street-rat caution as a possible "Jafar" court operator.'
        },
        {
          id: 'rel_tomas',
          name: 'Prince Tomàs',
          role: "Commander, Lyon's Knights · Balcon del Rey / Escarabella",
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Fair-minded pureblood River Elf commander (Alternanzia water-wheel pin) and father of rookie knight Nadeir. Rode out to Escarabella to save ~400 refugees & 2 missing knights; gave us 1 dose of green Telinkoli anti-venom and promised to talk forge work upon our return.'
        },
        {
          id: 'rel_marisol',
          name: 'Marisol (Queen Mother)',
          role: 'Queen Mother · Balcon del Rey',
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Respected elder royal who strongly advocated for common folk and the Escarabella refugees during the Emergency Council, subtly clashing with Varan over priorities.'
        },
        {
          id: 'rel_beatrice',
          name: 'Queen Beatrice',
          role: "Royal Consort (Hernando's 2nd Wife) · Balcon del Rey",
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Wary',
          tag: 'Unconfirmed Rumor',
          notes: 'Common desert-elf background; mother of Prince Varan. Quietly observes every council move. [Unconfirmed Rumor]: Bar patron Alberto claims Beatrice is Hernando’s 2nd wife and the 1st wife was killed ("maybe by king").'
        },
        {
          id: 'rel_inesa',
          name: 'Princess Inesa',
          role: "Master of Coin (Hernando's Sister) · Balcon del Rey / East Gardens",
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Sat next to me at council and openly hinted Hernando lacks legitimate heirs. Teagan lent her a rune-to-spell translation book, with a private East Gardens meeting scheduled upon our return from the Great Baobab.'
        },
        {
          id: 'rel_court_scribe',
          name: 'The Court Scribe',
          role: 'Royal Record-Keeper · Balcon del Rey',
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Wary',
          tag: 'Personal Suspicion',
          notes: 'Whispers into King Hernando’s ear and quoted the exact River Elf proverb carved into Sazed’s secret Ancient Puzzle Disk! [Unconfirmed Hypothesis]: My prime "Jafar" suspect filtering intelligence to the throne.'
        },
        {
          id: 'rel_carmen',
          name: 'Carmen del Deserto',
          role: 'Master of Navigators · Balcon del Rey',
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Crossed the Scorched Basin unscathed by the Mummy Lord ("rider of the Great Carapace"); suspects bridge ambush targeted her husband. Quietly warned Sazed to take palace talk with a grain of salt and trust no one.'
        },
        {
          id: 'rel_lydier',
          name: 'Lydier & Princess',
          role: 'Sand Elf Border Knight & Purple Jaguar · Sol Cañar / Delta',
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Border knight riding purple jaguar Princess. Rescued Teagan and me from the river after the bridge blew and guided us to the Sun Gate.'
        },
        {
          id: 'rel_nadeir',
          name: 'Nadeir',
          role: "Rookie Lyon's Knight (Son of Prince Tomàs) · The Knight's Den",
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Young knight we pulled back on the bridge; I vouched for his bravery to Prince Tomàs. Activated the Sun Gate by shining light from his palm tattoo ("all adults have it").'
        },
        {
          id: 'rel_balbomas',
          name: "Balboma's Contacts (Noémie, Maria, Esmerelda, Alberto)",
          role: "The Hanging Market (Tier 3) & Sol Cañar Tavern",
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Neutral',
          tag: 'Unconfirmed Rumor',
          notes: "At Balboma's (central pool, strict discretion): Noémie (River Elf I requested), Maria (blue-skinned River Elf), and Esmerelda (Desert Elf who knew bad news of Coppernacus when Tinita asked). Tavern patron Alberto shared the [Unconfirmed Rumor] about Hernando’s first wife."
        },
        {
          id: 'rel_lore_keeper',
          name: 'Lore Keeper / Master of Scribes',
          role: 'Archivist & River Elf Scholar · Sol Cañar',
          faction: 'Sol Cañar Court & Guilds',
          stance: 'Neutral',
          tag: 'Confirmed Fact',
          notes: 'Potential scholarly lead on ancient River Elf abjuration magic, the 3-disk puzzle set, and the 3-domed Wooden Temple where I was freed from the genie lamp.'
        },

        // Druid Guild / Great Baobab
        {
          id: 'rel_umberto',
          name: 'Head Druid Umberto',
          role: 'Head Druid of Sol Cañar · Emergency Council / Hall of Echoes',
          faction: 'Druid Guild / Great Baobab',
          stance: 'Wary',
          tag: 'Confirmed Fact',
          notes: 'Present in person at the Emergency Council (NOT missing or trapped). Author of Concerning the Rey’s Covenant. Confirmed the Druid Guild began their newest ritual ~5 days ago and sealed the Baobab, missing check-ins for 2 days—pressed by me on why the Rio Espera shifted 2 weeks ago.'
        },
        {
          id: 'rel_natalia',
          name: 'SK Natalia',
          role: 'Druid Guild Officer · Sanctuary of the Great Baobab (Upstairs)',
          faction: 'Druid Guild / Great Baobab',
          stance: 'Wary',
          tag: 'Confirmed Fact',
          notes: 'Carried Natalia’s Key upstairs to her room (door closest to the control panel), where the magical regenerating vines parted. Inside her locked desk chest we found Sazed’s star-sapphire mended dagger, a ceremonial robe, and 10 confiscated modified scrolls belonging to Luis.'
        },
        {
          id: 'rel_baobab_druids',
          name: 'Baobab Druids & Turo',
          role: 'Sanctuary Druids · Sanctuary of the Great Baobab',
          faction: 'Druid Guild / Great Baobab',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Sand elf Druid (brown hair) & bear-form sand elf Druid (silvery hair, 300s) directed us to Turo upstairs (secret exit from Turo’s office to ground floor). Fought Kuo-Toa outside alongside me on Day 10; upstairs we just found two Druids in a trance surrounded by 6 baby & 2 big Mephits.'
        },
        {
          id: 'rel_luis',
          name: 'Luis (AK Luis — Junior Apprentice)',
          role: 'Sanctuary Basement Captive · Cactus & Crystal Body',
          faction: 'Druid Guild / Great Baobab',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Junior apprentice whose unauthorized modified scroll backfired: his spirit is trapped in a cactus (held by Teagan) while his crystal-encased body is secured in the Bag of Holding. Recovered his 10 confiscated scrolls from Natalia’s desk chest.'
        },
        {
          id: 'rel_winged_creature',
          name: 'Draconic-Speaking Winged Creature',
          role: 'Sanctuary Exterior (Within Gates)',
          faction: 'Druid Guild / Great Baobab',
          stance: 'Unknown',
          tag: 'Unconfirmed Identification',
          notes: 'Small dragonfly/pterodactyl-like winged creature encountered just outside the sanctuary door within the gates that speaks Draconic. Exact species unconfirmed.'
        },

        // Party
        {
          id: 'rel_teagan',
          name: 'Teagan (Christina)',
          role: 'Wizard 7 · Scholar & Institutional Anchor',
          faction: 'Party',
          stance: 'Trusted',
          tag: 'Season 1 Debrief',
          notes: 'Holds Luis’s cactus form; lent Princess Inesa a rune-to-spell book (East Gardens meeting pending). Briefed me on S1 Nock Hill coup, Baron Nielston’s Copper Dragon identity, and how she survived two knockouts from Frost Dragon Vikka before obliterating Vikka with Wanda’s Fireball potion. Knows Coppernacus hired me, not my full pyramid trap trauma.'
        },
        {
          id: 'rel_copper',
          name: 'Copper (Martin)',
          role: 'Dragonborn Paladin 7 · Frontline Honor & Healer',
          faction: 'Party',
          stance: 'Trusted',
          tag: 'Season 1 Debrief',
          notes: 'Draconic resonance with my fire bloodline. Evenly split party gold (500 GP each); attacked by orange tentacles at Baobab gate. Briefed me on his S1 heroism reviving Teagan twice against Vikka on the twin cliff bridge.'
        },
        {
          id: 'rel_sazed',
          name: 'Sazed (Kyle)',
          role: 'Rogue 7 · Shadow Scout & Discretion Advocate',
          faction: 'Party',
          stance: 'Trusted',
          tag: 'Confirmed Fact',
          notes: 'Carries the Ancient Puzzle Disk, +1 Tree of Life Magic Staff, Star-Sapphire Mended Dagger (vision demands attunement task), and Loïc’s sand-fog ring. Used 1 of my healing potions on the Sand Elf’s giant scarab. [OCR Uncertain — Verify]: Floating companion’s name rendered as "Vince".'
        },
        {
          id: 'rel_fin',
          name: 'Findolfin "Fin" (Nick Girard)',
          role: 'Tiefling Warlock 7 (Rebirth) · Absent for Baobab Trek',
          faction: 'Party',
          stance: 'Ally',
          tag: 'Season 1 Debrief',
          notes: 'Briefed by the party on his S1 Underdark ordeal: knocked out by Vikka on the twin cliffs, transported to the Underdark, and forged a desperate survival pact with Lolth, Queen of Spiders, reborn in a Tiefling Warlock body. Absent for our Sol Cañar Baobab trek.'
        },
        {
          id: 'rel_tinita',
          name: 'Tinita (Isabelle) & Christina ("Tina")',
          role: 'Dwarf Paladin 7 (Absent S2-03) & Exterior Ally',
          faction: 'Party',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Tinita (Dwarf Paladin 7) was absent for the Emergency Council & Baobab trek; earlier asked Esmerelda about the Diamond Guild. Christina ("Tina") held position outside the Sanctuary gates as a second larger Kuo-Toa swarm approached.'
        },

        // Maritime & Port Island
        {
          id: 'rel_hughes',
          name: 'Captain Maitland Hughes & Ship Olivia',
          role: 'Ship Captain & Crew (Tiny the Pangolin, Fran the Tiefling)',
          faction: 'Maritime & Port Island',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Ferried us to Port Island aboard the Olivia (cannons Francine [rusty] & Elizabeth [new]; Wavebreaker sword) after I was freed from the 3-domed Wooden Temple. Reliable sea transit contact.'
        },
        {
          id: 'rel_alphonso',
          name: 'Alphonso',
          role: 'Proprietor · The Swift Current (Port Island)',
          faction: 'Maritime & Port Island',
          stance: 'Ally',
          tag: 'Confirmed Fact',
          notes: 'Runs The Swift Current (served cumin drinks, holds penthouse keys; reported Alto Plato is flooded). Local Port Island contacts alongside The Rusty Nail, The Delta, and Timora/Tymora lore at the closed Gol Kabob fountain.'
        },
        {
          id: 'rel_loic',
          name: 'Loïc ("Timothy")',
          role: 'Djinn Investigator (Frog Disguise) · Port Island',
          faction: 'Maritime & Port Island',
          stance: 'Ally',
          tag: 'Unconfirmed Hypothesis',
          notes: 'Disguised as a frog named "Timothy" while investigating Djinn rumors; gifted Sazed a silver ring with a swirling sand marble (sand-fog ability). [Unconfirmed Hypothesis]: Wonder if his Djinn rumors connect to my former patron.'
        },

        // Rivals / Threats
        {
          id: 'rel_mephits',
          name: 'Elemental Mephits (Day 10 Trance Chamber)',
          role: 'Extraplanar Elementals · Sanctuary Upstairs (ACTIVE)',
          faction: 'Rivals / Threats',
          stance: 'Hostile',
          tag: 'Confirmed Fact',
          notes: 'Spawning from purple viscous orbs hanging from the ceiling (Elemental Plane breaches, two elements each). Cleared lobby Dust Mephits (burned 1 Luck on Death Burst, finished last with Fire Bolt). RIGHT NOW upstairs: 6 baby Mephits + 2 big Mephits surrounding 2 Druids in a trance!'
        },
        {
          id: 'rel_kuotoa',
          name: 'Kuo-Toa Raiders & Bridge Water Octopuses',
          role: 'Subterranean Raiders & Aquatic Ambushers · Rio Espera / Gates',
          faction: 'Rivals / Threats',
          stance: 'Hostile',
          tag: 'Confirmed Fact',
          notes: 'Armed with military blasting powder & hooked arrows. Blew Sol Cañar bridge (I posed as whip-master, Performance 21, to turn their giant lobster). Swarming Sanctuary gates where I fought them outside alongside Druids on Day 10; 1–2 octopus-like monsters also lurked beneath the approach bridge.'
        },
        {
          id: 'rel_mummy_lord',
          name: 'The Mummy Lord',
          role: 'Ancient Banished Monarch · Desert Ruins Lore',
          faction: 'Rivals / Threats',
          stance: 'Hostile',
          tag: 'Unconfirmed Hypothesis',
          notes: 'Legendary River Elf-era menace Hernando claims he defeated centuries ago, yet dark whispers say he stirs. [Unconfirmed Hypothesis]: Gut theory that he may link to the 2-week Rio Espera shift and Sazed’s ancient puzzle disk.'
        },
        {
          id: 'rel_coppernacus',
          name: 'Coppernacus & Baron Nielston (S1 Debrief)',
          role: 'Slain Traitor Pillar & Copper Dragon Baron · Nock Hill',
          faction: 'Rivals / Threats',
          stance: 'Hostile',
          tag: 'Season 1 Debrief',
          notes: 'Coppernacus (former Diamond Guild Pillar) betrayed and sealed me alive in the Free Cities pyramid tomb—triggering my latent claustrophobia. S1 Debrief confirmed he allied with the Cult of Seteth / Mad Beards and was slain in Nock Hill alongside Frost Dragon Vikka, while Baron Nielston was revealed as a Copper Dragon protecting Nielrafite mines.'
        }
      ],
      memories: [
        {
          id: 'mem_day10_baobab',
          title: 'Day 10 Upstairs: Trance Chamber, Natalia’s Room & Luis in a Cactus',
          era: 'Sol Cañar (Year 1701) · Live Cliffhanger',
          tag: 'Confirmed Fact',
          secondaryTag: 'OCR Uncertain — Verify',
          text: 'While the others battled piranha plants inside, I fought Kuo-Toa outside alongside the Baobab Druids. Inside, purple viscous ceiling orbs are leaking Elemental Plane breaches (two elements each). In the lobby I dodged a Dust Mephit spray on a Nat 20, burned a Luck point on a Death Burst (took 7 dmg), and finished the last Mephit with Fire Bolt. Using Natalia’s key, I parted the regenerating vine door to SK Natalia’s room and pulled three prizes from her desk chest: a star-sapphire mended dagger (Sazed had a vision of an attunement task), a ceremonial robe, and 10 confiscated modified scrolls proving our basement captive is junior apprentice Luis (spirit in a cactus held by Teagan, crystal body in our Bag of Holding; [OCR Uncertain — Verify]: "with cryshaw"). Upstairs now: two Druids in a trance ringed by 6 baby Mephits and 2 big Mephits. [OCR Uncertain — Verify]: Sazed’s floating companion’s name rendered as "Vince".'
        },
        {
          id: 'mem_lamp_djinn',
          title: 'Shattered Brass Lamp, Internalized Djinn Flame & Master Alvaro',
          era: 'Personal Arc · Active',
          tag: 'Confirmed Fact',
          secondaryTag: 'Unconfirmed Hypothesis',
          text: 'I started as a Djinn Warlock bound to a fast-talking, theatrical whirlwind of a Genie sealed in an ornate brass lamp. When the Kuo-Toa blew the Sol Cañar bridge and I nearly drowned seeing Jasmine’s face, the lamp shattered, severing the pact and flooding my veins with primal draconic fire. I keep the brass shards concealed in my pocket—they run warm enough to scatter desert insect swarms. Master Alvaro at The Knight’s Den (Tier 5) told Copper and me: "Survive the druids at the Great Baobab, come back alive, and we’ll talk" (needs a Leonx Knight endorsement too). [Unconfirmed Hypothesis]: Proposed patron name "Zahir al-Rih" ("Manifestation of the Wind") awaits DM Matteo; I also wonder if my former patron connects to King Hernando’s secret extra-planar "friend" or Loïc’s Djinn rumors on Port Island.'
        },
        {
          id: 'mem_jasmine_nock_hill',
          title: 'Jasmine, Nock Hill & Latent Claustrophobia',
          era: 'Backstory · North Star & Flaw',
          tag: 'Confirmed Fact',
          text: 'Nock Hill is the capital of the Northern Province of The Empire and Diamond Guild HQ—not the imperial capital—and it is where Jasmine waits. Every court maneuver in Sol Cañar is so I can return worthy of her noble house and clear my standing with Pillars Coraline and Kotor. Still, being betrayed by Coppernacus and sealed alive inside the Free Cities pyramid tomb left a scar: enclosed, windowless stone rooms make my chest tighten—something I have to keep iron control over inside the sealed Great Baobab. I still haven’t told the party the full details of Coppernacus’s relic trap (Teagan only knows he sent me).'
        },
        {
          id: 'mem_court_handouts',
          title: 'Emergency Council, River Timeline Contradiction & Druid Handouts',
          era: 'Sol Cañar (Year 1701) · Balcon del Rey',
          tag: 'OCR Uncertain — Verify',
          secondaryTag: 'Personal Suspicion',
          text: 'At the Emergency Council (Barefoot Protocol), Head Druid Umberto was right there in the room—not missing. The Druid Guild began their newest ritual ~5 days ago and sealed the Baobab (missing check-ins for 2 days), yet the Rio Espera began shifting a full fortnight (~2 weeks) ago! We cast our vote to defer the Bridge, send Prince Tomàs to Escarabella (~400 refugees), and take the Great Baobab ourselves. Prince Varan confided King Hernando’s secret extra-planar pact and gave me a Greater Healing Potion; Tomàs gave Telinkoli anti-venom; Teagan lent Princess Inesa a rune-to-spell book for an East Gardens debrief. [Personal Suspicion]: The Court Scribe quoted the exact River Elf proverb on Sazed’s hidden puzzle disk—my top "Jafar" suspect—and one signature on the Record of Deliveries looks forged. [OCR Uncertain — Verify]: Re-check the hidden message inside Concerning the Rey’s Covenant ("placating...") and the sun deity mention ("the same embryum") against the original papers.'
        },
        {
          id: 'mem_s1_debrief',
          title: 'Season 1 Debrief — Strict Knowledge Boundary',
          era: 'Season 1 Debrief (House of Quiet Waters)',
          tag: 'Season 1 Debrief',
          text: 'During downtime at the House of Quiet Waters, the party briefed me on Season 1 while I was trapped in the pyramid: the Cult of Seteth & Mad Beards coup in Nock Hill, Baron Nielston’s true identity as an ancient Copper Dragon protecting the Nielrafite ore mines, and the twin-cliff bridge battle before the blue portal archway—where Ivellios Tetrahydral blocked cult healers from Coppernacus, Djura dueled Frost Dragon Vikka 1-on-1, Copper revived Teagan twice, Fin was transported to the Underdark and made a survival pact with Lolth to be reborn as a Tiefling Warlock, and Teagan drank Wanda’s potion to cast the fatal Fireball that obliterated Vikka alongside Coppernacus’s death. I keep a hard wall between this debrief and my own firsthand Season 2 experiences.'
        }
      ],
      inventory: [
        // Al Din's Personal Pack & Equipped Gear (exact preloaded live pack)
        {
          id: 'inv_natalia_key',
          name: "Key to Natalia's office",
          qty: 1,
          location: 'In Pack',
          category: 'Quest / Key',
          notes: 'Opened SK Natalia’s upstairs door (closest to control panel), parting the magical regenerating vines woven through it.'
        },
        {
          id: 'inv_pot_healing',
          name: 'Potion of Healing (Regular)',
          qty: 3,
          location: 'In Pack',
          category: 'Consumable',
          potionType: 'regular',
          healDice: '2d4',
          healFlat: 2,
          notes: '3 remaining (started with 4; Sazed used 1 on Sand Elf’s injured giant scarab on the cliff trail). Restores 2d4 + 2 HP. Two-way synced with Combat.'
        },
        {
          id: 'inv_pot_greater',
          name: 'Potion of Greater Healing',
          qty: 1,
          location: 'In Pack',
          category: 'Consumable',
          potionType: 'greater',
          healDice: '4d4',
          healFlat: 4,
          notes: 'Gifted directly to Al Din by Prince Varan in private before departing Balcon del Rey. Restores 4d4 + 4 HP. Two-way synced with Combat.'
        },
        {
          id: 'inv_antivenom',
          name: 'Green Antivenom (Telinkoli / Melancholy Poison)',
          qty: 1,
          location: 'Bag of Holding',
          category: 'Consumable',
          potionType: 'antivenom',
          notes: '1 dose of green Telinkoli anti-venom gifted by Prince Tomàs before riding out to Escarabella; neutralizes deadly scorpion-centaur/Melancholy venom. Two-way synced with Combat.'
        },
        {
          id: 'inv_lamp_shards',
          name: 'Shattered Genie Lamp Brass Shards',
          qty: 1,
          location: 'Equipped',
          category: 'Planar Relic',
          notes: 'Concealed in pocket. Radiates planar fire warmth strong enough to repel desert swarms. Deferred inspection with Master Alvaro (Tier 5, The Knight’s Den) after the Great Baobab.'
        },
        {
          id: 'inv_dagger_gear',
          name: 'Standard Dagger & Adventuring Gear',
          qty: 1,
          location: 'Equipped',
          category: 'Weapon / Kit',
          notes: 'Trusty dagger (1d4 + 3 piercing, Finesse/Light/Thrown 20/60) & travel boots reclaimed via the King’s Exit after Barefoot Protocol ended.'
        },
        {
          id: 'inv_thieves_tools',
          name: "Thieves' Tools",
          qty: 1,
          location: 'Equipped',
          category: 'Tools',
          notes: 'Essential Nock Hill street-rat lockpicks & wire tools (+6 DEX/Prof). Reclaimed from Balcon del Rey gate guards.'
        },
        {
          id: 'inv_kuotoa_whip',
          name: 'Scavenged Kuo-Toa Whip',
          qty: 1,
          location: 'Equipped',
          category: 'Weapon / Scavenged',
          notes: 'Looted on the Sol Cañar bridge; used with Disguise Self (Performance 21) to pose as whip-master and turn their giant lobster.'
        },
        {
          id: 'inv_hooked_arrows',
          name: 'Expanded Hooked Arrows',
          qty: 6,
          location: 'Equipped',
          category: 'Ammunition',
          notes: '6 barbed, wide-headed arrows scavenged from Kuo-Toa bridge archers; returned upon leaving Balcon del Rey.'
        },
        {
          id: 'inv_court_attire',
          name: 'Fine Court Attire',
          qty: 1,
          location: 'Stowed',
          category: 'Clothing',
          notes: 'Worn on Balcon del Rey under Barefoot Protocol; stowed in pack after exiting via the King’s Exit.'
        },
        // Party-Held Quest Items (Tracked from Source-of-Truth Sheet)
        {
          id: 'inv_party_luis',
          name: 'Luis — Cactus Spirit (Teagan) & Crystal Body',
          qty: 1,
          location: 'Bag of Holding',
          category: 'Party Quest / Captive',
          notes: 'Junior apprentice Luis: spirit trapped in cactus (held by Teagan), crystal-encased body secured in Bag of Holding.'
        },
        {
          id: 'inv_party_natalia_loot',
          name: "Natalia's Desk Chest Loot (Star-Sapphire Dagger, Robe, 10 Scrolls)",
          qty: 1,
          location: 'Stowed',
          category: 'Party Quest / Loot',
          notes: 'Star-Sapphire Mended Dagger (Sazed — vision demands attunement task), Ceremonial Robe (purpose unknown), and 10 confiscated modified scrolls from Luis.'
        },
        {
          id: 'inv_party_disk',
          name: 'Ancient Puzzle Disk (Carried by Sazed)',
          qty: 1,
          location: 'Stowed',
          category: 'Party Relic',
          notes: 'Part of a 3-disk ancient River Elf abjuration set; bears the exact proverb quoted by the Court Scribe. Kept hidden from council.'
        },
        {
          id: 'inv_party_staff',
          name: '+1 Magic Staff — The Tree of Life (Carried by Sazed)',
          qty: 1,
          location: 'Stowed',
          category: 'Party Magic Item',
          notes: '+1 magic staff infused with The Tree of Life religious magic, received by Sazed at the Sanctuary of the Great Baobab.'
        }
      ],
      // Reverse-chronological live session log (newest first!)
      log: [
        {
          id: 'log_seed_8',
          timestamp: 'Day 10 · Live',
          category: 'Combat',
          title: 'Upstairs Trance Chamber Cliffhanger (6 Baby + 2 Big Mephits)',
          detail: 'After fighting Kuo-Toa outside with Druids (while party fought piranha plants inside), ascended upstairs to find 2 Druids in a trance surrounded by 6 baby Mephits and 2 big Mephits.'
        },
        {
          id: 'log_seed_7',
          timestamp: 'Live · Latest',
          category: 'Spells',
          title: 'Cast Scorching Ray (L2) & Finished Lobby Dust Mephit',
          detail: 'Expended final L2 slot (L2 now 0/3). Dodged dust spray (Nat 20), burned 1 Luck on Death Burst (7 dmg), and applied Elemental Affinity (+4 fire).'
        },
        {
          id: 'log_seed_6',
          timestamp: 'Live · S2-05',
          category: 'Inventory',
          title: "Natalia's Key & Upstairs Desk Chest Loot",
          detail: "Secured Key to Natalia's office (×1 [In Pack]), parted regenerating vine door, and recovered Star-Sapphire Dagger (Sazed), Ceremonial Robe, and Luis's 10 modified scrolls."
        },
        {
          id: 'log_seed_5',
          timestamp: 'Live · S2-05',
          category: 'Rest',
          title: 'Short Breather — Hit Die Heals',
          detail: 'Spent 2 Hit Dice (1d6 + 1 each) inside the Sanctuary (HD now 5/7d6, current HP 34/51).'
        },
        {
          id: 'log_seed_4',
          timestamp: 'Live · S2-04/05',
          category: 'Combat',
          title: 'Tactical Sequence: Invisibility → Shield → Misty Step',
          detail: 'Navigated Sanctuary breaches and purple ceiling orbs using Invisibility, Shield (+5 AC), and Misty Step (L1 1/4, SP 1/7, Luck 2/3).'
        },
        {
          id: 'log_seed_3',
          timestamp: 'S2-04 · Baobab',
          category: 'Narrative',
          title: 'Great Baobab Arrival & Basement Rescue (Luis)',
          detail: 'Encountered orange tentacles, Draconic winged creature, and rescued junior apprentice Luis (cactus spirit + crystal body). Logged handout leads (forged delivery signature, Covenant hidden message).'
        },
        {
          id: 'log_seed_2',
          timestamp: 'S2-03 · Council',
          category: 'Narrative',
          title: 'Emergency Council Vote & Desert Trek',
          detail: 'Pressed Head Druid Umberto & Varan on 2-week river shift vs 5-day ritual. Dropped Bridge, sent Tomàs to Escarabella, took Baobab; received Greater Healing Potion & Telinkoli Antivenom; East Gardens book meetup set for Inesa & Teagan.'
        },
        {
          id: 'log_seed_1',
          timestamp: 'S2-01 · Bridge',
          category: 'Combat',
          title: 'Sol Cañar Bridge Kuo-Toa Ambush & Lamp Awakening',
          detail: 'Stole Kuo-Toa whip + 6 hooked arrows, used Disguise Self (Performance 21) to turn giant lobster. Lamp shattered in river amid vision of Jasmine, awakening Draconic Fire; rescued by Lydier & Princess.'
        },
        {
          id: 'log_seed_0',
          timestamp: 'S2-00 · Port Island',
          category: 'Narrative',
          title: 'Wooden Temple Release, Ship Olivia & Port Island',
          detail: 'Freed from genie lamp in 3-domed Wooden Temple; sailed aboard Captain Maitland Hughes’s Olivia to Port Island (Alphonso at The Swift Current; frog-disguised Loïc "Timothy" investigating Djinn rumors).'
        }
      ]
    };
  }

  global.AlDin = global.AlDin || {};
  global.AlDin.Canon = {
    SCHEMA_VERSION,
    STORAGE_KEY,
    ABILITIES,
    SKILLS,
    DIPLOMACY_SKILL_IDS,
    TOOLS,
    CONDITIONS,
    FLEXIBLE_CASTING_CREATE_COSTS,
    SPELLS,
    FACTIONS,
    STANCES,
    INVENTORY_LOCATIONS,
    CANON_TAGS,
    ROYAL_LINEAGE,
    SOL_CANAR_TIERS,
    DRUID_HANDOUTS,
    SLIPSTREAM_PITCH,
    createInitialState
  };
})(window);
