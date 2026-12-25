/**
 * Al Din (al_din_app) — Modular Mobile-First Cockpit Renderers
 * Low-scroll tabletop ergonomics: Compact HUD, Sub-Tabs, 2-Col Tap-to-Roll Grids, Collapsible Details
 */
(function (global) {
  'use strict';

  const Canon = global.AlDin.Canon;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function signed(n) {
    return n >= 0 ? '+' + n : String(n);
  }

  function tagClass(tag) {
    switch (tag) {
      case 'Confirmed Fact': return 'tag-confirmed';
      case 'Season 1 Debrief': return 'tag-debrief';
      case 'Personal Suspicion': return 'tag-suspicion';
      case 'Unconfirmed Hypothesis': return 'tag-hypothesis';
      case 'Unconfirmed Rumor': return 'tag-suspicion';
      case 'Unconfirmed Identification': return 'tag-hypothesis';
      case 'OCR Uncertain — Verify': return 'tag-ocr';
      case 'Unconfirmed Meta Pitch': return 'tag-meta';
      default: return 'tag-confirmed';
    }
  }

  function renderTag(tag) {
    if (!tag) return '';
    return `<span class="tag-badge ${tagClass(tag)}">[${esc(tag)}]</span>`;
  }

  function locSlug(loc) {
    return String(loc || '').replace(/\s+/g, '');
  }

  // =========================================================================
  // 1. Primary Sticky HUD (Slim Pocket Bar + Toggleable Tools Tray)
  // =========================================================================
  function renderHud(state) {
    const r = state.resources;
    const hpPct = Math.max(0, Math.min(100, Math.round((r.hp / r.maxHp) * 100)));
    const hpTone = hpPct > 55 ? 'healthy' : hpPct > 25 ? 'wounded' : 'critical';
    const xpPct = Math.max(0, Math.min(100, Math.round((r.xp / r.xpNext) * 100)));
    const isCompact = state.ui.hudCompact === null
      ? (typeof window !== 'undefined' && window.innerWidth < 720)
      : Boolean(state.ui.hudCompact);

    const alertChips = [];
    if (r.concentration) {
      alertChips.push(`<span class="hud-alert-pill conc">Conc: ${esc(r.concentration)}</span>`);
    }
    if (r.fireResistanceActive) {
      alertChips.push(`<span class="hud-alert-pill fire-res">🔥 Fire Res</span>`);
    }
    if (r.conditions.length) {
      alertChips.push(`<span class="hud-alert-pill cond">${esc(r.conditions.join(', '))}</span>`);
    }

    const expandedTray = isCompact ? '' : `
      <div class="hud-expanded-tray">
        <div class="hud-grid">
          <div class="hud-card">
            <div class="hud-card-head">
              <span class="hud-label">Experience</span>
              <span class="hud-val-sub">${xpPct}% → L8</span>
            </div>
            <div class="hud-val-mono" style="font-size:0.84rem;">${r.xp.toLocaleString()} <span style="color:#9eb0bc;font-weight:500;">/ ${r.xpNext.toLocaleString()}</span></div>
            <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${xpPct}%;"></div></div>
            <div class="hud-mini-actions">
              <button type="button" class="hud-mini-btn" data-action="open-modal" data-modal="xp-adjust">± EXP</button>
            </div>
          </div>

          <div class="hud-card">
            <div class="hud-card-head">
              <span class="hud-label">Gold Purse</span>
              <span class="hud-val-sub">Sol Cañar</span>
            </div>
            <div class="hud-val-mono" style="color:#f6d58b;">${r.gold.toLocaleString()} GP</div>
            <div class="hud-mini-actions">
              <button type="button" class="hud-mini-btn" data-action="gold-delta" data-delta="-10">-10</button>
              <button type="button" class="hud-mini-btn" data-action="gold-delta" data-delta="10">+10</button>
              <button type="button" class="hud-mini-btn" data-action="open-modal" data-modal="gold-adjust">Edit</button>
            </div>
          </div>
        </div>

        <div class="hud-util-bar">
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="short-rest">Short Rest</button>
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="long-rest">Long Rest</button>
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="json-io">JSON</button>
          <button type="button" class="hud-btn danger" data-action="open-modal" data-modal="reset-confirm">Reset</button>
        </div>
      </div>
    `;

    return `
      <div class="hud-pocket-top">
        <div class="hud-identity">
          <div class="hud-crest" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffd98a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2c2.5 3.2 5 5.6 5 10a5 5 0 1 1-10 0c0-2.4 1.1-4.3 2.5-6 .3 1.8 1.5 2.7 2.5 2.7C11.4 6.6 11.4 4.1 12 2z"/>
            </svg>
          </div>
          <div class="hud-name-block">
            <h1 class="hud-name">${esc(state.meta.name)}</h1>
            <div class="hud-sub">DC 15 · +7 · SP ${r.sp}/${r.maxSp} · ${r.gold} GP</div>
          </div>
        </div>

        <div class="hud-pocket-vitals">
          <div class="pocket-hp-badge" aria-label="Hit Points ${r.hp} of ${r.maxHp}">
            <span class="pocket-hp-val">${r.hp}<span style="color:#9eb0bc;font-weight:500;">/${r.maxHp}</span>${r.tempHp ? `<span style="color:#9fd5f5;font-size:0.74rem;">+${r.tempHp}</span>` : ''}</span>
            <div class="hp-bar-track"><div class="hp-bar-fill ${hpTone}" style="width:${hpPct}%;"></div></div>
          </div>
          <button type="button" class="pocket-shield-btn ${r.shieldActive ? 'active' : ''}" data-action="toggle-shield" aria-pressed="${r.shieldActive}" title="Toggle Shield (+5 AC)">
            ${r.shieldActive ? '🛡 21' : 'AC 16'}
          </button>
          <button type="button" class="pocket-expand-btn" data-action="toggle-hud-compact" aria-expanded="${!isCompact}">
            ${isCompact ? 'Tools ▾' : 'Min ▴'}
          </button>
        </div>
      </div>

      <div class="hud-pocket-quick" aria-label="Quick Hit Point Controls">
        <button type="button" class="hp-chip dmg" data-action="hp-delta" data-delta="-5">-5</button>
        <button type="button" class="hp-chip dmg" data-action="hp-delta" data-delta="-1">-1</button>
        <button type="button" class="hp-chip heal" data-action="hp-delta" data-delta="1">+1</button>
        <button type="button" class="hp-chip heal" data-action="hp-delta" data-delta="5">+5</button>
        <button type="button" class="hp-chip temp" data-action="open-modal" data-modal="temp-hp">+Tmp</button>
        <button type="button" class="hp-chip rest" data-action="open-modal" data-modal="short-rest">Rest</button>
      </div>

      ${alertChips.length ? `<div class="hud-status-chips">${alertChips.join('')}</div>` : ''}
      ${expandedTray}
    `;
  }

  // =========================================================================
  // 2. Single-Row Sliding Pill Navigation
  // =========================================================================
  function renderPillNav(state) {
    const tabs = [
      { id: 'combat', label: 'Combat', count: `${state.resources.sp} SP` },
      { id: 'diplomacy', label: 'Diplomacy', count: '+7' },
      { id: 'skills', label: 'Saves & Skills', count: '18' },
      { id: 'relationships', label: 'NPCs', count: String(state.relationships.length) },
      { id: 'memory', label: 'Memory', count: String(state.memories.length) },
      { id: 'inventory', label: 'Pack', count: String(state.inventory.length) },
      { id: 'log', label: 'Log', count: String(state.log.length) }
    ];

    return tabs.map(function (t) {
      const active = state.ui.activeTab === t.id;
      return `
        <button
          type="button"
          role="tab"
          id="tab-${t.id}"
          class="nav-pill ${active ? 'active' : ''}"
          aria-selected="${active}"
          data-action="select-tab"
          data-tab="${t.id}"
        >
          <span>${esc(t.label)}</span>
          <span class="nav-pill-count">${esc(t.count)}</span>
        </button>
      `;
    }).join('');
  }

  // =========================================================================
  // Shared Helpers: 5.5e Turn Bar + Linked Compact Spell Card + Roll Mode Bar
  // =========================================================================
  function renderTurnEconomyBar(state) {
    const t = (state.resources && state.resources.turn) || {
      actionUsed: false,
      bonusUsed: false,
      reactionUsed: false,
      slotSpellCast: false,
      quickenUsed: false
    };
    const slotLocked = t.slotSpellCast || t.quickenUsed;
    return `
      <div class="turn-bar" aria-label="5.5e Turn Economy (tap any chip to toggle)">
        <button type="button" class="turn-chip ${t.actionUsed ? 'spent' : ''}" data-action="toggle-turn-flag" data-flag="actionUsed" title="Toggle Action">Act ${t.actionUsed ? '✗' : '✓'}</button>
        <button type="button" class="turn-chip ${t.bonusUsed ? 'spent' : ''}" data-action="toggle-turn-flag" data-flag="bonusUsed" title="Toggle Bonus Action">Bonus ${t.bonusUsed ? '✗' : '✓'}</button>
        <button type="button" class="turn-chip ${t.reactionUsed ? 'spent' : ''}" data-action="toggle-turn-flag" data-flag="reactionUsed" title="Toggle Reaction">React ${t.reactionUsed ? '✗' : '✓'}</button>
        <button type="button" class="turn-chip ${slotLocked ? 'slot-spent' : ''}" data-action="toggle-turn-flag" data-flag="slotSpellCast" title="5.5e: Max 1 spell slot per turn">${slotLocked ? 'Slot 1/1' : 'Slot 0/1'}</button>
        <button type="button" class="turn-next-btn" data-action="next-turn" title="Reset turn actions, 1-slot limit, and Shield">Next Turn ↻</button>
      </div>
    `;
  }

  function renderCompactSpell(spell, state, engine, paneContext) {
    const r = state.resources;
    const elig = engine.getSpellEligibility(spell);
    const isConc = r.concentration === spell.name;
    const lvlBadge = spell.level === 0 ? 'C' : `L${spell.level}`;
    const hasUpcast = spell.level > 0 && (spell.upcastMax || 4) > spell.level;

    let upcastSelectHtml = '';
    if (hasUpcast) {
      const maxLvl = spell.upcastMax || 4;
      const opts = [];
      for (let l = spell.level; l <= maxLvl; l++) {
        const s = r.slots[l];
        const empty = !s || s.current < 1;
        opts.push(`<option value="${l}" ${l === elig.defaultSlot ? 'selected' : ''} ${empty ? 'disabled' : ''}>L${l} (${s ? s.current : 0})</option>`);
      }
      upcastSelectHtml = `
        <select class="upcast-select" style="min-height:32px;padding:2px 6px;font-size:0.75rem;" data-upcast-for="${spell.id}-${paneContext}" aria-label="Cast level for ${esc(spell.name)}" ${elig.availableSlots.length === 0 ? 'disabled' : ''}>
          ${opts.join('')}
        </select>
      `;
    }

    const primaryTag = (spell.tags && spell.tags[0]) ? spell.tags[0] : spell.castTime;
    const tagCls = /Fire|Affinity/i.test(primaryTag) ? 'fire' : /Conc/i.test(primaryTag) ? 'conc' : '';

    let mirrorMini = '';
    if (spell.mirrorImageHelper && r.mirrorImages > 0) {
      mirrorMini = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:rgba(12,15,34,0.65);padding:5px 8px;border-radius:6px;border:1px solid rgba(242,191,76,0.28);">
          <span style="font-size:0.76rem;font-weight:700;">Dupes: <strong style="font-family:var(--font-mono);color:var(--brass-bright);">${r.mirrorImages}/3</strong></span>
          <div style="display:flex;gap:4px;">
            <button type="button" class="tiny-pm" style="padding:0 8px;" data-action="mirror-delta" data-delta="-1">−</button>
            <button type="button" class="tiny-pm" style="padding:0 8px;" data-action="mirror-delta" data-delta="1">+</button>
            <button type="button" class="btn btn-sm btn-brass" style="min-height:28px;padding:2px 8px;font-size:0.74rem;" data-action="mirror-check">Redirect d20</button>
          </div>
        </div>
      `;
    }

    const castLabel = spell.attackBonus ? 'Cast & Roll' : 'Cast';
    const subtleLabel = elig.canSubtle ? 'Subtle (1)' : `Subtle · ${elig.subtleReason}`;
    const quickenLabel = elig.canQuicken ? 'Quicken (2)' : `Quicken · ${elig.quickenReason}`;

    return `
      <article class="spell-compact ${isConc ? 'is-conc-active' : ''} ${elig.cardDisabled ? 'is-unavailable' : ''}" aria-disabled="${elig.cardDisabled}">
        <div class="spell-compact-top">
          <div class="spell-compact-title">
            <span class="spell-lvl-badge ${spell.level === 0 ? 'cantrip' : ''}">${lvlBadge}</span>
            <h3 class="spell-name" style="font-size:0.96rem;">${esc(spell.name)}</h3>
            ${elig.cardDisabled
              ? `<span class="spell-lock-badge">🔒 ${esc(elig.cardReason)}</span>`
              : `${elig.isUpcastOnly ? `<span class="spell-upcast-badge">Upcast L${elig.defaultSlot}</span>` : `<span class="chip-tag ${tagCls}">${esc(primaryTag)}</span>`}${elig.isOffTurnReactionHint ? '<span class="chip-tag">Off-Turn React</span>' : ''}`}
            ${isConc ? '<span class="chip-tag conc">Conc</span>' : ''}
          </div>
          ${upcastSelectHtml}
        </div>

        ${mirrorMini}

        <div class="spell-actions" style="padding-top:4px;border-top:none;">
          <button type="button" class="btn btn-sm btn-primary" style="min-height:35px;" data-action="cast-spell" data-spell-id="${spell.id}" data-pane="${paneContext}" data-meta="" ${!elig.canCastNormal ? 'disabled' : ''} title="${esc(elig.normalReason || 'Cast spell')}">
            ${elig.canCastNormal ? castLabel : esc(elig.normalReason)}
          </button>
          <button type="button" class="meta-btn subtle" style="min-height:35px;" data-action="cast-spell" data-spell-id="${spell.id}" data-pane="${paneContext}" data-meta="subtle" ${!elig.canSubtle ? 'disabled' : ''} title="${esc(elig.subtleReason || 'Subtle Spell (1 SP)')}">
            ${elig.canSubtle ? 'Subtle (1)' : esc(subtleLabel)}
          </button>
          <button type="button" class="meta-btn" style="min-height:35px;" data-action="cast-spell" data-spell-id="${spell.id}" data-pane="${paneContext}" data-meta="quicken" ${!elig.canQuicken ? 'disabled' : ''} title="${esc(elig.quickenReason || 'Quickened Spell (2 SP)')}">
            ${elig.canQuicken ? 'Quicken (2)' : esc(quickenLabel)}
          </button>
        </div>

        <details class="spell-details-box">
          <summary>
            <span>${esc(spell.castTime)} · ${esc(spell.range)} · ${esc(spell.duration)}</span>
            <span style="margin-left:auto;color:var(--brass-bright);font-weight:700;">Rules ▾</span>
          </summary>
          <div class="spell-details-body">
            <div>${esc(spell.summary)}</div>
            <div style="margin-top:5px;display:flex;gap:4px;flex-wrap:wrap;">
              <span class="chip-tag">${esc(spell.components)}</span>
              ${(spell.tags || []).map(function (t) { return `<span class="chip-tag">${esc(t)}</span>`; }).join('')}
            </div>
          </div>
        </details>
      </article>
    `;
  }

  function renderRollModeBar(state) {
    const mode = state.ui.rollMode || 'normal';
    const luck = state.resources.luck;
    return `
      <div class="roll-mode-bar" role="group" aria-label="Roll Mode">
        <button type="button" class="mode-btn ${mode === 'normal' ? 'active-normal' : ''}" data-action="set-roll-mode" data-mode="normal">Normal</button>
        <button type="button" class="mode-btn ${mode === 'advantage' ? 'active-advantage' : ''}" data-action="set-roll-mode" data-mode="advantage">Adv</button>
        <button type="button" class="mode-btn ${mode === 'disadvantage' ? 'active-disadvantage' : ''}" data-action="set-roll-mode" data-mode="disadvantage">Dis</button>
        <button type="button" class="mode-btn ${mode === 'lucky' ? 'active-lucky' : ''}" data-action="set-roll-mode" data-mode="lucky" ${luck < 1 && mode !== 'lucky' ? 'disabled' : ''}>🍀 Luck (${luck})</button>
      </div>
    `;
  }

  function renderLastRollStrip(state) {
    const last = state.lastRoll;
    if (!last) return '';
    const r = state.resources;
    return `
      <div class="last-roll-banner" style="padding:8px 10px;">
        <div style="min-width:0;">
          <div style="font-weight:700;font-size:0.86rem;color:#fff8ea;">${esc(last.label)} <span style="font-family:var(--font-mono);color:#c2d0da;font-size:0.76rem;">[${last.dice.join(', ')}] ${signed(last.mod)}</span></div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          <span class="last-roll-total" style="font-size:1.2rem;">${last.total}</span>
          <button type="button" class="btn btn-sm btn-brass" style="min-height:30px;padding:3px 8px;font-size:0.74rem;" data-action="spend-luck-last" ${r.luck < 1 ? 'disabled' : ''}>
            🍀 Reroll (${r.luck})
          </button>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Pane 1: Combat (Instant Cockpit — Zero Scroll to Cast!)
  // =========================================================================
  function renderCombatPane(state, engine) {
    const r = state.resources;
    const sub = state.ui.combatSub || 'spells';
    const spellFilter = state.ui.combatSpellFilter || 'all';
    const consumables = state.inventory.filter(function (i) { return Boolean(i.potionType); });
    const potionTotal = consumables.reduce(function (acc, i) { return acc + (i.qty || 0); }, 0);

    const combatSpells = Canon.SPELLS.filter(function (s) {
      if (!s.panes.includes('combat')) return false;
      if (spellFilter === 'cantrip') return s.level === 0;
      if (spellFilter === 'attack') return Boolean(s.attackBonus || s.saveDC);
      if (spellFilter === 'utility') return !s.attackBonus && !s.saveDC;
      return true;
    });

    // Compact 2-Row Resource Ribbon
    const ribbonHtml = `
      <section class="compact-ribbon" aria-label="Spell Slots and Sorcery Pools">
        <div class="mini-slot-row">
          ${[1, 2, 3, 4].map(function (lvl) {
            const s = r.slots[lvl];
            return `
              <div class="mini-slot-tile ${s.current === 0 ? 'empty' : ''}">
                <span class="mini-slot-lbl">L${lvl} Slot</span>
                <span class="mini-slot-val">${s.current}/${s.max}</span>
                <div class="mini-slot-btns">
                  <button type="button" class="tiny-pm" data-action="slot-delta" data-level="${lvl}" data-delta="-1" aria-label="Spend L${lvl}">−</button>
                  <button type="button" class="tiny-pm" data-action="slot-delta" data-level="${lvl}" data-delta="1" aria-label="Recover L${lvl}">+</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="mini-pool-row">
          <div class="mini-pool-tile">
            <div class="mini-pool-head"><span class="mini-slot-lbl" style="color:#ff9c80;">SP</span><span class="mini-slot-val">${r.sp}/${r.maxSp}</span></div>
            <div class="mini-slot-btns">
              <button type="button" class="tiny-pm" data-action="sp-delta" data-delta="-1">−</button>
              <button type="button" class="tiny-pm" data-action="sp-delta" data-delta="1">+</button>
            </div>
          </div>
          <div class="mini-pool-tile">
            <div class="mini-pool-head"><span class="mini-slot-lbl" style="color:#72f7e4;">Luck</span><span class="mini-slot-val">${r.luck}/${r.maxLuck}</span></div>
            <div class="mini-slot-btns">
              <button type="button" class="tiny-pm" data-action="luck-delta" data-delta="-1">−</button>
              <button type="button" class="tiny-pm" data-action="luck-delta" data-delta="1">+</button>
            </div>
          </div>
          <div class="mini-pool-tile">
            <div class="mini-pool-head"><span class="mini-slot-lbl" style="color:#d6b8ff;">HD d6</span><span class="mini-slot-val">${r.hd}/${r.maxHd}</span></div>
            <div class="mini-slot-btns">
              <button type="button" class="tiny-pm" data-action="hd-delta" data-delta="-1">−</button>
              <button type="button" class="tiny-pm" data-action="roll-hd" title="Roll 1d6+1 Heal" ${r.hd < 1 ? 'disabled' : ''}>🎲</button>
            </div>
          </div>
        </div>

        <div class="quick-action-strip">
          <button type="button" class="btn btn-brass" data-action="roll-check" data-label="Initiative" data-mod="${state.meta.initiative}" data-mode="normal" data-cat="Combat">Init +${state.meta.initiative}</button>
          <button type="button" class="btn" data-action="roll-check" data-label="Concentration Save (CON)" data-mod="4" data-mode="normal" data-cat="Combat">CON +4</button>
          <button type="button" class="btn ${r.fireResistanceActive ? 'btn-ember' : ''}" data-action="toggle-fire-res" data-spend="true">${r.fireResistanceActive ? '🔥 Res ON' : '🔥 Res 1SP'}</button>
          <button type="button" class="btn" data-action="spend-luck-last" ${r.luck < 1 ? 'disabled' : ''}>🍀 Reroll</button>
        </div>
        ${renderTurnEconomyBar(state)}
      </section>
    `;

    const subTabsHtml = `
      <div class="sub-tabs" role="tablist">
        <button type="button" class="sub-tab ${sub === 'spells' ? 'active' : ''}" data-action="set-combat-sub" data-sub="spells">Spells (${Canon.SPELLS.filter(function (s) { return s.panes.includes('combat'); }).length})</button>
        <button type="button" class="sub-tab ${sub === 'status' ? 'active' : ''}" data-action="set-combat-sub" data-sub="status">Flex & Status</button>
        <button type="button" class="sub-tab ${sub === 'potions' ? 'active' : ''}" data-action="set-combat-sub" data-sub="potions">Potions (${potionTotal})</button>
      </div>
    `;

    let subBodyHtml = '';
    if (sub === 'spells') {
      subBodyHtml = `
        <div class="filter-pills">
          <button type="button" class="filter-pill ${spellFilter === 'all' ? 'active' : ''}" data-action="set-spell-filter" data-filter="all">All</button>
          <button type="button" class="filter-pill ${spellFilter === 'cantrip' ? 'active' : ''}" data-action="set-spell-filter" data-filter="cantrip">Cantrips</button>
          <button type="button" class="filter-pill ${spellFilter === 'attack' ? 'active' : ''}" data-action="set-spell-filter" data-filter="attack">Attack / Save</button>
          <button type="button" class="filter-pill ${spellFilter === 'utility' ? 'active' : ''}" data-action="set-spell-filter" data-filter="utility">Def / Move</button>
        </div>
        <div class="spell-grid">
          ${combatSpells.map(function (s) { return renderCompactSpell(s, state, engine, 'combat'); }).join('')}
        </div>
      `;
    } else if (sub === 'status') {
      const concSpells = Canon.SPELLS.filter(function (s) { return s.concentration; });
      const concOptions = ['<option value="">None</option>'].concat(
        concSpells.map(function (s) {
          return `<option value="${esc(s.name)}" ${r.concentration === s.name ? 'selected' : ''}>${esc(s.name)}</option>`;
        })
      ).join('');
      const conditionsHtml = Canon.CONDITIONS.map(function (c) {
        const active = r.conditions.includes(c);
        return `<button type="button" class="cond-chip ${active ? 'active' : ''}" data-action="toggle-condition" data-cond="${esc(c)}" aria-pressed="${active}">${esc(c)}</button>`;
      }).join('');
      const deathSuccessDots = [1, 2, 3].map(function (i) {
        return `<button type="button" class="ds-dot success ${i <= r.deathSaves.successes ? 'filled' : ''}" data-action="toggle-death-save" data-kind="successes" data-idx="${i}" aria-label="Death save success ${i}"></button>`;
      }).join('');
      const deathFailDots = [1, 2, 3].map(function (i) {
        return `<button type="button" class="ds-dot fail ${i <= r.deathSaves.failures ? 'filled' : ''}" data-action="toggle-death-save" data-kind="failures" data-idx="${i}" aria-label="Death save failure ${i}"></button>`;
      }).join('');

      subBodyHtml = `
        <section class="ledger-card">
          <div class="card-title-row">
            <h2 class="card-title">Flexible Casting (Slot ↔ SP)</h2>
            <span class="card-subtitle">SP ${r.sp}/${r.maxSp}</span>
          </div>
          <div class="flex-cast-grid">
            <div class="flex-col">
              <h3 class="flex-col-title">Melt Slot → SP</h3>
              <div class="flex-btn-row">
                ${[1, 2, 3, 4].map(function (lvl) {
                  const disabled = r.slots[lvl].current < 1 || r.sp >= r.maxSp;
                  return `<button type="button" class="btn btn-sm" data-action="melt-slot" data-level="${lvl}" ${disabled ? 'disabled' : ''}>L${lvl} → +${lvl} SP</button>`;
                }).join('')}
              </div>
            </div>
            <div class="flex-col">
              <h3 class="flex-col-title">Create Slot ← SP</h3>
              <div class="flex-btn-row">
                ${[1, 2, 3, 4].map(function (lvl) {
                  const cost = Canon.FLEXIBLE_CASTING_CREATE_COSTS[lvl];
                  const disabled = r.sp < cost || r.slots[lvl].current >= r.slots[lvl].max;
                  return `<button type="button" class="btn btn-sm" data-action="create-slot" data-level="${lvl}" ${disabled ? 'disabled' : ''}>${cost} SP → L${lvl}</button>`;
                }).join('')}
              </div>
            </div>
          </div>
        </section>

        <section class="ledger-card">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
            <label for="conc-select" style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--brass-bright);">Conc:</label>
            <select id="conc-select" class="select" style="flex:1;min-width:130px;min-height:36px;padding:4px 8px;" data-action="set-conc">
              ${concOptions}
            </select>
            ${r.concentration ? `<button type="button" class="btn btn-sm btn-ghost" data-action="clear-conc">Clear</button>` : ''}
          </div>

          <div class="death-saves-row" style="margin-bottom:10px;">
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
              <div class="ds-group"><span style="font-size:0.74rem;font-weight:700;color:#6ef7e2;">Pass</span>${deathSuccessDots}</div>
              <div class="ds-group"><span style="font-size:0.74rem;font-weight:700;color:#ff9c8a;">Fail</span>${deathFailDots}</div>
            </div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn btn-sm btn-ember" data-action="roll-death-save">Death Save</button>
              <button type="button" class="btn btn-sm btn-ghost" data-action="reset-death-saves">Reset</button>
            </div>
          </div>

          <details class="accordion-card" ${r.conditions.length ? 'open' : ''}>
            <summary>
              <strong style="color:var(--brass-bright);font-size:0.84rem;">Conditions (${r.conditions.length || 'None'})</strong>
              <span class="card-subtitle">Tap to toggle ▾</span>
            </summary>
            <div class="accordion-body">
              ${r.conditions.length ? `<div style="margin-bottom:7px;"><button type="button" class="btn btn-sm btn-ghost" data-action="clear-conditions">Clear All</button></div>` : ''}
              <div class="cond-grid">${conditionsHtml}</div>
            </div>
          </details>
        </section>
      `;
    } else {
      subBodyHtml = `
        <section class="ledger-card brass-accent">
          <div class="card-title-row">
            <h2 class="card-title">Potions & Antivenom</h2>
            <span class="card-subtitle">Two-way synced with Pack</span>
          </div>
          <div class="potion-grid">
            ${consumables.map(function (p) {
              const btnLabel = p.healDice ? `Drink (${p.healDice}+${p.healFlat || 0})` : 'Administer';
              return `
                <div class="potion-card ${p.qty === 0 ? 'depleted' : ''}">
                  <div>
                    <div style="font-weight:700;font-size:0.86rem;">${esc(p.name)}</div>
                    <div style="font-size:0.74rem;color:var(--ink-muted);">Qty: <strong style="font-family:var(--font-mono);color:var(--brass-bright);">×${p.qty}</strong> · [${esc(p.location)}]</div>
                  </div>
                  <button type="button" class="btn btn-sm ${p.qty > 0 ? 'btn-sage' : ''}" data-action="use-consumable" data-id="${esc(p.id)}" ${p.qty <= 0 ? 'disabled' : ''}>
                    ${btnLabel}
                  </button>
                </div>
              `;
            }).join('') || '<p class="card-subtitle">No potions in pack.</p>'}
          </div>
        </section>
      `;
    }

    return `
      <div class="pane-section">
        ${renderLastRollStrip(state)}
        ${ribbonHtml}
        ${subTabsHtml}
        ${subBodyHtml}
      </div>
    `;
  }

  // =========================================================================
  // Pane 2: Diplomacy (Sub-Tabbed: Checks | Spells | Court Dossier)
  // =========================================================================
  function renderDiplomacyPane(state, engine) {
    const sub = state.ui.diplomacySub || 'checks';
    const dipSpells = Canon.SPELLS.filter(function (s) { return s.panes.includes('diplomacy'); });
    const dipSkills = Canon.DIPLOMACY_SKILL_IDS.map(function (id) {
      return Canon.SKILLS.find(function (s) { return s.id === id; });
    }).filter(Boolean);
    const tool = Canon.TOOLS[0];

    const subTabsHtml = `
      <div class="sub-tabs" role="tablist">
        <button type="button" class="sub-tab ${sub === 'checks' ? 'active' : ''}" data-action="set-dip-sub" data-sub="checks">Checks (8)</button>
        <button type="button" class="sub-tab ${sub === 'spells' ? 'active' : ''}" data-action="set-dip-sub" data-sub="spells">Spells (${dipSpells.length})</button>
        <button type="button" class="sub-tab ${sub === 'dossier' ? 'active' : ''}" data-action="set-dip-sub" data-sub="dossier">Court Dossier</button>
      </div>
    `;

    let bodyHtml = '';
    if (sub === 'checks') {
      const items = dipSkills.concat([{ id: tool.id, name: tool.name, ability: tool.ability, mod: tool.mod, prof: true }]);
      bodyHtml = `
        ${renderRollModeBar(state)}
        <section class="ledger-card">
          <div class="card-title-row" style="margin-bottom:7px;">
            <h2 class="card-title">Tap Any Check to Roll</h2>
            <span class="card-subtitle">Uses active mode above</span>
          </div>
          <div class="compact-skill-grid">
            ${items.map(function (sk) {
              return `
                <button type="button" class="compact-skill-btn ${sk.prof ? 'proficient' : ''}" data-action="roll-mode-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}">
                  <div>
                    <div class="compact-skill-name">${esc(sk.name)}</div>
                    <div class="compact-skill-sub">${sk.ability}${sk.prof ? ' · ★' : ''}${sk.passive ? ' · P' + sk.passive : ''}</div>
                  </div>
                  <span class="skill-mod-badge" style="min-width:34px;font-size:0.84rem;">${signed(sk.mod)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </section>
      `;
    } else if (sub === 'spells') {
      bodyHtml = `
        <section class="compact-ribbon" style="padding:7px 8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-family:var(--font-mono);font-size:0.75rem;color:var(--brass-bright);">
            <span>Slots: L1 ${state.resources.slots[1].current}/${state.resources.slots[1].max} · L2 ${state.resources.slots[2].current}/${state.resources.slots[2].max} · L3 ${state.resources.slots[3].current}/${state.resources.slots[3].max} · L4 ${state.resources.slots[4].current}/${state.resources.slots[4].max}</span>
            <span style="color:#ff9c80;">SP ${state.resources.sp}/${state.resources.maxSp}</span>
          </div>
          ${renderTurnEconomyBar(state)}
        </section>
        <div class="spell-grid">
          ${dipSpells.map(function (s) { return renderCompactSpell(s, state, engine, 'diplomacy'); }).join('')}
        </div>
      `;
    } else {
      const lineage = Canon.ROYAL_LINEAGE;
      const genTwoHtml = lineage.generationTwo.map(function (member) {
        const childrenHtml = member.children ? `
          <div class="lineage-sub">
            ${member.children.map(function (ch) {
              return `
                <div class="lineage-leaf">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;">
                    <strong>${esc(ch.name)}</strong>
                    ${renderTag(ch.tag)}
                  </div>
                  <div style="color:var(--ink-muted);margin-top:2px;">${esc(ch.note)}</div>
                </div>
              `;
            }).join('')}
          </div>
        ` : '';
        return `
          <div class="lineage-node">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;">
              <strong>${esc(member.name)}</strong>
              ${renderTag(member.tag)}
            </div>
            <div style="font-size:0.78rem;color:var(--ink-secondary);margin-top:3px;">${esc(member.note)}</div>
            ${childrenHtml}
          </div>
        `;
      }).join('');

      bodyHtml = `
        <section class="ledger-card brass-accent">
          <div class="field">
            <label for="court-notes-input">Live Sol Cañar Court Notes (Auto-Saved)</label>
            <textarea id="court-notes-input" class="textarea" data-action="court-notes-input" placeholder="Jot NPC tells, promises, court factions...">${esc(state.courtNotes)}</textarea>
          </div>
        </section>

        <details class="accordion-card" open>
          <summary>
            <strong style="color:var(--brass-bright);">Active Court & Sanctuary Hooks</strong>
            <span class="card-subtitle">Day 10 · ▾</span>
          </summary>
          <div class="accordion-body" style="display:flex;flex-direction:column;gap:6px;">
            <div><strong>Day 10 Cliffhanger:</strong> Upstairs in the Great Baobab Trance Chamber — <strong>2 Druids in a trance</strong> surrounded by <strong>6 baby & 2 big Elemental Mephits</strong>.</div>
            <div><strong>2-Week River Contradiction:</strong> Head Druid Umberto (present at council) said the Druid Guild ritual began ~5 days ago, yet the <strong>Rio Espera</strong> began shifting ~2 weeks ago.</div>
            <div><strong>East Gardens Book Meetup:</strong> Private meeting between <strong>Teagan & Princess Inesa</strong> over the rune-to-spell book upon return.</div>
            <div><strong>Master Alvaro (Tier 5):</strong> Bring <em>Shattered Brass Shards</em> after surviving the Baobab (needs Leonx Knight endorsement).</div>
          </div>
        </details>

        <details class="accordion-card">
          <summary>
            <strong style="color:var(--brass-bright);">Royal Lineage & Succession (Year 1701)</strong>
            <span class="card-subtitle">Marisol → Hernando… ▾</span>
          </summary>
          <div class="accordion-body">
            <div class="lineage-root">
              <strong>${esc(lineage.matriarch.name)}</strong> — <span style="font-size:0.78rem;color:#cfd9e0;">${esc(lineage.matriarch.role)}</span>
            </div>
            <div class="lineage-children">${genTwoHtml}</div>
          </div>
        </details>

        <details class="accordion-card">
          <summary>
            <strong style="color:var(--brass-bright);">Druid Guild Handouts (3)</strong>
            <span class="card-subtitle">OCR & Forgery Flags ▾</span>
          </summary>
          <div class="accordion-body" style="display:flex;flex-direction:column;gap:7px;">
            ${Canon.DRUID_HANDOUTS.map(function (h) {
              return `
                <div style="background:rgba(11,14,34,0.65);border:1px solid rgba(242,191,76,0.24);border-radius:8px;padding:8px 10px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;margin-bottom:4px;">
                    <strong style="font-family:var(--font-display);font-size:0.9rem;color:#fff8ea;">${esc(h.title)}</strong>
                    <div style="display:flex;gap:4px;flex-wrap:wrap;">${renderTag(h.tag)}${renderTag(h.secondaryTag)}</div>
                  </div>
                  <div style="font-size:0.79rem;color:var(--ink-secondary);">${esc(h.summary)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </details>

        <details class="accordion-card">
          <summary>
            <strong style="color:var(--brass-bright);">Sol Cañar 8 Vertical City Tiers</strong>
            <span class="card-subtitle">Tier 8 → Tier 1 ▾</span>
          </summary>
          <div class="accordion-body" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px;">
            ${(Canon.SOL_CANAR_TIERS || []).map(function (t) {
              return `
                <div style="background:rgba(11,14,34,0.65);border:1px solid rgba(242,191,76,0.22);border-radius:6px;padding:7px 9px;font-size:0.76rem;">
                  <div style="display:flex;justify-content:space-between;gap:4px;"><strong>${esc(t.name)}</strong><span style="font-family:var(--font-mono);color:var(--brass-bright);">${esc(t.tier)}</span></div>
                  <div style="color:#ff9c8a;font-weight:700;font-size:0.7rem;">${esc(t.security)}</div>
                  <div style="color:var(--ink-secondary);margin-top:2px;">${esc(t.landmarks)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </details>
      `;
    }

    return `
      <div class="pane-section">
        ${renderLastRollStrip(state)}
        ${subTabsHtml}
        ${bodyHtml}
      </div>
    `;
  }

  // =========================================================================
  // Pane 3: Saves & Skills (Single-Screen 3x2 Saves + 2-Column Tap Skills)
  // =========================================================================
  function renderSkillsPane(state) {
    const tool = Canon.TOOLS[0];
    const sortedSkills = Canon.SKILLS.slice();
    if (state.ui.skillSort === 'prof') {
      sortedSkills.sort(function (a, b) {
        if (a.prof !== b.prof) return a.prof ? -1 : 1;
        return b.mod - a.mod || a.name.localeCompare(b.name);
      });
    } else if (state.ui.skillSort === 'ability') {
      const order = { STR: 0, DEX: 1, CON: 2, INT: 3, WIS: 4, CHA: 5 };
      sortedSkills.sort(function (a, b) {
        return order[a.ability] - order[b.ability] || a.name.localeCompare(b.name);
      });
    } else {
      sortedSkills.sort(function (a, b) { return a.name.localeCompare(b.name); });
    }

    return `
      <div class="pane-section">
        ${renderLastRollStrip(state)}
        ${renderRollModeBar(state)}

        <!-- 3x2 Saving Throws Grid (1-Tap using Active Mode) -->
        <section class="ledger-card" style="padding:10px;">
          <div class="card-title-row" style="margin-bottom:7px;">
            <h2 class="card-title" style="font-size:0.96rem;">Saving Throws (3×2 · Tap to Roll)</h2>
            <span class="card-subtitle">CON +4★ · CHA +7★</span>
          </div>
          <div class="saves-grid">
            ${Canon.ABILITIES.map(function (ab) {
              return `
                <button type="button" class="save-tile ${ab.saveProf ? 'proficient' : ''}" style="text-align:left;" data-action="roll-mode-check" data-label="${ab.key} Save" data-mod="${ab.saveMod}">
                  <div class="save-head" style="width:100%;">
                    <span class="save-abbr">${ab.key}${ab.saveProf ? '★' : ''} <span style="font-weight:600;font-size:0.66rem;color:#b7a8cc;">(${ab.score})</span></span>
                    <span class="save-mod">${signed(ab.saveMod)}</span>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <!-- Thieves' Tools + All 18 Skills (2-Column Compact Grid!) -->
        <section class="ledger-card" style="padding:10px;">
          <div class="card-title-row" style="margin-bottom:8px;">
            <div>
              <h2 class="card-title" style="font-size:0.96rem;">Skills & Thieves' Tools</h2>
              <div class="card-subtitle">Passive Perc 11 · Insight 11 · Tap any tile to roll</div>
            </div>
            <div class="filter-pills">
              <button type="button" class="filter-pill ${state.ui.skillSort === 'prof' ? 'active' : ''}" style="min-height:30px;padding:3px 9px;" data-action="set-skill-sort" data-sort="prof">Prof ★</button>
              <button type="button" class="filter-pill ${state.ui.skillSort === 'alpha' ? 'active' : ''}" style="min-height:30px;padding:3px 9px;" data-action="set-skill-sort" data-sort="alpha">A–Z</button>
              <button type="button" class="filter-pill ${state.ui.skillSort === 'ability' ? 'active' : ''}" style="min-height:30px;padding:3px 9px;" data-action="set-skill-sort" data-sort="ability">Stat</button>
            </div>
          </div>

          <div class="compact-skill-grid">
            <button type="button" class="compact-skill-btn proficient" data-action="roll-mode-check" data-label="${esc(tool.name)}" data-mod="${tool.mod}">
              <div>
                <div class="compact-skill-name">🗝 ${esc(tool.name)}</div>
                <div class="compact-skill-sub">DEX · Tool ★</div>
              </div>
              <span class="skill-mod-badge" style="min-width:34px;font-size:0.84rem;">${signed(tool.mod)}</span>
            </button>
            ${sortedSkills.map(function (sk) {
              return `
                <button type="button" class="compact-skill-btn ${sk.prof ? 'proficient' : ''}" data-action="roll-mode-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}">
                  <div>
                    <div class="compact-skill-name">${esc(sk.name)}</div>
                    <div class="compact-skill-sub">${sk.ability}${sk.prof ? ' · ★' : ''}</div>
                  </div>
                  <span class="skill-mod-badge" style="min-width:34px;font-size:0.84rem;">${signed(sk.mod)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Pane 4: Relationships (Compact Accordions + Collapsible Add Form)
  // =========================================================================
  function renderRelationshipsPane(state) {
    const activeFilter = state.ui.relationshipFilter || 'All';
    const filterPills = ['All'].concat(Canon.FACTIONS).map(function (f) {
      const shortLbl = f.replace('Sol Cañar Court & Guilds', 'Sol Cañar')
        .replace('Druid Guild / Great Baobab', 'Baobab / Druids')
        .replace('Empire / Diamond Guild HQ', 'Nock Hill / Guild')
        .replace('Maritime & Port Island', 'Maritime')
        .replace('Rivals / Threats', 'Threats');
      return `<button type="button" class="filter-pill ${activeFilter === f ? 'active' : ''}" style="min-height:32px;padding:4px 10px;" data-action="set-rel-filter" data-filter="${esc(f)}">${esc(shortLbl)}</button>`;
    }).join('');

    const factionsToRender = activeFilter === 'All' ? Canon.FACTIONS : [activeFilter];

    const groupsHtml = factionsToRender.map(function (faction) {
      const members = state.relationships.filter(function (c) { return c.faction === faction; });
      if (!members.length) return '';
      return `
        <section class="ledger-card" style="padding:10px;">
          <div class="card-title-row" style="margin-bottom:7px;">
            <h3 class="card-title" style="font-size:0.95rem;">${esc(faction)}</h3>
            <span class="card-subtitle">${members.length}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${members.map(function (c) {
              return `
                <details class="accordion-card">
                  <summary>
                    <div style="min-width:0;">
                      <strong style="font-family:var(--font-display);font-size:0.94rem;color:#fff8ea;">${esc(c.name)}</strong>
                      <div style="font-size:0.73rem;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.role)}</div>
                    </div>
                    <button type="button" class="stance-pill stance-${esc(c.stance)}" style="min-height:28px;padding:2px 9px;font-size:0.7rem;" data-action="cycle-stance" data-id="${esc(c.id)}" title="Cycle stance">
                      ${esc(c.stance)} ↻
                    </button>
                  </summary>
                  <div class="accordion-body">
                    <div style="margin-bottom:6px;">${renderTag(c.tag)}</div>
                    <p style="margin:0 0 8px;">${esc(c.notes)}</p>
                    <div style="display:flex;justify-content:flex-end;">
                      <button type="button" class="btn btn-sm btn-ghost" style="min-height:28px;font-size:0.72rem;" data-action="delete-contact" data-id="${esc(c.id)}">Remove</button>
                    </div>
                  </div>
                </details>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }).join('');

    return `
      <div class="pane-section">
        <div class="pill-nav" style="border-radius:var(--radius-md);padding:6px;border:1px solid rgba(242,191,76,0.28);">
          ${filterPills}
        </div>

        <details class="accordion-card" style="border-color:var(--brass);">
          <summary>
            <strong style="color:var(--brass-bright);">+ Add Live Contact</strong>
            <span class="card-subtitle">Tap to open ▾</span>
          </summary>
          <div class="accordion-body">
            <form class="dossier-form" data-form="add-contact">
              <div class="field"><label for="rel-name">Name</label><input id="rel-name" name="name" class="input" required placeholder="e.g. Court Archivist"></div>
              <div class="field"><label for="rel-role">Role</label><input id="rel-role" name="role" class="input" placeholder="e.g. East Gardens Contact"></div>
              <div class="field"><label for="rel-faction">Faction</label><select id="rel-faction" name="faction" class="select">${Canon.FACTIONS.map(function (f) { return `<option value="${esc(f)}">${esc(f)}</option>`; }).join('')}</select></div>
              <div class="field"><label for="rel-stance">Stance</label><select id="rel-stance" name="stance" class="select">${Canon.STANCES.map(function (s) { return `<option value="${esc(s)}" ${s === 'Neutral' ? 'selected' : ''}>${esc(s)}</option>`; }).join('')}</select></div>
              <div class="field"><label for="rel-tag">Canon Tag</label><select id="rel-tag" name="tag" class="select">${Canon.CANON_TAGS.map(function (t) { return `<option value="${esc(t)}">${esc(t)}</option>`; }).join('')}</select></div>
              <div class="field full"><label for="rel-notes">1st-Person Notes</label><textarea id="rel-notes" name="notes" class="textarea" placeholder="What Al Din knows or suspects..."></textarea></div>
              <div class="field full" style="flex-direction:row;justify-content:flex-end;"><button type="submit" class="btn btn-primary">+ Save Contact</button></div>
            </form>
          </div>
        </details>

        ${groupsHtml || '<div class="ledger-card"><p class="card-subtitle">No contacts in this filter.</p></div>'}
      </div>
    `;
  }

  // =========================================================================
  // Pane 5: Memory (Strict 1st-Person POV — Collapsible Entries & Composer)
  // =========================================================================
  function renderMemoryPane(state) {
    const activeFilter = state.ui.memoryFilter || 'All';
    const filterTags = ['All', 'Confirmed Fact', 'Season 1 Debrief', 'Personal Suspicion', 'Unconfirmed Hypothesis', 'Unconfirmed Rumor', 'OCR Uncertain — Verify'];

    const filtered = state.memories.filter(function (m) {
      if (activeFilter === 'All') return true;
      return m.tag === activeFilter || m.secondaryTag === activeFilter;
    });

    return `
      <div class="pane-section">
        <div class="pill-nav" style="border-radius:var(--radius-md);padding:6px;border:1px solid rgba(242,191,76,0.28);">
          ${filterTags.map(function (t) {
            return `<button type="button" class="filter-pill ${activeFilter === t ? 'active' : ''}" style="min-height:32px;padding:4px 10px;" data-action="set-mem-filter" data-filter="${esc(t)}">${esc(t)}</button>`;
          }).join('')}
        </div>

        <details class="accordion-card" style="border-color:var(--brass);">
          <summary>
            <strong style="color:var(--brass-bright);">+ Record 1st-Person Memory</strong>
            <span class="card-subtitle">Strict Al Din POV ▾</span>
          </summary>
          <div class="accordion-body">
            <form class="dossier-form" data-form="add-memory">
              <div class="field"><label for="mem-title">Title</label><input id="mem-title" name="title" class="input" required placeholder="e.g. Trance Chamber Fight"></div>
              <div class="field"><label for="mem-era">Era / Place</label><input id="mem-era" name="era" class="input" value="Sol Cañar (Year 1701) · Live"></div>
              <div class="field"><label for="mem-tag">Epistemic Tag</label><select id="mem-tag" name="tag" class="select">
                <option value="Confirmed Fact">Confirmed Fact</option>
                <option value="Personal Suspicion">Personal Suspicion</option>
                <option value="Unconfirmed Hypothesis">Unconfirmed Hypothesis</option>
                <option value="Unconfirmed Rumor">Unconfirmed Rumor</option>
                <option value="Season 1 Debrief">Season 1 Debrief</option>
                <option value="OCR Uncertain — Verify">OCR Uncertain — Verify</option>
              </select></div>
              <div class="field full"><label for="mem-text">First-Person Entry</label><textarea id="mem-text" name="text" class="textarea" required placeholder="Write strictly from Al Din's POV..."></textarea></div>
              <div class="field full" style="flex-direction:row;justify-content:flex-end;"><button type="submit" class="btn btn-primary">+ Save Memory</button></div>
            </form>
          </div>
        </details>

        <div style="display:flex;flex-direction:column;gap:8px;">
          ${filtered.map(function (m, idx) {
            const borderCls = m.tag === 'OCR Uncertain — Verify'
              ? 'tag-border-ocr'
              : m.tag === 'Season 1 Debrief'
                ? 'tag-border-debrief'
                : (m.tag === 'Personal Suspicion' || m.tag === 'Unconfirmed Hypothesis' || m.tag === 'Unconfirmed Rumor')
                  ? 'tag-border-suspicion'
                  : '';
            return `
              <details class="memory-card ${borderCls}" ${idx === 0 ? 'open' : ''}>
                <summary style="cursor:pointer;list-style:none;">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                    <div>
                      <strong style="font-family:var(--font-display);font-size:0.96rem;color:var(--brass-bright);">${esc(m.title)}</strong>
                      <div class="card-subtitle">${esc(m.era)}</div>
                    </div>
                    <div style="display:flex;gap:4px;flex-wrap:wrap;">${renderTag(m.tag)}${renderTag(m.secondaryTag)}</div>
                  </div>
                </summary>
                <p class="memory-body">${esc(m.text)}</p>
                <div style="display:flex;justify-content:flex-end;margin-top:6px;">
                  <button type="button" class="btn btn-sm btn-ghost" style="min-height:28px;font-size:0.72rem;" data-action="delete-memory" data-id="${esc(m.id)}">Delete</button>
                </div>
              </details>
            `;
          }).join('') || '<div class="ledger-card"><p class="card-subtitle">No memories match this tag.</p></div>'}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // Pane 6: Inventory (Compact Pack Rows + Collapsible Add & Slipstream Pitch)
  // =========================================================================
  function renderInventoryPane(state) {
    const activeFilter = state.ui.inventoryFilter || 'All';
    const locations = ['All'].concat(Canon.INVENTORY_LOCATIONS);
    const filtered = state.inventory.filter(function (item) {
      return activeFilter === 'All' || item.location === activeFilter;
    });
    const pitch = Canon.SLIPSTREAM_PITCH;

    return `
      <div class="pane-section">
        <div class="pill-nav" style="border-radius:var(--radius-md);padding:6px;border:1px solid rgba(242,191,76,0.28);">
          ${locations.map(function (loc) {
            return `<button type="button" class="filter-pill ${activeFilter === loc ? 'active' : ''}" style="min-height:32px;padding:4px 10px;" data-action="set-inv-filter" data-filter="${esc(loc)}">${esc(loc)}</button>`;
          }).join('')}
        </div>

        <div class="inv-list">
          ${filtered.map(function (item) {
            const slug = locSlug(item.location);
            const useBtn = item.potionType ? `
              <button type="button" class="btn btn-sm btn-sage" style="min-height:30px;padding:3px 9px;font-size:0.75rem;" data-action="use-consumable" data-id="${esc(item.id)}" ${item.qty < 1 ? 'disabled' : ''}>
                ${item.healDice ? 'Drink' : 'Use'}
              </button>
            ` : '';
            return `
              <div class="inv-compact-row loc-${slug}">
                <div class="inv-compact-top">
                  <div style="min-width:0;flex:1;">
                    <div class="inv-name" style="font-size:0.88rem;">
                      <span>${esc(item.name)}</span>
                      ${item.potionType ? '<span class="chip-tag fire" style="font-size:0.65rem;">Synced</span>' : ''}
                    </div>
                  </div>
                  <div class="inv-actions" style="gap:4px;">
                    <button type="button" class="tiny-pm" style="min-width:28px;min-height:28px;" data-action="item-qty" data-id="${esc(item.id)}" data-delta="-1">−</button>
                    <span style="font-family:var(--font-mono);font-weight:800;min-width:24px;text-align:center;font-size:0.84rem;">×${item.qty}</span>
                    <button type="button" class="tiny-pm" style="min-width:28px;min-height:28px;" data-action="item-qty" data-id="${esc(item.id)}" data-delta="1">+</button>
                    <button type="button" class="loc-pill loc-${slug}" style="min-height:28px;padding:2px 8px;font-size:0.7rem;" data-action="cycle-location" data-id="${esc(item.id)}">${esc(item.location)} ↻</button>
                    ${useBtn}
                  </div>
                </div>
                ${item.notes ? `<details class="spell-details-box"><summary><span style="color:#b7a8cc;font-size:0.72rem;">${esc(item.category || 'Gear')} · Notes ▾</span></summary><div class="spell-details-body" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;"><span>${esc(item.notes)}</span><button type="button" class="btn btn-sm btn-ghost" style="min-height:26px;font-size:0.7rem;" data-action="delete-item" data-id="${esc(item.id)}">Del</button></div></details>` : ''}
              </div>
            `;
          }).join('') || '<div class="ledger-card"><p class="card-subtitle">No items in this location.</p></div>'}
        </div>

        <details class="accordion-card" style="border-color:var(--brass);">
          <summary>
            <strong style="color:var(--brass-bright);">+ Add Item to Pack</strong>
            <span class="card-subtitle">Tap to open ▾</span>
          </summary>
          <div class="accordion-body">
            <form class="dossier-form" data-form="add-item">
              <div class="field"><label for="inv-name">Item Name</label><input id="inv-name" name="name" class="input" required placeholder="e.g. Signet Ring"></div>
              <div class="field"><label for="inv-qty">Qty</label><input id="inv-qty" name="qty" type="number" min="0" value="1" class="input"></div>
              <div class="field"><label for="inv-loc">Location</label><select id="inv-loc" name="location" class="select">${Canon.INVENTORY_LOCATIONS.map(function (loc) { return `<option value="${esc(loc)}" ${loc === 'In Pack' ? 'selected' : ''}>${esc(loc)}</option>`; }).join('')}</select></div>
              <div class="field"><label for="inv-potion-preset">Combat Potion Sync</label><select id="inv-potion-preset" name="potionPreset" class="select"><option value="">None</option><option value="regular">Healing (2d4+2)</option><option value="greater">Greater (4d4+4)</option><option value="antivenom">Antivenom</option></select></div>
              <div class="field full"><label for="inv-notes">Notes</label><input id="inv-notes" name="notes" class="input" placeholder="Provenance or properties..."></div>
              <div class="field full" style="flex-direction:row;justify-content:flex-end;"><button type="submit" class="btn btn-primary">+ Add Item</button></div>
            </form>
          </div>
        </details>

        <!-- Dedicated Unconfirmed Meta Pitch Card (Collapsible so it never crowds Pack) -->
        <details class="meta-pitch-card">
          <summary style="cursor:pointer;list-style:none;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:3px;">
                  ${renderTag(pitch.badge)}
                  <span style="font-size:0.7rem;font-weight:800;color:#ff9c8a;">NOT IN INVENTORY</span>
                </div>
                <strong style="font-family:var(--font-display);font-size:0.98rem;color:var(--brass-bright);">${esc(pitch.title)}</strong>
              </div>
              <span class="card-subtitle">Expand Pitch ▾</span>
            </div>
          </summary>
          <div style="margin-top:9px;padding-top:9px;border-top:1px dashed rgba(242,191,76,0.34);">
            <div class="card-subtitle" style="margin-bottom:6px;">${esc(pitch.status)}</div>
            <p style="margin:0 0 6px;font-size:0.82rem;">${esc(pitch.summary)}</p>
            <ul>${pitch.details.map(function (d) { return `<li>${esc(d)}</li>`; }).join('')}</ul>
            <button type="button" class="btn btn-sm btn-brass" data-action="copy-slipstream">Copy Pitch for DM Matteo</button>
          </div>
        </details>
      </div>
    `;
  }

  // =========================================================================
  // Pane 7: Log & Export (Sub-Tabbed: Live Log | Copy & Backup)
  // =========================================================================
  function renderLogPane(state, engine) {
    const sub = state.ui.logSub || 'feed';
    const activeFilter = state.ui.logFilter || 'All';
    const cats = ['All', 'Combat', 'Spells', 'Rolls', 'Rest', 'Inventory', 'Narrative'];
    const filtered = state.log.filter(function (entry) {
      return activeFilter === 'All' || entry.category === activeFilter;
    });

    const subTabsHtml = `
      <div class="sub-tabs" role="tablist">
        <button type="button" class="sub-tab ${sub === 'feed' ? 'active' : ''}" data-action="set-log-sub" data-sub="feed">Live Log (${state.log.length})</button>
        <button type="button" class="sub-tab ${sub === 'export' ? 'active' : ''}" data-action="set-log-sub" data-sub="export">Copy & Backup</button>
      </div>
    `;

    let bodyHtml = '';
    if (sub === 'feed') {
      bodyHtml = `
        <form class="ledger-card" style="padding:9px;display:flex;gap:6px;flex-wrap:wrap;" data-form="add-log">
          <input name="title" class="input" style="flex:1 1 160px;min-height:36px;padding:5px 9px;" required placeholder="Quick session note...">
          <input type="hidden" name="category" value="Narrative">
          <input type="hidden" name="detail" value="">
          <button type="submit" class="btn btn-sm btn-primary">+ Log</button>
        </form>

        <div class="pill-nav" style="border-radius:var(--radius-md);padding:6px;border:1px solid rgba(242,191,76,0.28);">
          ${cats.map(function (c) {
            return `<button type="button" class="filter-pill ${activeFilter === c ? 'active' : ''}" style="min-height:30px;padding:3px 9px;" data-action="set-log-filter" data-filter="${c}">${c}</button>`;
          }).join('')}
        </div>

        <div class="log-list">
          ${filtered.map(function (entry) {
            return `
              <article class="log-item cat-${esc(entry.category)}">
                <div class="log-head">
                  <span class="log-title">${esc(entry.title)}</span>
                  <span class="log-meta">[${esc(entry.category)}] · ${esc(entry.timestamp)}</span>
                </div>
                ${entry.detail ? `<p class="log-detail">${esc(entry.detail)}</p>` : ''}
              </article>
            `;
          }).join('') || '<div class="ledger-card"><p class="card-subtitle">No entries match this filter.</p></div>'}
        </div>
      `;
    } else {
      const statusMd = engine.buildStatusSnapshotMarkdown();
      const logMd = engine.buildSessionLogMarkdown();
      const dossierMd = engine.buildFullDossierMarkdown();
      const rawJson = engine.exportJsonString();

      bodyHtml = `
        <section class="ledger-card brass-accent">
          <div class="card-title-row">
            <h2 class="card-title">One-Tap Share & Backup</h2>
            <span class="card-subtitle">Schema v${Canon.SCHEMA_VERSION}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;">
            <button type="button" class="btn btn-primary" data-action="copy-preset" data-preset="status">Copy Snapshot</button>
            <button type="button" class="btn btn-brass" data-action="copy-preset" data-preset="log">Copy Session Log</button>
            <button type="button" class="btn" data-action="copy-preset" data-preset="dossier">Copy Full Dossier</button>
            <button type="button" class="btn" data-action="download-json">⬇ Download JSON</button>
            <button type="button" class="btn" data-action="open-modal" data-modal="json-io">⬆ Import JSON</button>
            <button type="button" class="btn btn-ember" data-action="clear-log">Clear Log</button>
          </div>
        </section>

        <details class="copy-drawer">
          <summary><span>Preview: Live Status Snapshot</span><span class="card-subtitle">▾</span></summary>
          <pre class="copy-pre">${esc(statusMd)}</pre>
        </details>
        <details class="copy-drawer">
          <summary><span>Preview: Session Log (Markdown)</span><span class="card-subtitle">▾</span></summary>
          <pre class="copy-pre">${esc(logMd)}</pre>
        </details>
        <details class="copy-drawer">
          <summary><span>Preview: Full Dossier (Markdown)</span><span class="card-subtitle">▾</span></summary>
          <pre class="copy-pre">${esc(dossierMd)}</pre>
        </details>
        <details class="copy-drawer">
          <summary><span>Preview: Raw JSON Backup</span><span class="card-subtitle">▾</span></summary>
          <pre class="copy-pre">${esc(rawJson)}</pre>
        </details>
      `;
    }

    return `
      <div class="pane-section">
        ${subTabsHtml}
        ${bodyHtml}
      </div>
    `;
  }

  // =========================================================================
  // Modals
  // =========================================================================
  function renderModal(modalType, state) {
    const r = state.resources;
    if (!modalType) return '';

    if (modalType === 'short-rest') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Short Rest — Hit Dice (1d6 + 1)</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
            <div class="res-box"><span class="res-label">HP</span><span class="res-val">${r.hp} / ${r.maxHp}</span></div>
            <div class="res-box"><span class="res-label">Hit Dice</span><span class="res-val">${r.hd} / ${r.maxHd}d6</span></div>
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button type="button" class="btn btn-sage" data-action="roll-hd" ${r.hd < 1 || r.hp >= r.maxHp ? 'disabled' : ''}>🎲 Roll 1d6 + 1</button>
            <button type="button" class="btn btn-ghost" data-action="close-modal">Done</button>
          </div>
        </div>
      `;
    }

    if (modalType === 'long-rest') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Confirm Long Rest</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <ul style="margin:0 0 10px;padding-left:18px;font-size:0.84rem;">
            <li>HP → <strong>${r.maxHp}/${r.maxHp}</strong> (Temp HP cleared)</li>
            <li>Slots → <strong>4 / 3 / 3 / 1</strong> · SP → <strong>7/7</strong> · Luck → <strong>3/3</strong></li>
            <li>Hit Dice → +3d6 (up to 7/7d6) · Clears Shield & Conc</li>
          </ul>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-sage" data-action="confirm-long-rest">Complete Long Rest</button>
          </div>
        </div>
      `;
    }

    if (modalType === 'temp-hp') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Temporary Hit Points</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <form data-form="set-temp-hp">
            <div class="field">
              <label for="temp-hp-val">Set Temp HP (Current: ${r.tempHp})</label>
              <input id="temp-hp-val" name="tempHp" type="number" min="0" value="${r.tempHp || 5}" class="input" required>
            </div>
            <div style="display:flex;gap:6px;margin-top:8px;">
              <button type="button" class="btn btn-sm" data-action="quick-temp" data-val="5">5</button>
              <button type="button" class="btn btn-sm" data-action="quick-temp" data-val="10">10</button>
              <button type="button" class="btn btn-sm" data-action="quick-temp" data-val="0">Clear (0)</button>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Apply</button>
            </div>
          </form>
        </div>
      `;
    }

    if (modalType === 'xp-adjust') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Adjust EXP (${r.xp.toLocaleString()} / ${r.xpNext.toLocaleString()})</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <form data-form="adjust-xp">
            <div class="field"><label for="xp-delta-input">Add or Subtract EXP</label><input id="xp-delta-input" name="delta" type="number" value="250" class="input" required></div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Apply EXP</button>
            </div>
          </form>
        </div>
      `;
    }

    if (modalType === 'gold-adjust') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Gold Purse (${r.gold.toLocaleString()} GP)</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <form data-form="adjust-gold">
            <div class="field"><label for="gold-delta-input">Add or Subtract GP</label><input id="gold-delta-input" name="delta" type="number" value="50" class="input" required></div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Update Gold</button>
            </div>
          </form>
        </div>
      `;
    }

    if (modalType === 'json-io') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">JSON Export & Import</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <button type="button" class="btn btn-primary" data-action="download-json">⬇ Download .json</button>
            <button type="button" class="btn" data-action="copy-preset" data-preset="json">Copy JSON</button>
          </div>
          <form data-form="import-json">
            <div class="field" style="margin-bottom:8px;"><label for="json-file-input">Import File</label><input id="json-file-input" type="file" accept=".json,application/json" class="input" data-action="import-json-file"></div>
            <div class="field"><label for="json-paste-input">Or Paste JSON</label><textarea id="json-paste-input" name="rawJson" class="textarea" style="font-family:var(--font-mono);font-size:0.75rem;"></textarea></div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Close</button>
              <button type="submit" class="btn btn-primary">Import JSON</button>
            </div>
          </form>
        </div>
      `;
    }

    if (modalType === 'reset-confirm') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Reset to Canonical Live State?</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <p style="margin:0 0 10px;font-size:0.84rem;color:var(--ink-secondary);">
            Restores HP 34/51, AC 16, EXP 26,008, 500 GP, SP 1/7, Luck 2/3, HD 5/7d6, Slots 1/0/3/1.
          </p>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="button" class="btn btn-ember" data-action="confirm-reset">Reset State</button>
          </div>
        </div>
      `;
    }

    return '';
  }

  function renderActivePane(state, engine) {
    switch (state.ui.activeTab) {
      case 'combat': return renderCombatPane(state, engine);
      case 'diplomacy': return renderDiplomacyPane(state, engine);
      case 'skills': return renderSkillsPane(state);
      case 'relationships': return renderRelationshipsPane(state);
      case 'memory': return renderMemoryPane(state);
      case 'inventory': return renderInventoryPane(state);
      case 'log': return renderLogPane(state, engine);
      default: return renderCombatPane(state, engine);
    }
  }

  global.AlDin = global.AlDin || {};
  global.AlDin.Render = {
    renderHud,
    renderPillNav,
    renderActivePane,
    renderModal,
    esc
  };
})(window);
