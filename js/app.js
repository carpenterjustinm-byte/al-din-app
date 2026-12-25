/**
 * Al Din (al_din_app) — App Bootstrap, Event Delegation, Keyboard Nav & Clipboard
 */
(function (global) {
  'use strict';

  const Canon = global.AlDin.Canon;
  const Render = global.AlDin.Render;

  function boot() {
    const engine = global.AlDin.createEngine();
    const hudEl = document.getElementById('primary-hud');
    const navEl = document.getElementById('pill-nav');
    const paneEl = document.getElementById('pane-viewport');
    const modalRoot = document.getElementById('modal-root');
    const toastRegion = document.getElementById('toast-region');
    const diceLayer = document.getElementById('dice-fx-layer');
    const diceFx = global.AlDin.createDiceFx ? global.AlDin.createDiceFx(diceLayer) : null;

    let activeModal = null;
    let lastTabRendered = null;

    function renderAll() {
      const state = engine.getState();
      const effectiveCompact = state.ui.hudCompact === null
        ? window.innerWidth < 720
        : Boolean(state.ui.hudCompact);
      hudEl.classList.toggle('is-compact', effectiveCompact);
      hudEl.innerHTML = Render.renderHud(state);
      navEl.innerHTML = Render.renderPillNav(state);

      const tabChanged = lastTabRendered !== state.ui.activeTab;
      paneEl.innerHTML = Render.renderActivePane(state, engine);
      if (tabChanged && lastTabRendered !== null) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      lastTabRendered = state.ui.activeTab;

      // Ensure active pill is smoothly scrolled into view
      const activePill = navEl.querySelector('.nav-pill.active');
      if (activePill && tabChanged && activePill.scrollIntoView) {
        activePill.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      }

      renderModalLayer();
    }

    function renderModalLayer() {
      if (!activeModal) {
        modalRoot.classList.remove('open');
        modalRoot.setAttribute('aria-hidden', 'true');
        modalRoot.innerHTML = '';
        return;
      }
      modalRoot.innerHTML = Render.renderModal(activeModal, engine.getState(), engine);
      modalRoot.classList.add('open');
      modalRoot.setAttribute('aria-hidden', 'false');
    }

    function openModal(type) {
      activeModal = type;
      renderModalLayer();
    }

    function closeModal() {
      activeModal = null;
      renderModalLayer();
    }

    function showToast(toast) {
      const el = document.createElement('div');
      el.className = 'toast tone-' + (toast.tone || 'brass');
      const luckyBtn = toast.canLucky
        ? `<div class="toast-actions"><button type="button" class="btn btn-sm btn-brass" data-action="spend-luck-last">🍀 Spend Luck to Reroll</button></div>`
        : '';
      el.innerHTML = `
        <div class="toast-title">${Render.esc(toast.title || 'Updated')}</div>
        ${toast.body ? `<div class="toast-body">${Render.esc(toast.body)}</div>` : ''}
        ${luckyBtn}
      `;
      toastRegion.appendChild(el);

      // Keep stack concise on mobile
      while (toastRegion.children.length > 3) {
        toastRegion.removeChild(toastRegion.firstChild);
      }

      setTimeout(function () {
        if (el.parentNode) {
          el.parentNode.removeChild(el);
        }
      }, 4600);
    }

    function copyTextToClipboard(text, label) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showToast({ tone: 'success', title: `Copied ${label}`, body: 'Ready to paste into notes or chat.' });
        }).catch(function () {
          fallbackCopy(text, label);
        });
      } else {
        fallbackCopy(text, label);
      }
    }

    function fallbackCopy(text, label) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast({ tone: 'success', title: `Copied ${label}`, body: 'Ready to paste.' });
      } catch (_err) {
        showToast({ tone: 'warn', title: 'Copy Manually', body: 'Select text in the drawer below.' });
      }
      document.body.removeChild(ta);
    }

    function downloadJsonBackup() {
      const json = engine.exportJsonString();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `al_din_state_${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast({ tone: 'success', title: 'JSON Backup Downloaded', body: `al_din_state_${stamp}.json` });
    }

    // ---- Global Click Event Delegation ----
    document.addEventListener('click', function (ev) {
      // Close modal on backdrop click
      if (ev.target === modalRoot) {
        closeModal();
        return;
      }

      const btn = ev.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');

      switch (action) {
        case 'select-tab':
          engine.setUi({ activeTab: btn.getAttribute('data-tab') });
          break;
        case 'set-combat-sub':
          engine.setUi({ combatSub: btn.getAttribute('data-sub') });
          break;
        case 'set-spell-filter':
          engine.setUi({ combatSpellFilter: btn.getAttribute('data-filter') });
          break;
        case 'set-dip-sub':
          engine.setUi({ diplomacySub: btn.getAttribute('data-sub') });
          break;
        case 'set-log-sub':
          engine.setUi({ logSub: btn.getAttribute('data-sub') });
          break;
        case 'set-roll-mode':
          engine.setUi({ rollMode: btn.getAttribute('data-mode') });
          break;
        case 'roll-mode-check': {
          const mode = engine.getState().ui.rollMode || 'normal';
          const label = btn.getAttribute('data-label');
          const mod = parseInt(btn.getAttribute('data-mod'), 10);
          if (mode === 'lucky') {
            engine.rollWithLuck(label, mod, 'Rolls');
            engine.setUi({ rollMode: 'normal' });
          } else {
            engine.rollD20Check(label, mod, mode, 'Rolls');
          }
          break;
        }
        case 'toggle-hud-compact': {
          const cur = engine.getState().ui.hudCompact;
          const currentlyCompact = cur === null ? window.innerWidth < 720 : Boolean(cur);
          engine.setUi({ hudCompact: !currentlyCompact });
          break;
        }
        case 'hp-delta':
          engine.adjustHp(parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'toggle-shield':
          engine.toggleShield();
          break;
        case 'toggle-fire-res':
          engine.toggleFireResistance(btn.getAttribute('data-spend') === 'true');
          break;
        case 'gold-delta':
          engine.adjustGold(parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'slot-delta':
          engine.adjustSlot(parseInt(btn.getAttribute('data-level'), 10), parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'sp-delta':
          engine.adjustSp(parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'luck-delta':
          engine.adjustLuck(parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'hd-delta':
          engine.adjustHd(parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'melt-slot':
          engine.meltSlotToSp(parseInt(btn.getAttribute('data-level'), 10));
          break;
        case 'create-slot':
          engine.createSlotFromSp(parseInt(btn.getAttribute('data-level'), 10));
          break;
        case 'roll-hd':
          engine.rollHitDie();
          break;
        case 'clear-conc':
          engine.setConcentration(null);
          break;
        case 'toggle-condition':
          engine.toggleCondition(btn.getAttribute('data-cond'));
          break;
        case 'clear-conditions':
          engine.clearConditions();
          break;
        case 'toggle-death-save':
          engine.toggleDeathSave(btn.getAttribute('data-kind'), parseInt(btn.getAttribute('data-idx'), 10));
          break;
        case 'roll-death-save':
          engine.rollDeathSave();
          break;
        case 'reset-death-saves':
          engine.resetDeathSaves();
          break;
        case 'cast-spell': {
          const spellId = btn.getAttribute('data-spell-id');
          const pane = btn.getAttribute('data-pane');
          const meta = btn.getAttribute('data-meta') || '';
          const selectEl = document.querySelector(`select[data-upcast-for="${spellId}-${pane}"]`);
          const chosenLvl = selectEl ? parseInt(selectEl.value, 10) : 0;
          engine.castSpell(spellId, chosenLvl, meta);
          break;
        }
        case 'mirror-delta':
          engine.adjustMirrorImages(parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'mirror-check':
          engine.rollMirrorImageCheck();
          break;
        case 'next-turn':
          engine.nextTurn();
          break;
        case 'toggle-turn-flag':
          engine.toggleTurnFlag(btn.getAttribute('data-flag'));
          break;
        case 'roll-check':
          engine.rollD20Check(
            btn.getAttribute('data-label'),
            parseInt(btn.getAttribute('data-mod'), 10),
            btn.getAttribute('data-mode') || 'normal',
            btn.getAttribute('data-cat') || 'Rolls'
          );
          break;
        case 'roll-luck':
          engine.rollWithLuck(
            btn.getAttribute('data-label'),
            parseInt(btn.getAttribute('data-mod'), 10),
            btn.getAttribute('data-cat') || 'Rolls'
          );
          break;
        case 'spend-luck-last':
          engine.spendLuckOnLastRoll();
          break;
        case 'use-consumable':
          engine.useConsumable(btn.getAttribute('data-id'));
          break;
        case 'item-qty':
          engine.adjustItemQty(btn.getAttribute('data-id'), parseInt(btn.getAttribute('data-delta'), 10));
          break;
        case 'cycle-location':
          engine.cycleItemLocation(btn.getAttribute('data-id'));
          break;
        case 'delete-item':
          engine.deleteInventoryItem(btn.getAttribute('data-id'));
          break;
        case 'set-skill-sort':
          engine.setUi({ skillSort: btn.getAttribute('data-sort') });
          break;
        case 'set-rel-filter':
          engine.setUi({ relationshipFilter: btn.getAttribute('data-filter') });
          break;
        case 'cycle-stance':
          ev.preventDefault();
          ev.stopPropagation();
          engine.cycleContactStance(btn.getAttribute('data-id'));
          break;
        case 'delete-contact':
          engine.deleteContact(btn.getAttribute('data-id'));
          break;
        case 'set-mem-filter':
          engine.setUi({ memoryFilter: btn.getAttribute('data-filter') });
          break;
        case 'delete-memory':
          engine.deleteMemory(btn.getAttribute('data-id'));
          break;
        case 'set-inv-filter':
          engine.setUi({ inventoryFilter: btn.getAttribute('data-filter') });
          break;
        case 'set-log-filter':
          engine.setUi({ logFilter: btn.getAttribute('data-filter') });
          break;
        case 'clear-log':
          engine.clearLog();
          break;
        case 'copy-slipstream': {
          const p = Canon.SLIPSTREAM_PITCH;
          const text = `[${p.badge}] ${p.title}\n${p.status}\n\n${p.summary}\n- ${p.details.join('\n- ')}`;
          copyTextToClipboard(text, 'Slipstream Dagger Pitch');
          break;
        }
        case 'copy-preset': {
          ev.preventDefault();
          ev.stopPropagation();
          const preset = btn.getAttribute('data-preset');
          if (preset === 'status') copyTextToClipboard(engine.buildStatusSnapshotMarkdown(), 'Live Status Snapshot');
          else if (preset === 'log') copyTextToClipboard(engine.buildSessionLogMarkdown(), 'Session Log');
          else if (preset === 'dossier') copyTextToClipboard(engine.buildFullDossierMarkdown(), 'Full Dossier');
          else if (preset === 'json') copyTextToClipboard(engine.exportJsonString(), 'JSON Backup');
          break;
        }
        case 'download-json':
          downloadJsonBackup();
          break;
        case 'open-modal':
          openModal(btn.getAttribute('data-modal'));
          break;
        case 'close-modal':
          closeModal();
          break;
        case 'confirm-long-rest':
          engine.takeLongRest();
          closeModal();
          break;
        case 'confirm-reset':
          engine.resetToCanonicalState();
          closeModal();
          break;
        case 'quick-temp':
          engine.setTempHp(parseInt(btn.getAttribute('data-val'), 10));
          closeModal();
          break;
        default:
          break;
      }
    });

    // ---- Change & Input Handlers ----
    document.addEventListener('change', function (ev) {
      const target = ev.target;
      const action = target.getAttribute && target.getAttribute('data-action');
      if (action === 'set-conc') {
        engine.setConcentration(target.value || null);
      } else if (action === 'import-json-file') {
        const file = target.files && target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          const res = engine.importJsonString(String(reader.result || ''));
          if (res.ok) closeModal();
        };
        reader.readAsText(file);
      }
    });

    let courtNotesTimer = null;
    document.addEventListener('input', function (ev) {
      const target = ev.target;
      if (target.getAttribute && target.getAttribute('data-action') === 'court-notes-input') {
        clearTimeout(courtNotesTimer);
        const val = target.value;
        courtNotesTimer = setTimeout(function () {
          // Save silently without re-rendering textarea focus away
          engine.getState().courtNotes = val;
          try {
            global.localStorage.setItem(Canon.STORAGE_KEY, JSON.stringify(engine.getState()));
          } catch (_err) { /* noop */ }
        }, 250);
      }
    });

    // ---- Form Submissions ----
    document.addEventListener('submit', function (ev) {
      const form = ev.target.closest('form[data-form]');
      if (!form) return;
      ev.preventDefault();
      const kind = form.getAttribute('data-form');
      const fd = new FormData(form);

      if (kind === 'add-contact') {
        engine.addContact({
          name: fd.get('name'),
          role: fd.get('role'),
          faction: fd.get('faction'),
          stance: fd.get('stance'),
          tag: fd.get('tag'),
          notes: fd.get('notes')
        });
      } else if (kind === 'add-memory') {
        engine.addMemory({
          title: fd.get('title'),
          era: fd.get('era'),
          tag: fd.get('tag'),
          text: fd.get('text')
        });
      } else if (kind === 'add-item') {
        engine.addInventoryItem({
          name: fd.get('name'),
          qty: fd.get('qty'),
          location: fd.get('location'),
          category: fd.get('category'),
          potionPreset: fd.get('potionPreset'),
          notes: fd.get('notes')
        });
      } else if (kind === 'add-log') {
        engine.addManualLog(fd.get('title'), fd.get('detail'), fd.get('category'));
      } else if (kind === 'set-temp-hp') {
        engine.setTempHp(fd.get('tempHp'));
        closeModal();
      } else if (kind === 'adjust-xp') {
        engine.adjustXp(fd.get('delta'));
        closeModal();
      } else if (kind === 'adjust-gold') {
        engine.adjustGold(fd.get('delta'));
        closeModal();
      } else if (kind === 'import-json') {
        const res = engine.importJsonString(String(fd.get('rawJson') || ''));
        if (res.ok) closeModal();
      }
    });

    // ---- Keyboard Shortcuts (Esc closes modal; Alt+1..7 jumps panes) ----
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && activeModal) {
        closeModal();
      }
      if (ev.altKey && ev.key >= '1' && ev.key <= '7') {
        const order = ['combat', 'diplomacy', 'skills', 'relationships', 'memory', 'inventory', 'log'];
        const tab = order[parseInt(ev.key, 10) - 1];
        if (tab) {
          ev.preventDefault();
          engine.setUi({ activeTab: tab });
        }
      }
    });

    engine.subscribe(renderAll);
    engine.onToast(showToast);
    if (diceFx) {
      engine.onDice(function (payload) { diceFx.launch(payload); });
    }
    renderAll();

    // Expose debug handle for inspection/testing
    global.AlDin.instance = engine;

    // Register lightweight offline service worker when served over HTTPS/HTTP
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* optional */ });
    }
  }

  function safeBoot() {
    try {
      boot();
    } catch (err) {
      const pane = document.getElementById('pane-viewport');
      if (pane) {
        pane.innerHTML = `<div class="ledger-card" style="margin:12px;border:2px solid #9f2d20;">
          <h2 class="card-title" style="color:#9f2d20;">Al Din App Error</h2>
          <p style="font-family:monospace;font-size:0.85rem;">${String(err && err.message ? err.message : err)}</p>
        </div>`;
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', safeBoot);
  } else {
    safeBoot();
  }
})(window);
