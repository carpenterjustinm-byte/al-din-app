/**
 * Al Din (al_din_app) — Modular DOM Renderers (HUD, Pill Nav, All 7 Panes, Modals, Toasts)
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

  function renderPips(current, max, extraClass) {
    let html = '';
    for (let i = 1; i <= max; i++) {
      html += `<span class="pip ${extraClass || ''} ${i <= current ? 'filled' : ''}" aria-hidden="true"></span>`;
    }
    return html;
  }

  // =========================================================================
  // 1. Primary Sticky HUD (Mobile-First Pocket Bar + Expandable Tools Tray)
  // =========================================================================
  function renderHud(state) {
    const r = state.resources;
    const ac = r.baseAc + (r.shieldActive ? 5 : 0);
    const hpPct = Math.max(0, Math.min(100, Math.round((r.hp / r.maxHp) * 100)));
    const hpTone = hpPct > 55 ? 'healthy' : hpPct > 25 ? 'wounded' : 'critical';
    const xpPct = Math.max(0, Math.min(100, Math.round((r.xp / r.xpNext) * 100)));
    const isCompact = state.ui.hudCompact === null
      ? (typeof window !== 'undefined' && window.innerWidth < 720)
      : Boolean(state.ui.hudCompact);

    const statusChips = [];
    statusChips.push(`<span class="hud-alert-pill meta-stat">SP ${r.sp}/${r.maxSp}</span>`);
    statusChips.push(`<span class="hud-alert-pill meta-stat">L1–4: ${r.slots[1].current}/${r.slots[2].current}/${r.slots[3].current}/${r.slots[4].current}</span>`);
    statusChips.push(`<span class="hud-alert-pill meta-stat" style="color:#f6d58b;">${r.gold.toLocaleString()} GP</span>`);
    if (r.concentration) {
      statusChips.push(`<span class="hud-alert-pill conc" title="Active Concentration">Conc: ${esc(r.concentration)}</span>`);
    }
    if (r.fireResistanceActive) {
      statusChips.push(`<span class="hud-alert-pill fire-res">Fire Res</span>`);
    }
    if (r.conditions.length) {
      statusChips.push(`<span class="hud-alert-pill cond">${esc(r.conditions.join(', '))}</span>`);
    }

    const expandedTray = isCompact ? '' : `
      <div class="hud-expanded-tray">
        <div class="hud-grid">
          <div class="hud-card">
            <div class="hud-card-head">
              <span class="hud-label">Experience</span>
              <span class="hud-val-sub">${xpPct}% → L8</span>
            </div>
            <div class="hud-val-mono" style="font-size:0.86rem;">${r.xp.toLocaleString()} <span style="color:#9eb0bc;font-weight:500;">/ ${r.xpNext.toLocaleString()}</span></div>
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

          <div class="hud-card">
            <div class="hud-card-head">
              <span class="hud-label">Luck & Hit Dice</span>
              <span class="hud-val-sub">DC 15 / +7</span>
            </div>
            <div class="hud-val-mono" style="font-size:0.86rem;">🍀 ${r.luck}/${r.maxLuck} · HD ${r.hd}/${r.maxHd}d6</div>
            <div class="hud-mini-actions">
              <button type="button" class="hud-mini-btn" data-action="spend-luck-last" ${r.luck < 1 ? 'disabled' : ''}>🍀 Reroll</button>
              <button type="button" class="hud-mini-btn" data-action="roll-hd" ${r.hd < 1 ? 'disabled' : ''}>1d6+1</button>
            </div>
          </div>

          <div class="hud-card">
            <div class="hud-card-head">
              <span class="hud-label">Temp HP & Save</span>
              <span class="hud-val-sub">CON +4</span>
            </div>
            <div class="hud-val-mono" style="font-size:0.86rem;color:${r.tempHp ? '#9fd5f5' : '#cfd9e0'};">Temp HP: ${r.tempHp}</div>
            <div class="hud-mini-actions">
              <button type="button" class="hud-mini-btn" data-action="open-modal" data-modal="temp-hp">+Temp</button>
              <button type="button" class="hud-mini-btn" data-action="roll-check" data-label="Concentration Save (CON)" data-mod="4" data-mode="normal" data-cat="Combat">Conc</button>
            </div>
          </div>
        </div>

        <div class="hud-util-bar">
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="short-rest">Short Rest</button>
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="long-rest">Long Rest</button>
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="json-io">JSON Backup</button>
          <button type="button" class="hud-btn danger" data-action="open-modal" data-modal="reset-confirm">Reset</button>
        </div>
      </div>
    `;

    return `
      <div class="hud-pocket-top">
        <div class="hud-identity">
          <div class="hud-crest" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffd98a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2c2.5 3.2 5 5.6 5 10a5 5 0 1 1-10 0c0-2.4 1.1-4.3 2.5-6 .3 1.8 1.5 2.7 2.5 2.7C11.4 6.6 11.4 4.1 12 2z"/>
            </svg>
          </div>
          <div class="hud-name-block">
            <h1 class="hud-name">${esc(state.meta.name)}</h1>
            <div class="hud-sub">Lvl 7 Sorcerer (Fire) · DC ${state.meta.spellSaveDC} / +${state.meta.spellAttackBonus}</div>
          </div>
        </div>

        <div class="hud-pocket-vitals">
          <div class="pocket-hp-badge" aria-label="Hit Points ${r.hp} of ${r.maxHp}">
            <span class="pocket-hp-val">${r.hp}<span style="color:#9eb0bc;font-weight:500;">/${r.maxHp}</span>${r.tempHp ? `<span style="color:#9fd5f5;font-size:0.75rem;">+${r.tempHp}</span>` : ''}</span>
            <div class="hp-bar-track"><div class="hp-bar-fill ${hpTone}" style="width:${hpPct}%;"></div></div>
          </div>
          <button type="button" class="pocket-shield-btn ${r.shieldActive ? 'active' : ''}" data-action="toggle-shield" aria-pressed="${r.shieldActive}" title="Toggle Shield (+5 AC)">
            ${r.shieldActive ? '🛡 21' : 'AC 16'}
          </button>
          <button type="button" class="pocket-expand-btn" data-action="toggle-hud-compact" aria-expanded="${!isCompact}" title="Expand or minimize HUD tools">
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

      <div class="hud-status-chips">
        ${statusChips.join('')}
      </div>

      ${expandedTray}
    `;
  }

  // =========================================================================
  // 2. Single-Row Sliding Pill Navigation
  // =========================================================================
  function renderPillNav(state) {
    const tabs = [
      { id: 'combat', label: 'Combat', count: `${state.resources.sp} SP` },
      { id: 'diplomacy', label: 'Diplomacy', count: '+7 CHA' },
      { id: 'skills', label: 'Saves & Skills', count: '18' },
      { id: 'relationships', label: 'Relationships', count: String(state.relationships.length) },
      { id: 'memory', label: 'Memory', count: String(state.memories.length) },
      { id: 'inventory', label: 'Inventory', count: String(state.inventory.length) },
      { id: 'log', label: 'Log & Export', count: String(state.log.length) }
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
  // Helper: Shared Spell Tile Renderer (with inline Subtle 1 SP & Quicken 2 SP)
  // =========================================================================
  function renderSpellTile(spell, state, paneContext) {
    const r = state.resources;
    const isConc = r.concentration === spell.name;
    const lvlBadge = spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`;
    const hasUpcast = spell.level > 0 && spell.upcastMax && spell.upcastMax > spell.level;

    let upcastSelectHtml = '';
    if (hasUpcast) {
      let defaultLevel = spell.level;
      if (r.slots[defaultLevel] && r.slots[defaultLevel].current === 0) {
        for (let l = spell.level + 1; l <= spell.upcastMax; l++) {
          if (r.slots[l] && r.slots[l].current > 0) {
            defaultLevel = l;
            break;
          }
        }
      }
      const opts = [];
      for (let l = spell.level; l <= spell.upcastMax; l++) {
        const s = r.slots[l];
        opts.push(`<option value="${l}" ${l === defaultLevel ? 'selected' : ''}>L${l} (${s.current}/${s.max})</option>`);
      }
      upcastSelectHtml = `
        <select class="upcast-select" data-upcast-for="${spell.id}-${paneContext}" aria-label="Cast level for ${esc(spell.name)}">
          ${opts.join('')}
        </select>
      `;
    }

    const tagsHtml = (spell.tags || []).map(function (t) {
      const cls = /Fire|Affinity/i.test(t) ? 'fire' : /Conc/i.test(t) ? 'conc' : '';
      return `<span class="chip-tag ${cls}">${esc(t)}</span>`;
    }).join('');

    let extraHelperHtml = '';
    if (spell.mirrorImageHelper) {
      extraHelperHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:var(--parchment-card-alt);padding:6px 8px;border-radius:6px;border:1px solid var(--parchment-border);">
          <span style="font-size:0.76rem;font-weight:700;">Duplicates: <strong style="font-family:var(--font-mono);">${r.mirrorImages}/3</strong></span>
          <div style="display:flex;gap:4px;">
            <button type="button" class="btn-icon" data-action="mirror-delta" data-delta="-1" title="Destroy 1 duplicate">−</button>
            <button type="button" class="btn-icon" data-action="mirror-delta" data-delta="1" title="Add duplicate">+</button>
            <button type="button" class="btn btn-sm" data-action="mirror-check" ${r.mirrorImages <= 0 ? 'disabled' : ''}>Redirect d20</button>
          </div>
        </div>
      `;
    }

    const canSubtle = r.sp >= 1;
    const canQuicken = r.sp >= 2;

    return `
      <article class="spell-tile ${isConc ? 'is-conc-active' : ''}" data-spell-tile="${spell.id}-${paneContext}">
        <div class="spell-head">
          <div>
            <h3 class="spell-name">${esc(spell.name)}${isConc ? ' <span class="chip-tag conc">Active Conc</span>' : ''}</h3>
            <div class="spell-meta-line">${esc(spell.castTime)} · ${esc(spell.range)} · ${esc(spell.components)} · ${esc(spell.duration)}</div>
          </div>
          <span class="spell-lvl-badge ${spell.level === 0 ? 'cantrip' : ''}">${lvlBadge}</span>
        </div>
        <div class="spell-tags">${tagsHtml}</div>
        <p class="spell-summary">${esc(spell.summary)}</p>
        ${extraHelperHtml}
        <div class="spell-actions">
          ${upcastSelectHtml}
          <button
            type="button"
            class="btn btn-sm btn-primary"
            data-action="cast-spell"
            data-spell-id="${spell.id}"
            data-pane="${paneContext}"
            data-meta=""
          >
            ${spell.attackBonus ? 'Cast & Roll' : 'Cast'}
          </button>
          <button
            type="button"
            class="meta-btn subtle"
            data-action="cast-spell"
            data-spell-id="${spell.id}"
            data-pane="${paneContext}"
            data-meta="subtle"
            title="${canSubtle ? 'Cast with Subtle Spell (1 SP — no V/S components)' : 'Needs 1 SP'}"
          >
            Subtle (1 SP)
          </button>
          <button
            type="button"
            class="meta-btn"
            data-action="cast-spell"
            data-spell-id="${spell.id}"
            data-pane="${paneContext}"
            data-meta="quicken"
            title="${canQuicken ? 'Cast with Quickened Spell (2 SP — Bonus Action)' : 'Needs 2 SP'}"
          >
            Quicken (2 SP)
          </button>
        </div>
      </article>
    `;
  }

  // =========================================================================
  // Pane 1: Combat
  // =========================================================================
  function renderCombatPane(state) {
    const r = state.resources;
    const combatSpells = Canon.SPELLS.filter(function (s) { return s.panes.includes('combat'); });
    const consumables = state.inventory.filter(function (i) { return Boolean(i.potionType); });

    const slotsHtml = [1, 2, 3, 4].map(function (lvl) {
      const s = r.slots[lvl];
      return `
        <div class="slot-pill-box ${s.current === 0 ? 'empty' : ''}">
          <div class="res-box-head">
            <span class="res-label">Level ${lvl}</span>
            <span class="res-val">${s.current}/${s.max}</span>
          </div>
          <div class="pip-row">${renderPips(s.current, s.max)}</div>
          <div class="res-controls">
            <button type="button" class="btn-icon" data-action="slot-delta" data-level="${lvl}" data-delta="-1" aria-label="Spend Level ${lvl} slot">−</button>
            <button type="button" class="btn-icon" data-action="slot-delta" data-level="${lvl}" data-delta="1" aria-label="Recover Level ${lvl} slot">+</button>
          </div>
        </div>
      `;
    }).join('');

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

    const potionsHtml = consumables.map(function (p) {
      const btnLabel = p.healDice ? `Drink (${p.healDice}+${p.healFlat || 0})` : 'Administer';
      return `
        <div class="potion-card ${p.qty === 0 ? 'depleted' : ''}">
          <div>
            <div style="font-weight:700;font-size:0.84rem;">${esc(p.name)}</div>
            <div style="font-size:0.74rem;color:var(--ink-muted);">Qty: <strong style="font-family:var(--font-mono);">×${p.qty}</strong> · [${esc(p.location)}]</div>
          </div>
          <button type="button" class="btn btn-sm ${p.qty > 0 ? 'btn-sage' : ''}" data-action="use-consumable" data-id="${esc(p.id)}" ${p.qty <= 0 ? 'disabled' : ''}>
            ${btnLabel}
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="pane-section">
        <!-- Spell Slots & Core Pools -->
        <section class="ledger-card slate-header">
          <div class="card-banner">
            <div>
              <h2 class="card-title">Arcane Reserves & Combat Pools</h2>
              <div class="card-subtitle">Now: ${esc(state.meta.location || 'Sanctuary of the Great Baobab')} · Affinity +4 Fire · DC 15 / Atk +7</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-brass" data-action="roll-check" data-label="Initiative" data-mod="${state.meta.initiative}" data-mode="normal" data-cat="Combat">Roll Init (+${state.meta.initiative})</button>
              <button type="button" class="btn btn-sm ${r.fireResistanceActive ? 'btn-ember' : ''}" data-action="toggle-fire-res" data-spend="true">
                ${r.fireResistanceActive ? '🔥 Fire Resist ON' : '🔥 Fire Resist (1 SP)'}
              </button>
            </div>
          </div>

          <div class="slot-grid" style="margin-bottom:10px;">
            ${slotsHtml}
          </div>

          <div class="resource-strip">
            <div class="res-box">
              <div class="res-box-head">
                <span class="res-label">Sorcery Points</span>
                <span class="res-val">${r.sp}/${r.maxSp}</span>
              </div>
              <div class="pip-row">${renderPips(r.sp, r.maxSp, 'sp')}</div>
              <div class="res-controls">
                <button type="button" class="btn-icon" data-action="sp-delta" data-delta="-1" aria-label="Spend 1 SP">−</button>
                <button type="button" class="btn-icon" data-action="sp-delta" data-delta="1" aria-label="Gain 1 SP">+</button>
                <span style="font-size:0.72rem;color:var(--ink-muted);margin-left:auto;">Font of Magic</span>
              </div>
            </div>

            <div class="res-box">
              <div class="res-box-head">
                <span class="res-label">Lucky</span>
                <span class="res-val">${r.luck}/${r.maxLuck}</span>
              </div>
              <div class="pip-row">${renderPips(r.luck, r.maxLuck, 'luck')}</div>
              <div class="res-controls">
                <button type="button" class="btn-icon" data-action="luck-delta" data-delta="-1" aria-label="Spend Luck">−</button>
                <button type="button" class="btn-icon" data-action="luck-delta" data-delta="1" aria-label="Recover Luck">+</button>
                <button type="button" class="btn btn-sm btn-brass" style="margin-left:auto;" data-action="spend-luck-last" ${r.luck < 1 ? 'disabled' : ''}>🍀 Reroll</button>
              </div>
            </div>

            <div class="res-box">
              <div class="res-box-head">
                <span class="res-label">Hit Dice</span>
                <span class="res-val">${r.hd}/${r.maxHd}d6</span>
              </div>
              <div class="pip-row">${renderPips(r.hd, r.maxHd, 'hd')}</div>
              <div class="res-controls">
                <button type="button" class="btn-icon" data-action="hd-delta" data-delta="-1" aria-label="Subtract Hit Die">−</button>
                <button type="button" class="btn-icon" data-action="hd-delta" data-delta="1" aria-label="Add Hit Die">+</button>
                <button type="button" class="btn btn-sm btn-sage" style="margin-left:auto;" data-action="roll-hd" ${r.hd < 1 ? 'disabled' : ''}>Roll 1d6+1</button>
              </div>
            </div>
          </div>
        </section>

        <!-- Flexible Casting + Status (Concentration / Conditions / Death Saves) -->
        <div class="grid-2">
          <section class="ledger-card">
            <div class="card-title-row">
              <h2 class="card-title">Flexible Casting (Slot ↔ SP)</h2>
              <span class="card-subtitle">Bonus Action · Max 7 SP</span>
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
            <div class="card-title-row">
              <h2 class="card-title">Concentration, Conditions & Death Saves</h2>
            </div>

            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
              <label for="conc-select" style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--ink-secondary);">Conc:</label>
              <select id="conc-select" class="select" style="flex:1;min-width:140px;min-height:32px;padding:4px 8px;" data-action="set-conc">
                ${concOptions}
              </select>
              <button type="button" class="btn btn-sm btn-primary" data-action="roll-check" data-label="Concentration Save (CON)" data-mod="4" data-mode="normal" data-cat="Combat">CON Save (+4)</button>
              ${r.concentration ? `<button type="button" class="btn btn-sm btn-ghost" data-action="clear-conc">Clear</button>` : ''}
            </div>

            <div style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                <span style="font-size:0.73rem;font-weight:800;text-transform:uppercase;color:var(--ink-secondary);">Conditions (${r.conditions.length || 'None'})</span>
                ${r.conditions.length ? `<button type="button" class="btn btn-sm btn-ghost" data-action="clear-conditions">Clear All</button>` : ''}
              </div>
              <div class="cond-grid">${conditionsHtml}</div>
            </div>

            <div style="padding-top:8px;border-top:1px dashed var(--parchment-border);" class="death-saves-row">
              <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;">
                <div class="ds-group"><span style="font-size:0.74rem;font-weight:700;color:var(--sage);">Pass</span>${deathSuccessDots}</div>
                <div class="ds-group"><span style="font-size:0.74rem;font-weight:700;color:var(--ember);">Fail</span>${deathFailDots}</div>
              </div>
              <div style="display:flex;gap:5px;">
                <button type="button" class="btn btn-sm btn-ember" data-action="roll-death-save">Death Save</button>
                <button type="button" class="btn btn-sm btn-ghost" data-action="reset-death-saves">Reset</button>
              </div>
            </div>
          </section>
        </div>

        <!-- Two-Way Potion & Antivenom Strip (Synced with Inventory) -->
        <section class="ledger-card brass-accent">
          <div class="card-title-row">
            <h2 class="card-title">Quick Potions & Antivenom</h2>
            <span class="card-subtitle">Two-way live sync with Inventory pack</span>
          </div>
          <div class="potion-grid">
            ${potionsHtml || '<p class="card-subtitle">No potions or antivenom currently in inventory.</p>'}
          </div>
        </section>

        <!-- Combat Spells Grid -->
        <section class="ledger-card">
          <div class="card-title-row">
            <h2 class="card-title">Combat Spells & Inline Metamagic</h2>
            <span class="card-subtitle">Subtle (1 SP) & Quicken (2 SP) available on every spell tile</span>
          </div>
          <div class="spell-grid">
            ${combatSpells.map(function (s) { return renderSpellTile(s, state, 'combat'); }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Pane 2: Diplomacy & Sol Cañar Court
  // =========================================================================
  function renderDiplomacyPane(state) {
    const dipSpells = Canon.SPELLS.filter(function (s) { return s.panes.includes('diplomacy'); });
    const dipSkills = Canon.DIPLOMACY_SKILL_IDS.map(function (id) {
      return Canon.SKILLS.find(function (s) { return s.id === id; });
    }).filter(Boolean);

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

    const handoutsHtml = Canon.DRUID_HANDOUTS.map(function (h) {
      return `
        <div style="background:var(--parchment-card-alt);border:1px solid var(--parchment-border);border-radius:var(--radius-sm);padding:9px 11px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
            <strong style="font-family:var(--font-display);font-size:0.92rem;">${esc(h.title)}</strong>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">${renderTag(h.tag)}${renderTag(h.secondaryTag)}</div>
          </div>
          <div style="font-size:0.8rem;color:var(--ink-secondary);">${esc(h.summary)}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="pane-section">
        <!-- Key Social & Intrigue Checks -->
        <section class="ledger-card slate-header">
          <div class="card-banner">
            <div>
              <h2 class="card-title">Court, Social & Infiltration Checks</h2>
              <div class="card-subtitle">Wayfarer & Diamond Guild repertoire · One-tap Normal / Adv / Dis / Luck</div>
            </div>
            <span style="font-family:var(--font-mono);font-size:0.78rem;color:#f8de9d;">Luck: ${state.resources.luck}/${state.resources.maxLuck} · SP: ${state.resources.sp}/${state.resources.maxSp}</span>
          </div>

          <div class="skills-table">
            ${dipSkills.map(function (sk) {
              return `
                <div class="skill-row ${sk.prof ? 'proficient' : ''}">
                  <div class="skill-info">
                    <span class="skill-mod-badge">${signed(sk.mod)}</span>
                    <div>
                      <strong>${esc(sk.name)}</strong>
                      <div class="skill-abil">${sk.ability}${sk.prof ? ' · Proficient' : ''}${sk.passive ? ' · Passive ' + sk.passive : ''}</div>
                    </div>
                  </div>
                  <div class="roll-btn-group">
                    <button type="button" class="mini-roll" data-action="roll-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-mode="normal" data-cat="Rolls">Roll</button>
                    <button type="button" class="mini-roll adv" data-action="roll-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-mode="advantage" data-cat="Rolls">Adv</button>
                    <button type="button" class="mini-roll dis" data-action="roll-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-mode="disadvantage" data-cat="Rolls">Dis</button>
                    <button type="button" class="mini-roll luck" data-action="roll-luck" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-cat="Rolls" ${state.resources.luck < 1 ? 'disabled' : ''}>🍀 Luck</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- Social & Infiltration Spells -->
        <section class="ledger-card">
          <div class="card-title-row">
            <h2 class="card-title">Social & Infiltration Spells</h2>
            <span class="card-subtitle">Use Subtle (1 SP) to cast undetected in Sol Cañar court</span>
          </div>
          <div class="spell-grid">
            ${dipSpells.map(function (s) { return renderSpellTile(s, state, 'diplomacy'); }).join('')}
          </div>
        </section>

        <!-- Sol Cañar Court Dossier (Year 1701) -->
        <section class="ledger-card brass-accent">
          <div class="card-title-row">
            <h2 class="card-title">Sol Cañar Court & Succession Dossier (Year 1701)</h2>
            <span class="card-subtitle">Lineage, Druid Guild handouts & active hooks</span>
          </div>

          <div class="lineage-root">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <div>
                <div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.08em;color:#d6be92;">${esc(lineage.year)}</div>
                <strong style="font-family:var(--font-display);font-size:1.04rem;">${esc(lineage.matriarch.name)}</strong>
                <span style="font-size:0.8rem;color:#cfd9e0;margin-left:6px;">— ${esc(lineage.matriarch.role)}</span>
              </div>
              ${renderTag(lineage.matriarch.tag)}
            </div>
          </div>

          <div class="lineage-children" style="margin-bottom:13px;">
            ${genTwoHtml}
          </div>

          <div class="grid-2" style="margin-bottom:12px;">
            <div style="display:flex;flex-direction:column;gap:8px;">
              <h3 class="card-title" style="font-size:0.94rem;">Druid Guild Handouts</h3>
              ${handoutsHtml}
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <h3 class="card-title" style="font-size:0.94rem;">Active Court & Sanctuary Hooks</h3>
              <div style="background:var(--parchment-card-alt);border:1px solid var(--parchment-border);border-radius:var(--radius-sm);padding:9px 11px;font-size:0.82rem;display:flex;flex-direction:column;gap:6px;">
                <div><strong>Day 10 Cliffhanger:</strong> Upstairs in the Great Baobab Trance Chamber — <strong>2 Druids in a trance</strong> surrounded by <strong>6 baby & 2 big Elemental Mephits</strong> (spawning from purple ceiling orbs).</div>
                <div><strong>2-Week River Contradiction:</strong> Head Druid Umberto (present at council) said the Druid Guild ritual began ~5 days ago, yet the <strong>Rio Espera</strong> began shifting ~2 weeks ago.</div>
                <div><strong>East Gardens Book Meetup:</strong> Pending private meeting between <strong>Teagan & Princess Inesa</strong> (Master of Coin) over the rune-to-spell translation book upon return.</div>
                <div><strong>Deferred Lamp Shard Inspection:</strong> Bring <em>Shattered Genie Lamp Brass Shards</em> to <strong>Master Alvaro</strong> (Tier 5, The Knight’s Den) after surviving the Baobab (requires Leonx Knight endorsement).</div>
                <div><strong>North Star & Flaw:</strong> <strong>Jasmine</strong> in <strong>Nock Hill</strong> (Northern Province capital & Diamond Guild HQ — not the imperial capital). Guard against <em>Latent Claustrophobia</em> in sealed stone chambers.</div>
              </div>

              <div class="field">
                <label for="court-notes-input">Live Sol Cañar Court Notes (Auto-Saved)</label>
                <textarea id="court-notes-input" class="textarea" data-action="court-notes-input" placeholder="Jot NPC tells, promises, court factions, or book meetup details...">${esc(state.courtNotes)}</textarea>
              </div>
            </div>
          </div>

          <details class="copy-drawer">
            <summary>
              <span>Sol Cañar (Solkenar) 8 Vertical City Tiers — Cartographic Matrix</span>
              <span class="card-subtitle">Tier 8 Summit → Tier 1 Under City</span>
            </summary>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:7px;margin-top:9px;">
              ${(Canon.SOL_CANAR_TIERS || []).map(function (t) {
                return `
                  <div style="background:var(--parchment-card);border:1px solid var(--parchment-border);border-radius:6px;padding:7px 9px;font-size:0.78rem;">
                    <div style="display:flex;justify-content:space-between;gap:6px;align-items:baseline;">
                      <strong>${esc(t.name)}</strong>
                      <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--brass-dark);">${esc(t.tier)}</span>
                    </div>
                    <div style="color:var(--ember);font-size:0.72rem;font-weight:700;margin-top:2px;">${esc(t.security)}</div>
                    <div style="color:var(--ink-secondary);margin-top:2px;">${esc(t.landmarks)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </details>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Pane 3: Saves & Skills
  // =========================================================================
  function renderSkillsPane(state) {
    const r = state.resources;
    const last = state.lastRoll;

    const lastBanner = last ? `
      <div class="last-roll-banner">
        <div>
          <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.07em;color:#d6be92;">Latest Check · ${esc(last.timestamp)}</div>
          <div style="font-weight:700;font-size:0.96rem;">${esc(last.label)} <span style="font-family:var(--font-mono);color:#c2d0da;font-size:0.8rem;">[${last.dice.join(', ')}] → ${last.chosen} ${signed(last.mod)}</span></div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="last-roll-total">${last.total}</span>
          <button type="button" class="btn btn-sm btn-brass" data-action="spend-luck-last" ${r.luck < 1 ? 'disabled' : ''}>
            🍀 Luck Reroll (${r.luck}/${r.maxLuck})
          </button>
        </div>
      </div>
    ` : '';

    const savesHtml = Canon.ABILITIES.map(function (ab) {
      return `
        <div class="save-tile ${ab.saveProf ? 'proficient' : ''}">
          <div class="save-head">
            <span class="save-abbr">${ab.key}${ab.saveProf ? '★' : ''} <span style="font-family:var(--font-mono);font-weight:600;font-size:0.68rem;color:var(--ink-muted);">(${ab.score})</span></span>
            <span class="save-mod">${signed(ab.saveMod)}</span>
          </div>
          <button type="button" class="save-roll-main" data-action="roll-check" data-label="${ab.key} Save" data-mod="${ab.saveMod}" data-mode="normal" data-cat="Rolls">Roll ${signed(ab.saveMod)}</button>
          <div class="save-sub-row">
            <button type="button" class="mini-roll adv" data-action="roll-check" data-label="${ab.key} Save" data-mod="${ab.saveMod}" data-mode="advantage" data-cat="Rolls" title="Advantage">A</button>
            <button type="button" class="mini-roll dis" data-action="roll-check" data-label="${ab.key} Save" data-mod="${ab.saveMod}" data-mode="disadvantage" data-cat="Rolls" title="Disadvantage">D</button>
            <button type="button" class="mini-roll luck" data-action="roll-luck" data-label="${ab.key} Save" data-mod="${ab.saveMod}" data-cat="Rolls" title="Spend Luck" ${r.luck < 1 ? 'disabled' : ''}>🍀</button>
          </div>
        </div>
      `;
    }).join('');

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

    const tool = Canon.TOOLS[0];

    return `
      <div class="pane-section">
        ${lastBanner}

        <!-- 3x2 Saving Throws Grid -->
        <section class="ledger-card slate-header">
          <div class="card-banner">
            <div>
              <h2 class="card-title">Saving Throws (3×2)</h2>
              <div class="card-subtitle">Proficient in CON (+4) & CHA (+7) · Proficiency Bonus +3</div>
            </div>
            <span style="font-family:var(--font-mono);font-size:0.78rem;color:#f8de9d;">Lucky: ${r.luck}/${r.maxLuck}</span>
          </div>
          <div class="saves-grid">${savesHtml}</div>
        </section>

        <!-- Thieves' Tools Highlight -->
        <section class="ledger-card brass-accent">
          <div class="skill-row proficient" style="margin:0;border:none;background:transparent;padding:0;">
            <div class="skill-info">
              <span class="skill-mod-badge">${signed(tool.mod)}</span>
              <div>
                <strong>${esc(tool.name)}</strong>
                <div class="skill-abil">${tool.ability} · Proficient · ${esc(tool.note)}</div>
              </div>
            </div>
            <div class="roll-btn-group">
              <button type="button" class="mini-roll" data-action="roll-check" data-label="${esc(tool.name)}" data-mod="${tool.mod}" data-mode="normal" data-cat="Rolls">Roll</button>
              <button type="button" class="mini-roll adv" data-action="roll-check" data-label="${esc(tool.name)}" data-mod="${tool.mod}" data-mode="advantage" data-cat="Rolls">Adv</button>
              <button type="button" class="mini-roll dis" data-action="roll-check" data-label="${esc(tool.name)}" data-mod="${tool.mod}" data-mode="disadvantage" data-cat="Rolls">Dis</button>
              <button type="button" class="mini-roll luck" data-action="roll-luck" data-label="${esc(tool.name)}" data-mod="${tool.mod}" data-cat="Rolls" ${r.luck < 1 ? 'disabled' : ''}>🍀 Luck</button>
            </div>
          </div>
        </section>

        <!-- All 18 D&D 5e Skills -->
        <section class="ledger-card">
          <div class="card-title-row">
            <div>
              <h2 class="card-title">All 18 Skills</h2>
              <div class="card-subtitle">Passive Perception 11 · Passive Insight 11 · Proficient: Deception, Persuasion, Sleight of Hand, Stealth</div>
            </div>
            <div class="filter-pills">
              <button type="button" class="filter-pill ${state.ui.skillSort === 'alpha' ? 'active' : ''}" data-action="set-skill-sort" data-sort="alpha">A–Z</button>
              <button type="button" class="filter-pill ${state.ui.skillSort === 'prof' ? 'active' : ''}" data-action="set-skill-sort" data-sort="prof">Proficient First</button>
              <button type="button" class="filter-pill ${state.ui.skillSort === 'ability' ? 'active' : ''}" data-action="set-skill-sort" data-sort="ability">By Ability</button>
            </div>
          </div>

          <div class="skills-table">
            ${sortedSkills.map(function (sk) {
              return `
                <div class="skill-row ${sk.prof ? 'proficient' : ''}">
                  <div class="skill-info">
                    <span class="skill-mod-badge">${signed(sk.mod)}</span>
                    <div>
                      <strong>${esc(sk.name)}</strong>
                      <div class="skill-abil">${sk.ability}${sk.prof ? ' · Proficient' : ''}${sk.passive ? ' · Passive ' + sk.passive : ''}</div>
                    </div>
                  </div>
                  <div class="roll-btn-group">
                    <button type="button" class="mini-roll" data-action="roll-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-mode="normal" data-cat="Rolls">Roll</button>
                    <button type="button" class="mini-roll adv" data-action="roll-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-mode="advantage" data-cat="Rolls">Adv</button>
                    <button type="button" class="mini-roll dis" data-action="roll-check" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-mode="disadvantage" data-cat="Rolls">Dis</button>
                    <button type="button" class="mini-roll luck" data-action="roll-luck" data-label="${esc(sk.name)}" data-mod="${sk.mod}" data-cat="Rolls" ${r.luck < 1 ? 'disabled' : ''}>🍀 Luck</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Pane 4: Relationships (Grouped by Faction/Realm)
  // =========================================================================
  function renderRelationshipsPane(state) {
    const activeFilter = state.ui.relationshipFilter || 'All';
    const filterPills = ['All'].concat(Canon.FACTIONS).map(function (f) {
      return `<button type="button" class="filter-pill ${activeFilter === f ? 'active' : ''}" data-action="set-rel-filter" data-filter="${esc(f)}">${esc(f)}</button>`;
    }).join('');

    const factionsToRender = activeFilter === 'All' ? Canon.FACTIONS : [activeFilter];

    const groupsHtml = factionsToRender.map(function (faction) {
      const members = state.relationships.filter(function (c) { return c.faction === faction; });
      if (!members.length) return '';
      return `
        <section class="ledger-card">
          <div class="card-title-row">
            <h3 class="card-title">${esc(faction)}</h3>
            <span class="card-subtitle">${members.length} ${members.length === 1 ? 'contact' : 'contacts'}</span>
          </div>
          <div class="contact-grid">
            ${members.map(function (c) {
              return `
                <article class="contact-card">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                    <div>
                      <strong style="font-family:var(--font-display);font-size:0.98rem;">${esc(c.name)}</strong>
                      <div style="font-size:0.76rem;color:var(--ink-muted);">${esc(c.role)}</div>
                    </div>
                    <button type="button" class="stance-pill stance-${esc(c.stance)}" data-action="cycle-stance" data-id="${esc(c.id)}" title="Click to cycle stance">
                      ${esc(c.stance)} ↻
                    </button>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    ${renderTag(c.tag)}
                  </div>
                  <p style="margin:0;font-size:0.81rem;color:var(--ink-secondary);">${esc(c.notes)}</p>
                  <div style="display:flex;justify-content:flex-end;margin-top:auto;">
                    <button type="button" class="btn btn-sm btn-ghost" data-action="delete-contact" data-id="${esc(c.id)}" title="Remove contact">Remove</button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }).join('');

    return `
      <div class="pane-section">
        <div class="governance-bar">
          <strong>Knowledge Boundary:</strong> Relationship notes reflect strictly what Al Din personally experienced or received in-character (including Season 1 debrief facts such as Baron Nielston / Nielrith, Coppernacus’s fall, and Fin’s pact with Lolth). Click any stance badge to cycle posture live.
        </div>

        <section class="ledger-card">
          <div class="card-title-row">
            <h2 class="card-title">Filter by Faction / Realm</h2>
          </div>
          <div class="filter-pills">${filterPills}</div>
        </section>

        ${groupsHtml || '<div class="ledger-card"><p class="card-subtitle">No contacts in this faction filter yet.</p></div>'}

        <!-- Live Add-Contact Form -->
        <section class="ledger-card brass-accent">
          <div class="card-title-row">
            <h2 class="card-title">Add Live Contact</h2>
            <span class="card-subtitle">Appends immediately & persists to localStorage</span>
          </div>
          <form class="dossier-form" data-form="add-contact">
            <div class="field">
              <label for="rel-name">Name</label>
              <input id="rel-name" name="name" class="input" required placeholder="e.g. Court Archivist">
            </div>
            <div class="field">
              <label for="rel-role">Title / Role</label>
              <input id="rel-role" name="role" class="input" placeholder="e.g. East Gardens Informant">
            </div>
            <div class="field">
              <label for="rel-faction">Faction / Realm</label>
              <select id="rel-faction" name="faction" class="select">
                ${Canon.FACTIONS.map(function (f) { return `<option value="${esc(f)}">${esc(f)}</option>`; }).join('')}
              </select>
            </div>
            <div class="field">
              <label for="rel-stance">Initial Stance</label>
              <select id="rel-stance" name="stance" class="select">
                ${Canon.STANCES.map(function (s) { return `<option value="${esc(s)}" ${s === 'Neutral' ? 'selected' : ''}>${esc(s)}</option>`; }).join('')}
              </select>
            </div>
            <div class="field">
              <label for="rel-tag">Canon / Epistemic Tag</label>
              <select id="rel-tag" name="tag" class="select">
                ${Canon.CANON_TAGS.map(function (t) { return `<option value="${esc(t)}">${esc(t)}</option>`; }).join('')}
              </select>
            </div>
            <div class="field full">
              <label for="rel-notes">Al Din’s 1st-Person Notes</label>
              <textarea id="rel-notes" name="notes" class="textarea" placeholder="What Al Din personally witnessed, negotiated, or suspects..."></textarea>
            </div>
            <div class="field full" style="flex-direction:row;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">+ Add Contact to Dossier</button>
            </div>
          </form>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Pane 5: Memory (Strict 1st-Person POV)
  // =========================================================================
  function renderMemoryPane(state) {
    const activeFilter = state.ui.memoryFilter || 'All';
    const filterTags = ['All', 'Confirmed Fact', 'Season 1 Debrief', 'Personal Suspicion', 'Unconfirmed Hypothesis', 'Unconfirmed Rumor', 'OCR Uncertain — Verify'];

    const filtered = state.memories.filter(function (m) {
      if (activeFilter === 'All') return true;
      return m.tag === activeFilter || m.secondaryTag === activeFilter;
    });

    const entriesHtml = filtered.map(function (m) {
      const borderCls = m.tag === 'OCR Uncertain — Verify'
        ? 'tag-border-ocr'
        : m.tag === 'Season 1 Debrief'
          ? 'tag-border-debrief'
          : (m.tag === 'Personal Suspicion' || m.tag === 'Unconfirmed Hypothesis')
            ? 'tag-border-suspicion'
            : '';

      return `
        <article class="memory-card ${borderCls}">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 class="card-title" style="font-size:0.98rem;">${esc(m.title)}</h3>
              <div class="card-subtitle">${esc(m.era)}</div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              ${renderTag(m.tag)}
              ${renderTag(m.secondaryTag)}
              <button type="button" class="btn btn-sm btn-ghost" data-action="delete-memory" data-id="${esc(m.id)}" title="Delete memory entry">×</button>
            </div>
          </div>
          <p class="memory-body">${esc(m.text)}</p>
        </article>
      `;
    }).join('');

    return `
      <div class="pane-section">
        <div class="governance-bar">
          <strong>Strict First-Person Memory Ledger (Al Din POV):</strong> Everything here is written solely from Al Din’s perspective. Confirmed observations and Season 1 debrief briefings are visually separated from personal suspicions, unconfirmed hypotheses, and OCR-uncertain handouts—preventing unshared secrets or Season 2-only events from bleeding into Season 1 records.
        </div>

        <!-- Live Entry Composer -->
        <section class="ledger-card brass-accent">
          <div class="card-title-row">
            <h2 class="card-title">Record New 1st-Person Memory</h2>
            <span class="card-subtitle">Tag facts vs. suspicions clearly before saving</span>
          </div>
          <form class="dossier-form" data-form="add-memory">
            <div class="field">
              <label for="mem-title">Entry Title</label>
              <input id="mem-title" name="title" class="input" required placeholder="e.g. Inside Natalia's Office">
            </div>
            <div class="field">
              <label for="mem-era">Era / Location</label>
              <input id="mem-era" name="era" class="input" value="Sol Cañar (Year 1701) · Live">
            </div>
            <div class="field">
              <label for="mem-tag">Epistemic Tag</label>
              <select id="mem-tag" name="tag" class="select">
                <option value="Confirmed Fact">Confirmed Fact</option>
                <option value="Personal Suspicion">Personal Suspicion</option>
                <option value="Unconfirmed Hypothesis">Unconfirmed Hypothesis</option>
                <option value="Unconfirmed Rumor">Unconfirmed Rumor</option>
                <option value="Season 1 Debrief">Season 1 Debrief</option>
                <option value="OCR Uncertain — Verify">OCR Uncertain — Verify</option>
              </select>
            </div>
            <div class="field full">
              <label for="mem-text">First-Person Entry ("I saw / I was told / I suspect...")</label>
              <textarea id="mem-text" name="text" class="textarea" required placeholder="Write strictly from Al Din's perspective..."></textarea>
            </div>
            <div class="field full" style="flex-direction:row;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">+ Save to Memory Ledger</button>
            </div>
          </form>
        </section>

        <!-- Filter & Entries -->
        <section class="ledger-card">
          <div class="card-title-row">
            <h2 class="card-title">Recorded Memories (${filtered.length})</h2>
          </div>
          <div class="filter-pills" style="margin-bottom:12px;">
            ${filterTags.map(function (t) {
              return `<button type="button" class="filter-pill ${activeFilter === t ? 'active' : ''}" data-action="set-mem-filter" data-filter="${esc(t)}">${esc(t)}</button>`;
            }).join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${entriesHtml || '<p class="card-subtitle">No memory entries match this tag filter.</p>'}
          </div>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Pane 6: Inventory & Unconfirmed Meta Pitch
  // =========================================================================
  function renderInventoryPane(state) {
    const activeFilter = state.ui.inventoryFilter || 'All';
    const locations = ['All'].concat(Canon.INVENTORY_LOCATIONS);

    const filtered = state.inventory.filter(function (item) {
      return activeFilter === 'All' || item.location === activeFilter;
    });

    const itemsHtml = filtered.map(function (item) {
      const slug = locSlug(item.location);
      const useBtn = item.potionType ? `
        <button type="button" class="btn btn-sm btn-sage" data-action="use-consumable" data-id="${esc(item.id)}" ${item.qty < 1 ? 'disabled' : ''}>
          ${item.healDice ? 'Drink' : 'Use'}
        </button>
      ` : '';

      return `
        <div class="inv-row loc-${slug}">
          <div class="inv-main">
            <div class="inv-name">
              <span>${esc(item.name)}</span>
              <span class="chip-tag">${esc(item.category || 'Gear')}</span>
              ${item.potionType ? '<span class="chip-tag fire">Combat Synced</span>' : ''}
            </div>
            ${item.notes ? `<div class="inv-notes">${esc(item.notes)}</div>` : ''}
          </div>
          <div class="inv-actions">
            <button type="button" class="btn-icon" data-action="item-qty" data-id="${esc(item.id)}" data-delta="-1" aria-label="Decrease ${esc(item.name)}">−</button>
            <span style="font-family:var(--font-mono);font-weight:800;min-width:28px;text-align:center;">×${item.qty}</span>
            <button type="button" class="btn-icon" data-action="item-qty" data-id="${esc(item.id)}" data-delta="1" aria-label="Increase ${esc(item.name)}">+</button>
            <button type="button" class="loc-pill loc-${slug}" data-action="cycle-location" data-id="${esc(item.id)}" title="Click to cycle storage location">
              ${esc(item.location)} ↻
            </button>
            ${useBtn}
            <button type="button" class="btn btn-sm btn-ghost" data-action="delete-item" data-id="${esc(item.id)}" title="Remove item">×</button>
          </div>
        </div>
      `;
    }).join('');

    const pitch = Canon.SLIPSTREAM_PITCH;

    return `
      <div class="pane-section">
        <!-- Pack & Equipment Ledger -->
        <section class="ledger-card slate-header">
          <div class="card-banner">
            <div>
              <h2 class="card-title">Pack, Gear & Key Items</h2>
              <div class="card-subtitle">Tap location pill to cycle Equipped → In Pack → Bag of Holding → Stowed → Used</div>
            </div>
            <span style="font-family:var(--font-mono);font-size:0.82rem;color:#f6d58b;">Purse: ${state.resources.gold.toLocaleString()} GP</span>
          </div>

          <div class="filter-pills" style="margin-bottom:11px;">
            ${locations.map(function (loc) {
              return `<button type="button" class="filter-pill ${activeFilter === loc ? 'active' : ''}" data-action="set-inv-filter" data-filter="${esc(loc)}">${esc(loc)}</button>`;
            }).join('')}
          </div>

          <div class="inv-list">
            ${itemsHtml || '<p class="card-subtitle">No items stored in this location.</p>'}
          </div>
        </section>

        <!-- Live Item Creator -->
        <section class="ledger-card">
          <div class="card-title-row">
            <h2 class="card-title">Add Item to Inventory</h2>
          </div>
          <form class="dossier-form" data-form="add-item">
            <div class="field">
              <label for="inv-name">Item Name</label>
              <input id="inv-name" name="name" class="input" required placeholder="e.g. Sol Cañar Signet Ring">
            </div>
            <div class="field">
              <label for="inv-qty">Quantity</label>
              <input id="inv-qty" name="qty" type="number" min="0" value="1" class="input">
            </div>
            <div class="field">
              <label for="inv-loc">Storage Location</label>
              <select id="inv-loc" name="location" class="select">
                ${Canon.INVENTORY_LOCATIONS.map(function (loc) {
                  return `<option value="${esc(loc)}" ${loc === 'In Pack' ? 'selected' : ''}>${esc(loc)}</option>`;
                }).join('')}
              </select>
            </div>
            <div class="field">
              <label for="inv-cat">Category</label>
              <input id="inv-cat" name="category" class="input" value="Gear" placeholder="Quest, Potion, Weapon...">
            </div>
            <div class="field">
              <label for="inv-potion-preset">Combat Potion Sync</label>
              <select id="inv-potion-preset" name="potionPreset" class="select">
                <option value="">None (Standard Item)</option>
                <option value="regular">Healing Potion (2d4+2)</option>
                <option value="greater">Greater Healing (4d4+4)</option>
                <option value="antivenom">Antivenom / Utility</option>
              </select>
            </div>
            <div class="field full">
              <label for="inv-notes">Notes</label>
              <input id="inv-notes" name="notes" class="input" placeholder="Provenance, quest link, or properties...">
            </div>
            <div class="field full" style="flex-direction:row;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">+ Add to Pack</button>
            </div>
          </form>
        </section>

        <!-- Dedicated Unconfirmed Meta Pitch Card: Slipstream Dagger -->
        <section class="meta-pitch-card" aria-label="Unconfirmed Meta Pitch: Slipstream Dagger">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div>
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px;">
                ${renderTag(pitch.badge)}
                <span style="font-size:0.74rem;font-weight:700;color:var(--ember);">NOT IN INVENTORY / NOT CANON</span>
              </div>
              <h2 class="card-title">${esc(pitch.title)}</h2>
              <div class="card-subtitle">${esc(pitch.status)}</div>
            </div>
            <button type="button" class="btn btn-sm btn-brass" data-action="copy-slipstream">Copy Pitch for DM</button>
          </div>
          <p style="margin:8px 0 4px;font-size:0.84rem;color:var(--ink-primary);">${esc(pitch.summary)}</p>
          <ul>
            ${pitch.details.map(function (d) { return `<li>${esc(d)}</li>`; }).join('')}
          </ul>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Pane 7: Log & Export
  // =========================================================================
  function renderLogPane(state, engine) {
    const activeFilter = state.ui.logFilter || 'All';
    const cats = ['All', 'Combat', 'Spells', 'Rolls', 'Rest', 'Inventory', 'Narrative'];
    const filtered = state.log.filter(function (entry) {
      return activeFilter === 'All' || entry.category === activeFilter;
    });

    const statusMd = engine.buildStatusSnapshotMarkdown();
    const logMd = engine.buildSessionLogMarkdown();
    const dossierMd = engine.buildFullDossierMarkdown();
    const rawJson = engine.exportJsonString();

    return `
      <div class="pane-section">
        <!-- Quick Session Note Logger -->
        <section class="ledger-card brass-accent">
          <div class="card-title-row">
            <h2 class="card-title">Log Manual Event</h2>
            <span class="card-subtitle">Prepends to reverse-chronological live log</span>
          </div>
          <form class="dossier-form" data-form="add-log">
            <div class="field">
              <label for="log-title">Headline</label>
              <input id="log-title" name="title" class="input" required placeholder="e.g. Met East Gardens informant">
            </div>
            <div class="field">
              <label for="log-cat">Category</label>
              <select id="log-cat" name="category" class="select">
                <option value="Narrative">Narrative</option>
                <option value="Combat">Combat</option>
                <option value="Spells">Spells</option>
                <option value="Inventory">Inventory</option>
                <option value="Rest">Rest</option>
              </select>
            </div>
            <div class="field full">
              <label for="log-detail">Detail</label>
              <input id="log-detail" name="detail" class="input" placeholder="Outcome, clues, NPC quotes, or resource notes...">
            </div>
            <div class="field full" style="flex-direction:row;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">+ Append to Log</button>
            </div>
          </form>
        </section>

        <!-- Reverse-Chronological Session Log -->
        <section class="ledger-card slate-header">
          <div class="card-banner">
            <div>
              <h2 class="card-title">Live Session Log (${filtered.length})</h2>
              <div class="card-subtitle">Reverse-chronological · Auto-saved to localStorage (${Canon.STORAGE_KEY})</div>
            </div>
            <button type="button" class="btn btn-sm btn-ember" data-action="clear-log">Clear Log</button>
          </div>

          <div class="filter-pills" style="margin-bottom:10px;">
            ${cats.map(function (c) {
              return `<button type="button" class="filter-pill ${activeFilter === c ? 'active' : ''}" data-action="set-log-filter" data-filter="${c}">${c}</button>`;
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
            }).join('') || '<p class="card-subtitle">No entries match this filter.</p>'}
          </div>
        </section>

        <!-- One-Tap Copy Drawers & State Backup -->
        <section class="ledger-card">
          <div class="card-title-row">
            <h2 class="card-title">One-Tap Copy Drawers & State Backup</h2>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-brass" data-action="download-json">Download .json</button>
              <button type="button" class="btn btn-sm btn-primary" data-action="open-modal" data-modal="json-io">Import JSON</button>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:9px;">
            <details class="copy-drawer" open>
              <summary>
                <span>Live Status Snapshot (Discord / Table Recap)</span>
                <button type="button" class="btn btn-sm btn-primary" data-action="copy-preset" data-preset="status">Copy Snapshot</button>
              </summary>
              <pre class="copy-pre">${esc(statusMd)}</pre>
            </details>

            <details class="copy-drawer">
              <summary>
                <span>Session Log Recap (Markdown)</span>
                <button type="button" class="btn btn-sm btn-primary" data-action="copy-preset" data-preset="log">Copy Log</button>
              </summary>
              <pre class="copy-pre">${esc(logMd)}</pre>
            </details>

            <details class="copy-drawer">
              <summary>
                <span>Full Character, Inventory & Memory Dossier (Markdown)</span>
                <button type="button" class="btn btn-sm btn-primary" data-action="copy-preset" data-preset="dossier">Copy Full Dossier</button>
              </summary>
              <pre class="copy-pre">${esc(dossierMd)}</pre>
            </details>

            <details class="copy-drawer">
              <summary>
                <span>Raw JSON State Backup (Schema v${Canon.SCHEMA_VERSION})</span>
                <button type="button" class="btn btn-sm btn-primary" data-action="copy-preset" data-preset="json">Copy JSON</button>
              </summary>
              <pre class="copy-pre">${esc(rawJson)}</pre>
            </details>
          </div>
        </section>
      </div>
    `;
  }

  // =========================================================================
  // Modals
  // =========================================================================
  function renderModal(modalType, state, engine) {
    const r = state.resources;
    if (!modalType) return '';

    if (modalType === 'short-rest') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Short Rest — Hit Dice Roller</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <p style="margin:0 0 10px;color:var(--ink-secondary);font-size:0.84rem;">
            Roll Al Din’s Hit Dice (<strong>1d6 + 1 CON</strong> per die) to recover HP without spending spell slots.
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
            <div class="res-box">
              <span class="res-label">Current HP</span>
              <span class="res-val" style="font-size:1.15rem;">${r.hp} / ${r.maxHp}</span>
            </div>
            <div class="res-box">
              <span class="res-label">Hit Dice Left</span>
              <span class="res-val" style="font-size:1.15rem;">${r.hd} / ${r.maxHd}d6</span>
            </div>
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button type="button" class="btn btn-sage" data-action="roll-hd" ${r.hd < 1 || r.hp >= r.maxHp ? 'disabled' : ''}>
              🎲 Roll 1 Hit Die (1d6 + 1)
            </button>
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
          <p style="margin:0 0 10px;font-size:0.86rem;color:var(--ink-secondary);">
            Complete an 8-hour Long Rest? This will restore:
          </p>
          <ul style="margin:0 0 10px;padding-left:18px;font-size:0.84rem;color:var(--ink-primary);">
            <li>HP → <strong>${r.maxHp}/${r.maxHp}</strong> (Temp HP cleared)</li>
            <li>Spell Slots → <strong>L1 4/4 · L2 3/3 · L3 3/3 · L4 1/1</strong></li>
            <li>Sorcery Points → <strong>7/7</strong> · Lucky → <strong>3/3</strong></li>
            <li>Hit Dice → recover +3d6 (up to <strong>7/7d6</strong>)</li>
            <li>Clear Shield, Concentration & Death Saves</li>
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
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" data-action="quick-temp" data-val="5">Set 5</button>
              <button type="button" class="btn btn-sm" data-action="quick-temp" data-val="10">Set 10</button>
              <button type="button" class="btn btn-sm" data-action="quick-temp" data-val="0">Clear (0)</button>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Apply Temp HP</button>
            </div>
          </form>
        </div>
      `;
    }

    if (modalType === 'xp-adjust') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Adjust Experience Points</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <p style="margin:0 0 8px;font-size:0.83rem;color:var(--ink-secondary);">
            Current EXP: <strong style="font-family:var(--font-mono);">${r.xp.toLocaleString()} / ${r.xpNext.toLocaleString()}</strong> (${(r.xpNext - r.xp).toLocaleString()} to Level 8)
          </p>
          <form data-form="adjust-xp">
            <div class="field">
              <label for="xp-delta-input">Add or Subtract EXP (use negative to subtract)</label>
              <input id="xp-delta-input" name="delta" type="number" value="250" class="input" required>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-brass">Apply EXP</button>
            </div>
          </form>
        </div>
      `;
    }

    if (modalType === 'gold-adjust') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">Adjust Gold Purse</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <p style="margin:0 0 8px;font-size:0.83rem;color:var(--ink-secondary);">
            Current Gold: <strong style="font-family:var(--font-mono);">${r.gold.toLocaleString()} GP</strong>
          </p>
          <form data-form="adjust-gold">
            <div class="field">
              <label for="gold-delta-input">Add or Subtract GP (e.g. -25 or 100)</label>
              <input id="gold-delta-input" name="delta" type="number" value="50" class="input" required>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-brass">Update Gold</button>
            </div>
          </form>
        </div>
      `;
    }

    if (modalType === 'json-io') {
      return `
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-head">
            <h2 id="modal-title" class="modal-title">JSON State Export & Import</h2>
            <button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">×</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <button type="button" class="btn btn-brass" data-action="download-json">⬇ Download Backup (.json)</button>
            <button type="button" class="btn btn-primary" data-action="copy-preset" data-preset="json">Copy JSON</button>
          </div>
          <form data-form="import-json">
            <div class="field" style="margin-bottom:8px;">
              <label for="json-file-input">Import from Backup File</label>
              <input id="json-file-input" type="file" accept=".json,application/json" class="input" data-action="import-json-file">
            </div>
            <div class="field">
              <label for="json-paste-input">Or Paste JSON State</label>
              <textarea id="json-paste-input" name="rawJson" class="textarea" style="font-family:var(--font-mono);font-size:0.75rem;" placeholder='{"schemaVersion": 1, ...}'></textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Close</button>
              <button type="submit" class="btn btn-primary">Import Pasted JSON</button>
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
          <p style="margin:0 0 10px;font-size:0.85rem;color:var(--ink-secondary);">
            This overwrites current localStorage mutations and restores Al Din’s preloaded Great Baobab live state (<strong>HP 34/51, AC 16, EXP 26,008, 500 GP, SP 1/7, Luck 2/3, HD 5/7d6, Slots 1/0/3/1</strong>). Download a JSON backup first if you want to keep session changes.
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
      case 'combat': return renderCombatPane(state);
      case 'diplomacy': return renderDiplomacyPane(state);
      case 'skills': return renderSkillsPane(state);
      case 'relationships': return renderRelationshipsPane(state);
      case 'memory': return renderMemoryPane(state);
      case 'inventory': return renderInventoryPane(state);
      case 'log': return renderLogPane(state, engine);
      default: return renderCombatPane(state);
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
