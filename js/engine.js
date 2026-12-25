/**
 * Al Din (al_din_app) — Live-Play State Engine, Dice Roller & LocalStorage Persistence
 */
(function (global) {
  'use strict';

  const Canon = global.AlDin.Canon;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function formatTimeNow() {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function formatSigned(n) {
    return n >= 0 ? '+' + n : String(n);
  }

  function rollDie(sides) {
    if (global.crypto && global.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      global.crypto.getRandomValues(arr);
      return (arr[0] % sides) + 1;
    }
    return Math.floor(Math.random() * sides) + 1;
  }

  function rollDice(count, sides) {
    const rolls = [];
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const v = rollDie(sides);
      rolls.push(v);
      sum += v;
    }
    return { rolls, sum };
  }

  function parseDiceExpr(expr) {
    const m = String(expr || '').trim().match(/^(\d+)d(\d+)$/i);
    if (!m) return { count: 1, sides: 6 };
    return { count: parseInt(m[1], 10), sides: parseInt(m[2], 10) };
  }

  function rollExpression(expr, flatBonus) {
    const { count, sides } = parseDiceExpr(expr);
    const { rolls, sum } = rollDice(count, sides);
    const bonus = Number(flatBonus) || 0;
    return {
      expr,
      count,
      sides,
      rolls,
      sum,
      bonus,
      total: sum + bonus
    };
  }

  function createEngine() {
    let state = loadState();
    const listeners = [];
    const toastListeners = [];
    const diceListeners = [];

    function notify(skipSave) {
      if (!skipSave) {
        saveState();
      }
      listeners.forEach(function (fn) {
        fn(state);
      });
    }

    function emitToast(toast) {
      toastListeners.forEach(function (fn) {
        fn(toast);
      });
    }

    function emitDice(payload) {
      diceListeners.forEach(function (fn) {
        fn(payload);
      });
    }

    function loadState() {
      const fallback = Canon.createInitialState();
      try {
        const raw = global.localStorage.getItem(Canon.STORAGE_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!parsed || parsed.schemaVersion !== Canon.SCHEMA_VERSION || !parsed.resources || !Array.isArray(parsed.inventory)) {
          return fallback;
        }
        // Merge safely with defaults so new UI keys are always present
        return {
          ...fallback,
          ...parsed,
          meta: { ...fallback.meta, ...(parsed.meta || {}) },
          ui: { ...fallback.ui, ...(parsed.ui || {}) },
          resources: {
            ...fallback.resources,
            ...(parsed.resources || {}),
            slots: {
              1: { ...fallback.resources.slots[1], ...((parsed.resources && parsed.resources.slots && parsed.resources.slots[1]) || {}) },
              2: { ...fallback.resources.slots[2], ...((parsed.resources && parsed.resources.slots && parsed.resources.slots[2]) || {}) },
              3: { ...fallback.resources.slots[3], ...((parsed.resources && parsed.resources.slots && parsed.resources.slots[3]) || {}) },
              4: { ...fallback.resources.slots[4], ...((parsed.resources && parsed.resources.slots && parsed.resources.slots[4]) || {}) }
            },
            deathSaves: {
              ...fallback.resources.deathSaves,
              ...((parsed.resources && parsed.resources.deathSaves) || {})
            },
            turn: {
              ...fallback.resources.turn,
              ...((parsed.resources && parsed.resources.turn) || {})
            }
          }
        };
      } catch (_err) {
        return fallback;
      }
    }

    function saveState() {
      try {
        state.meta.lastSavedAt = new Date().toISOString();
        global.localStorage.setItem(Canon.STORAGE_KEY, JSON.stringify(state));
      } catch (_err) {
        // Storage quota or private mode; keep running in memory
      }
    }

    function addLog(category, title, detail) {
      const entry = {
        id: uid('log'),
        timestamp: formatTimeNow(),
        category: category || 'Narrative',
        title: title,
        detail: detail || ''
      };
      state.log.unshift(entry);
      if (state.log.length > 250) {
        state.log = state.log.slice(0, 250);
      }
      return entry;
    }

    // ---- HUD & Core Resource Actions ----

    function adjustHp(delta) {
      const r = state.resources;
      const amount = Number(delta) || 0;
      if (amount === 0) return;

      if (amount < 0) {
        let dmg = Math.abs(amount);
        let tempAbsorbed = 0;
        if (r.tempHp > 0) {
          tempAbsorbed = Math.min(r.tempHp, dmg);
          r.tempHp -= tempAbsorbed;
          dmg -= tempAbsorbed;
        }
        const prevHp = r.hp;
        r.hp = Math.max(0, r.hp - dmg);
        const detail = tempAbsorbed > 0
          ? `Took ${Math.abs(amount)} dmg (${tempAbsorbed} absorbed by Temp HP). HP ${prevHp} → ${r.hp}/${r.maxHp}.`
          : `Took ${Math.abs(amount)} dmg. HP ${prevHp} → ${r.hp}/${r.maxHp}.`;
        addLog('Combat', `HP ${amount} (${r.hp}/${r.maxHp})`, detail);

        let toastMsg = `HP ${r.hp}/${r.maxHp}`;
        if (r.concentration && dmg > 0) {
          const dc = Math.max(10, Math.floor(Math.abs(amount) / 2));
          toastMsg += ` · Conc DC ${dc} (${r.concentration})`;
        }
        emitToast({
          tone: r.hp === 0 ? 'danger' : 'warn',
          title: `Took ${Math.abs(amount)} Damage`,
          body: toastMsg
        });
      } else {
        const prevHp = r.hp;
        r.hp = Math.min(r.maxHp, r.hp + amount);
        const actual = r.hp - prevHp;
        if (r.hp > 0 && (r.deathSaves.successes > 0 || r.deathSaves.failures > 0)) {
          r.deathSaves = { successes: 0, failures: 0 };
        }
        addLog('Combat', `Healed +${actual} HP (${r.hp}/${r.maxHp})`, `Restored ${actual} HP (requested +${amount}). HP ${prevHp} → ${r.hp}/${r.maxHp}.`);
        emitToast({
          tone: 'success',
          title: `Healed +${actual} HP`,
          body: `Current HP: ${r.hp}/${r.maxHp}`
        });
      }
      notify();
    }

    function setTempHp(amount) {
      const val = Math.max(0, parseInt(amount, 10) || 0);
      const prev = state.resources.tempHp;
      state.resources.tempHp = val;
      addLog('Combat', `Temp HP set to ${val}`, `Temp HP ${prev} → ${val} (5e temp HP does not stack; take higher).`);
      emitToast({ tone: 'info', title: 'Temp HP Updated', body: `Temp HP is now ${val}` });
      notify();
    }

    function addTempHpPrompted(delta) {
      const next = Math.max(0, state.resources.tempHp + (Number(delta) || 0));
      setTempHp(next);
    }

    function toggleShield() {
      const r = state.resources;
      r.shieldActive = !r.shieldActive;
      const ac = r.baseAc + (r.shieldActive ? 5 : 0);
      addLog('Combat', r.shieldActive ? `Shield Active (AC ${ac})` : `Shield Dropped (AC ${ac})`, r.shieldActive ? '+5 AC until start of next turn.' : 'Returned to base Draconic Resilience AC 16.');
      emitToast({
        tone: r.shieldActive ? 'brass' : 'info',
        title: r.shieldActive ? 'Shield Active — AC 21' : 'Shield Cleared — AC 16',
        body: r.shieldActive ? '+5 AC & Magic Missile immunity' : 'Draconic Resilience base AC 16'
      });
      notify();
    }

    function toggleFireResistance(spendSp) {
      const r = state.resources;
      if (!r.fireResistanceActive && spendSp) {
        if (r.sp < 1) {
          emitToast({ tone: 'danger', title: 'Not Enough Sorcery Points', body: 'Draconic Fire Resistance costs 1 SP.' });
          return;
        }
        r.sp -= 1;
        r.fireResistanceActive = true;
        addLog('Combat', 'Elemental Affinity: Fire Resistance (1 SP)', `Spent 1 SP (SP ${r.sp}/${r.maxSp}). Resistant to fire damage for 1 hour.`);
        emitToast({ tone: 'brass', title: 'Fire Resistance Active (1 hr)', body: `Spent 1 SP · SP now ${r.sp}/${r.maxSp}` });
      } else {
        r.fireResistanceActive = !r.fireResistanceActive;
        addLog('Combat', r.fireResistanceActive ? 'Fire Resistance ON' : 'Fire Resistance OFF', 'Toggled Draconic Bloodline fire resistance.');
        emitToast({ tone: 'info', title: r.fireResistanceActive ? 'Fire Resistance ON' : 'Fire Resistance OFF', body: 'Elemental Affinity (Fire)' });
      }
      notify();
    }

    function adjustXp(delta) {
      const amount = parseInt(delta, 10) || 0;
      if (!amount) return;
      const prev = state.resources.xp;
      state.resources.xp = Math.max(0, prev + amount);
      addLog('Narrative', `EXP ${formatSigned(amount)} (${state.resources.xp.toLocaleString()})`, `EXP ${prev.toLocaleString()} → ${state.resources.xp.toLocaleString()} / ${state.resources.xpNext.toLocaleString()}.`);
      emitToast({ tone: 'brass', title: `EXP ${formatSigned(amount)}`, body: `${state.resources.xp.toLocaleString()} / ${state.resources.xpNext.toLocaleString()}` });
      notify();
    }

    function adjustGold(delta) {
      const amount = parseInt(delta, 10) || 0;
      if (!amount) return;
      const prev = state.resources.gold;
      state.resources.gold = Math.max(0, prev + amount);
      addLog('Inventory', `Gold ${formatSigned(amount)} GP (${state.resources.gold} GP)`, `Purse ${prev} GP → ${state.resources.gold} GP.`);
      emitToast({ tone: 'brass', title: `Gold ${formatSigned(amount)} GP`, body: `Purse: ${state.resources.gold} GP` });
      notify();
    }

    function adjustSlot(level, delta) {
      const slot = state.resources.slots[level];
      if (!slot) return;
      const prev = slot.current;
      // Allow up to max + 1 in case Flexible Casting creates an extra temporary slot, floor at 0
      slot.current = Math.max(0, Math.min(slot.max, slot.current + delta));
      if (slot.current === prev) return;
      addLog('Spells', `L${level} Slot ${formatSigned(delta)} (${slot.current}/${slot.max})`, `Manual slot adjustment.`);
      notify();
    }

    function adjustSp(delta) {
      const r = state.resources;
      const prev = r.sp;
      r.sp = Math.max(0, Math.min(r.maxSp, r.sp + delta));
      if (r.sp === prev) return;
      addLog('Spells', `Sorcery Points ${formatSigned(delta)} (${r.sp}/${r.maxSp})`, `Font of Magic pool updated.`);
      notify();
    }

    function adjustLuck(delta) {
      const r = state.resources;
      const prev = r.luck;
      r.luck = Math.max(0, Math.min(r.maxLuck, r.luck + delta));
      if (r.luck === prev) return;
      addLog('Rolls', `Lucky Points ${formatSigned(delta)} (${r.luck}/${r.maxLuck})`, `Lucky feat pool updated.`);
      notify();
    }

    function adjustHd(delta) {
      const r = state.resources;
      const prev = r.hd;
      r.hd = Math.max(0, Math.min(r.maxHd, r.hd + delta));
      if (r.hd === prev) return;
      addLog('Rest', `Hit Dice ${formatSigned(delta)} (${r.hd}/${r.maxHd}d6)`, `Hit Dice pool adjusted.`);
      notify();
    }

    // ---- Flexible Casting (Slot <-> SP) ----

    function meltSlotToSp(level) {
      const r = state.resources;
      const slot = r.slots[level];
      if (!slot || slot.current < 1) {
        emitToast({ tone: 'danger', title: `No L${level} Slots Left`, body: 'Cannot convert an empty spell slot.' });
        return;
      }
      if (r.sp >= r.maxSp) {
        emitToast({ tone: 'warn', title: 'Sorcery Points Full', body: `SP is already at maximum (${r.maxSp}/${r.maxSp}).` });
        return;
      }
      slot.current -= 1;
      const gain = level;
      const prevSp = r.sp;
      r.sp = Math.min(r.maxSp, r.sp + gain);
      const actualGain = r.sp - prevSp;
      const overflowNote = actualGain < gain ? ` (capped at ${r.maxSp} max SP)` : '';
      addLog('Spells', `Flexible Casting: L${level} Slot → +${actualGain} SP`, `L${level} now ${slot.current}/${slot.max}; SP ${prevSp} → ${r.sp}/${r.maxSp}${overflowNote}.`);
      emitToast({
        tone: 'brass',
        title: `Melted L${level} Slot → +${actualGain} SP`,
        body: `L${level}: ${slot.current}/${slot.max} · SP: ${r.sp}/${r.maxSp}${overflowNote}`
      });
      notify();
    }

    function createSlotFromSp(level) {
      const r = state.resources;
      const cost = Canon.FLEXIBLE_CASTING_CREATE_COSTS[level];
      const slot = r.slots[level];
      if (!cost || !slot) return;
      if (r.sp < cost) {
        emitToast({ tone: 'danger', title: 'Insufficient Sorcery Points', body: `Creating an L${level} slot costs ${cost} SP (have ${r.sp}).` });
        return;
      }
      if (slot.current >= slot.max) {
        emitToast({ tone: 'warn', title: `L${level} Slots Already Full`, body: `L${level} is already at ${slot.current}/${slot.max}.` });
        return;
      }
      r.sp -= cost;
      slot.current += 1;
      addLog('Spells', `Flexible Casting: ${cost} SP → +1 L${level} Slot`, `SP now ${r.sp}/${r.maxSp}; L${level} now ${slot.current}/${slot.max}.`);
      emitToast({
        tone: 'brass',
        title: `Created L${level} Slot (-${cost} SP)`,
        body: `L${level}: ${slot.current}/${slot.max} · SP: ${r.sp}/${r.maxSp}`
      });
      notify();
    }

    // ---- Rests ----

    function rollHitDie() {
      const r = state.resources;
      if (r.hd < 1) {
        emitToast({ tone: 'danger', title: 'No Hit Dice Remaining', body: `0/${r.maxHd}d6 available.` });
        return null;
      }
      const d = rollDie(r.hdDie);
      const heal = Math.max(1, d + r.hdConMod);
      r.hd -= 1;
      const prevHp = r.hp;
      r.hp = Math.min(r.maxHp, r.hp + heal);
      const actual = r.hp - prevHp;
      addLog('Rest', `Short Rest Hit Die: +${actual} HP`, `Rolled 1d6 (${d}) + ${r.hdConMod} CON = ${heal} HP (${prevHp} → ${r.hp}/${r.maxHp}). HD ${r.hd}/${r.maxHd}d6.`);
      emitToast({
        tone: 'success',
        title: `Hit Die: [${d}] + ${r.hdConMod} = +${heal} HP`,
        body: `HP ${r.hp}/${r.maxHp} · Hit Dice left: ${r.hd}/${r.maxHd}d6`
      });
      emitDice({
        banner: `Hit Die +${heal} HP`,
        bannerTone: 'gold',
        dice: [{ sides: r.hdDie, value: d, theme: 'heal', tag: '+' + r.hdConMod }]
      });
      notify();
      return { die: d, mod: r.hdConMod, heal, actual, hp: r.hp, hd: r.hd };
    }

    function takeLongRest() {
      const r = state.resources;
      const hdRecover = Math.max(1, Math.floor(r.maxHd / 2)); // 3 HD at level 7
      const prevHd = r.hd;
      r.hp = r.maxHp;
      r.tempHp = 0;
      r.shieldActive = false;
      r.fireResistanceActive = false;
      r.mirrorImages = 0;
      r.sp = r.maxSp;
      r.luck = r.maxLuck;
      r.hd = Math.min(r.maxHd, r.hd + hdRecover);
      Object.keys(r.slots).forEach(function (lvl) {
        r.slots[lvl].current = r.slots[lvl].max;
      });
      r.concentration = null;
      r.deathSaves = { successes: 0, failures: 0 };
      r.turn = { actionUsed: false, bonusUsed: false, reactionUsed: false, slotSpellCast: false, quickenUsed: false };
      addLog(
        'Rest',
        'Long Rest Completed',
        `Restored HP to ${r.maxHp}/${r.maxHp}, all Spell Slots (4/3/3/1), SP 7/7, Luck 3/3, and Hit Dice ${prevHd} → ${r.hd}/${r.maxHd}d6.`
      );
      emitToast({
        tone: 'success',
        title: 'Long Rest Complete',
        body: `HP ${r.maxHp}/${r.maxHp} · Slots Full · SP 7/7 · Luck 3/3 · HD ${r.hd}/${r.maxHd}`
      });
      notify();
    }

    // ---- Concentration, Conditions & Death Saves ----

    function setConcentration(spellName) {
      const prev = state.resources.concentration;
      const next = spellName || null;
      if (prev === next) return;
      state.resources.concentration = next;
      addLog('Spells', next ? `Concentrating: ${next}` : `Dropped Concentration${prev ? ' (' + prev + ')' : ''}`, next && prev ? `Replaced previous concentration (${prev}).` : '');
      emitToast({
        tone: next ? 'brass' : 'info',
        title: next ? `Concentration: ${next}` : 'Concentration Cleared',
        body: prev && next ? `Ended ${prev}` : 'Ready for next concentration spell'
      });
      notify();
    }

    function toggleCondition(cond) {
      const list = state.resources.conditions;
      const idx = list.indexOf(cond);
      if (idx >= 0) {
        list.splice(idx, 1);
        addLog('Combat', `Condition Removed: ${cond}`, list.length ? `Active: ${list.join(', ')}` : 'No active conditions.');
      } else {
        list.push(cond);
        // 5.5e RAW: Incapacitated (and conditions that inflict it) immediately breaks Concentration
        const breaksConc = ['Incapacitated', 'Paralyzed', 'Petrified', 'Stunned', 'Unconscious'].includes(cond);
        if (breaksConc && state.resources.concentration) {
          const prevConc = state.resources.concentration;
          state.resources.concentration = null;
          addLog('Combat', `Condition Applied: ${cond} (Broke Conc: ${prevConc})`, `5.5e: Incapacitated ends Concentration immediately.`);
          emitToast({ tone: 'danger', title: `${cond} Broke Concentration`, body: `Lost ${prevConc} (5.5e RAW)` });
        } else {
          addLog('Combat', `Condition Applied: ${cond}`, `Active: ${list.join(', ')}`);
        }
      }
      notify();
    }

    // ---- 5.5e (2024 PHB) Turn Economy & Spell Eligibility Engine ----

    const INCAPACITATING_CONDITIONS = ['Incapacitated', 'Paralyzed', 'Petrified', 'Stunned', 'Unconscious'];

    function getSpellActionType(spell) {
      if (spell.actionType) return spell.actionType;
      if (/Reaction/i.test(spell.castTime)) return 'reaction';
      if (/Bonus/i.test(spell.castTime)) return 'bonus';
      return 'action';
    }

    function getAvailableSlotLevels(spell) {
      if (spell.level === 0) return [0];
      const maxLvl = spell.upcastMax || 4;
      const avail = [];
      for (let l = spell.level; l <= maxLvl; l++) {
        if (state.resources.slots[l] && state.resources.slots[l].current > 0) {
          avail.push(l);
        }
      }
      return avail;
    }

    function getSpellEligibility(spell) {
      const r = state.resources;
      const turn = r.turn || { actionUsed: false, bonusUsed: false, reactionUsed: false, slotSpellCast: false, quickenUsed: false };
      const actType = getSpellActionType(spell);
      const availSlots = getAvailableSlotLevels(spell);

      // 1. Check Incapacitating conditions (5.5e: cannot take Actions, Bonus Actions, or Reactions)
      const blockingCond = r.conditions.find(function (c) { return INCAPACITATING_CONDITIONS.includes(c); });
      if (blockingCond) {
        return {
          actionType: actType,
          availableSlots: availSlots,
          defaultSlot: availSlots[0] || spell.level,
          isUpcastOnly: spell.level > 0 && availSlots.length > 0 && availSlots[0] > spell.level,
          canCastNormal: false,
          normalReason: `${blockingCond} (Cannot Cast)`,
          canSubtle: false,
          subtleReason: blockingCond,
          canQuicken: false,
          quickenReason: blockingCond,
          cardDisabled: true,
          cardReason: `${blockingCond} — No Actions`
        };
      }

      // 2. Check Spell Slot availability (5.5e: Level 1+ spells require any available slot >= spell.level)
      const hasSlot = spell.level === 0 || availSlots.length > 0;
      const isUpcastOnly = spell.level > 0 && availSlots.length > 0 && availSlots[0] > spell.level;

      // 3. 5.5e "One Spell with a Spell Slot per Turn" + Quickened Spell Restriction
      // Note: Reaction spells (Shield) are typically cast off-turn, so allow Reaction when Reaction is ready even if a slot was spent on Al Din's turn.
      const blockedBySlotPerTurn = spell.level > 0 && actType !== 'reaction' && turn.slotSpellCast;
      const blockedByQuickenSlotRule = spell.level > 0 && actType !== 'reaction' && turn.quickenUsed;

      // 4. Normal Cast check
      let canCastNormal = true;
      let normalReason = '';
      if (!hasSlot) {
        canCastNormal = false;
        normalReason = `No L${spell.level}+ Slots`;
      } else if (blockedBySlotPerTurn) {
        canCastNormal = false;
        normalReason = '1 Slot/Turn (5.5e)';
      } else if (blockedByQuickenSlotRule) {
        canCastNormal = false;
        normalReason = 'Quickened This Turn';
      } else if (actType === 'action' && turn.actionUsed) {
        canCastNormal = false;
        normalReason = 'Action Used';
      } else if (actType === 'bonus' && turn.bonusUsed) {
        canCastNormal = false;
        normalReason = 'Bonus Used';
      } else if (actType === 'reaction' && turn.reactionUsed) {
        canCastNormal = false;
        normalReason = 'Reaction Used';
      }

      // 5. Subtle Spell (1 SP) check
      let canSubtle = canCastNormal && r.sp >= 1;
      let subtleReason = !canCastNormal ? normalReason : (r.sp < 1 ? 'Need 1 SP' : '');

      // 6. Quickened Spell (2 SP) check — 5.5e RAW:
      // - Only applies to 1-Action spells (changes casting time to Bonus Action)
      // - Requires Bonus Action available & 2 SP
      // - Cannot use if a Level 1+ spell was already cast this turn (nor if Quicken already used)
      let canQuicken = true;
      let quickenReason = '';
      if (actType !== 'action') {
        canQuicken = false;
        quickenReason = actType === 'bonus' ? 'Already Bonus' : 'Reaction Only';
      } else if (!hasSlot) {
        canQuicken = false;
        quickenReason = `No L${spell.level}+ Slots`;
      } else if (turn.slotSpellCast) {
        canQuicken = false;
        quickenReason = 'L1+ Cast (5.5e)';
      } else if (turn.quickenUsed) {
        canQuicken = false;
        quickenReason = 'Quicken Used';
      } else if (turn.bonusUsed) {
        canQuicken = false;
        quickenReason = 'Bonus Used';
      } else if (r.sp < 2) {
        canQuicken = false;
        quickenReason = 'Need 2 SP';
      }

      const cardDisabled = !canCastNormal && !canSubtle && !canQuicken;
      let cardReason = '';
      if (cardDisabled) {
        if (!hasSlot) cardReason = `No L${spell.level}+ Slots`;
        else if (blockedBySlotPerTurn) cardReason = '1 Slot/Turn Used (5.5e)';
        else if (blockedByQuickenSlotRule) cardReason = 'Quickened This Turn (5.5e)';
        else if (actType === 'action' && turn.actionUsed) cardReason = 'Action Used';
        else if (actType === 'bonus' && turn.bonusUsed) cardReason = 'Bonus Action Used';
        else if (actType === 'reaction' && turn.reactionUsed) cardReason = 'Reaction Used';
      }

      return {
        actionType: actType,
        availableSlots: availSlots,
        defaultSlot: availSlots[0] || spell.level,
        isUpcastOnly,
        canCastNormal,
        normalReason,
        canSubtle,
        subtleReason,
        canQuicken,
        quickenReason,
        cardDisabled,
        cardReason,
        isOffTurnReactionHint: actType === 'reaction' && turn.slotSpellCast && canCastNormal
      };
    }

    function nextTurn() {
      const r = state.resources;
      r.turn = {
        actionUsed: false,
        bonusUsed: false,
        reactionUsed: false,
        slotSpellCast: false,
        quickenUsed: false
      };
      let shieldNote = '';
      if (r.shieldActive) {
        r.shieldActive = false;
        shieldNote = ' · Shield (+5 AC) expired at start of turn';
      }
      addLog('Combat', 'New Turn Started (5.5e)', `Reset Action, Bonus, Reaction & 1-Slot/Turn limit${shieldNote}.`);
      emitToast({
        tone: 'info',
        title: 'New Turn Ready',
        body: `Action, Bonus, Reaction & Slot/Turn reset${shieldNote}`
      });
      notify();
    }

    function toggleTurnFlag(flag) {
      const r = state.resources;
      if (!r.turn) {
        r.turn = { actionUsed: false, bonusUsed: false, reactionUsed: false, slotSpellCast: false, quickenUsed: false };
      }
      if (flag === 'slotSpellCast' && (r.turn.slotSpellCast || r.turn.quickenUsed)) {
        r.turn.slotSpellCast = false;
        r.turn.quickenUsed = false;
        notify();
      } else if (flag in r.turn) {
        r.turn[flag] = !r.turn[flag];
        notify();
      }
    }

    function clearConditions() {
      if (!state.resources.conditions.length) return;
      state.resources.conditions = [];
      addLog('Combat', 'All Conditions Cleared', '');
      notify();
    }

    function toggleDeathSave(kind, index) {
      const ds = state.resources.deathSaves;
      const current = ds[kind];
      ds[kind] = current === index ? index - 1 : index;
      addLog('Combat', `Death Saves: ${ds.successes}✓ / ${ds.failures}✗`, 'Updated death saving throw trackers.');
      notify();
    }

    function rollDeathSave() {
      const ds = state.resources.deathSaves;
      const r = state.resources;
      const d = rollDie(20);
      let msg = '';
      let tone = 'info';
      if (d === 20) {
        r.hp = Math.max(1, r.hp);
        ds.successes = 0;
        ds.failures = 0;
        msg = 'NAT 20! Al Din regains 1 HP and consciousness!';
        tone = 'success';
      } else if (d === 1) {
        ds.failures = Math.min(3, ds.failures + 2);
        msg = `NAT 1! Two failures (${ds.successes}✓ / ${ds.failures}✗).`;
        tone = 'danger';
      } else if (d >= 10) {
        ds.successes = Math.min(3, ds.successes + 1);
        msg = `Success [${d}] (${ds.successes}✓ / ${ds.failures}✗)${ds.successes === 3 ? ' — STABILIZED!' : ''}`;
        tone = 'success';
      } else {
        ds.failures = Math.min(3, ds.failures + 1);
        msg = `Failure [${d}] (${ds.successes}✓ / ${ds.failures}✗)${ds.failures === 3 ? ' — 3 FAILURES!' : ''}`;
        tone = 'danger';
      }
      addLog('Rolls', `Death Save: ${d}`, msg);
      emitToast({ tone, title: `Death Save: ${d}`, body: msg });
      emitDice({
        banner: d === 20 ? 'NAT 20! +1 HP!' : d >= 10 ? `Death Save Pass (${d})` : `Death Save Fail (${d})`,
        bannerTone: d === 20 ? 'crit' : d >= 10 ? 'gold' : 'danger',
        dice: [{ sides: 20, value: d, theme: d >= 10 ? 'heal' : 'danger', tag: 'Death' }]
      });
      notify();
    }

    function resetDeathSaves() {
      state.resources.deathSaves = { successes: 0, failures: 0 };
      notify();
    }

    // ---- Dice Rolling (Checks, Saves, Tools, Lucky Reroll) ----

    function rollD20Check(label, modifier, mode, category) {
      const rollMode = mode || state.ui.rollMode || 'normal';
      const mod = Number(modifier) || 0;
      const d1 = rollDie(20);
      let d2 = null;
      let chosen = d1;

      if (rollMode === 'advantage') {
        d2 = rollDie(20);
        chosen = Math.max(d1, d2);
      } else if (rollMode === 'disadvantage') {
        d2 = rollDie(20);
        chosen = Math.min(d1, d2);
      }

      const total = chosen + mod;
      const modeTag = rollMode === 'advantage' ? 'Adv' : rollMode === 'disadvantage' ? 'Dis' : 'Normal';
      const diceStr = d2 !== null ? `[${d1}, ${d2}] → ${chosen}` : `[${d1}]`;
      const natNote = chosen === 20 ? ' · NAT 20!' : chosen === 1 ? ' · NAT 1!' : '';

      const rollObj = {
        id: uid('roll'),
        label,
        mod,
        mode: rollMode,
        dice: d2 !== null ? [d1, d2] : [d1],
        chosen,
        total,
        luckyUsed: false,
        timestamp: formatTimeNow()
      };
      state.lastRoll = rollObj;

      addLog(
        category || 'Rolls',
        `${label} (${modeTag}): ${total}`,
        `d20 ${diceStr} ${formatSigned(mod)} = ${total}${natNote}`
      );
      emitToast({
        tone: chosen === 20 ? 'success' : chosen === 1 ? 'danger' : 'brass',
        title: `${label} (${modeTag}): ${total}`,
        body: `d20 ${diceStr} ${formatSigned(mod)}${natNote}`,
        canLucky: state.resources.luck > 0
      });
      const fxDice = d2 !== null
        ? [
            { sides: 20, value: d1, theme: rollMode === 'advantage' ? 'heal' : 'danger', dropped: d1 !== chosen, tag: d1 === chosen ? 'Kept' : 'Drop' },
            { sides: 20, value: d2, theme: rollMode === 'advantage' ? 'heal' : 'danger', dropped: d2 !== chosen || d1 === d2, tag: (d2 === chosen && d1 !== d2) ? 'Kept' : (d1 === d2 ? 'Tie' : 'Drop') }
          ]
        : [{ sides: 20, value: d1, theme: 'gold', tag: formatSigned(mod) }];
      emitDice({
        banner: `${label}: ${total}${chosen === 20 ? ' ✨ NAT 20!' : chosen === 1 ? ' 💀 NAT 1' : ''}`,
        bannerTone: chosen === 20 ? 'crit' : chosen === 1 ? 'danger' : 'gold',
        dice: fxDice
      });
      notify();
      return rollObj;
    }

    function rollWithLuck(label, modifier, category) {
      const r = state.resources;
      if (r.luck < 1) {
        emitToast({ tone: 'danger', title: 'No Luck Points Left', body: '0/3 Lucky points available until Long Rest.' });
        return null;
      }
      r.luck -= 1;
      const d1 = rollDie(20);
      const d2 = rollDie(20);
      const chosen = Math.max(d1, d2);
      const mod = Number(modifier) || 0;
      const total = chosen + mod;
      const natNote = chosen === 20 ? ' · NAT 20!' : '';

      const rollObj = {
        id: uid('roll'),
        label,
        mod,
        mode: 'lucky',
        dice: [d1, d2],
        chosen,
        total,
        luckyUsed: true,
        timestamp: formatTimeNow()
      };
      state.lastRoll = rollObj;

      addLog(
        category || 'Rolls',
        `${label} (Lucky -1): ${total}`,
        `Rolled [${d1}, ${d2}] → ${chosen} ${formatSigned(mod)} = ${total}${natNote}. Luck left: ${r.luck}/${r.maxLuck}.`
      );
      emitToast({
        tone: 'brass',
        title: `🍀 ${label} (Lucky): ${total}`,
        body: `[${d1}, ${d2}] → ${chosen} ${formatSigned(mod)} · Luck ${r.luck}/${r.maxLuck}`
      });
      emitDice({
        banner: `🍀 ${label}: ${total}`,
        bannerTone: chosen === 20 ? 'crit' : 'gold',
        dice: [
          { sides: 20, value: d1, theme: 'lucky', dropped: d1 !== chosen, tag: 'Luck' },
          { sides: 20, value: d2, theme: 'lucky', dropped: d2 !== chosen && d1 !== d2, tag: 'Luck' }
        ]
      });
      notify();
      return rollObj;
    }

    function spendLuckOnLastRoll() {
      const r = state.resources;
      if (!state.lastRoll) {
        // Standalone Luck d20
        return rollWithLuck('Lucky d20 Roll', 0, 'Rolls');
      }
      if (r.luck < 1) {
        emitToast({ tone: 'danger', title: 'No Luck Points Left', body: '0/3 Lucky points remaining.' });
        return null;
      }
      r.luck -= 1;
      const extra = rollDie(20);
      const prev = state.lastRoll;
      const allDice = prev.dice.concat([extra]);
      const chosen = Math.max(prev.chosen, extra);
      const total = chosen + prev.mod;
      state.lastRoll = {
        ...prev,
        dice: allDice,
        chosen,
        total,
        luckyUsed: true,
        timestamp: formatTimeNow()
      };
      addLog(
        'Rolls',
        `Lucky Reroll on ${prev.label}: ${total}`,
        `Added Lucky d20 [${extra}] to ${JSON.stringify(prev.dice)} → took ${chosen} ${formatSigned(prev.mod)} = ${total}. Luck ${r.luck}/${r.maxLuck}.`
      );
      emitToast({
        tone: 'brass',
        title: `🍀 Lucky Reroll (${prev.label}): ${total}`,
        body: `Extra d20: [${extra}] → Best ${chosen} ${formatSigned(prev.mod)} · Luck ${r.luck}/${r.maxLuck}`
      });
      emitDice({
        banner: `🍀 Lucky Reroll: ${total}`,
        bannerTone: chosen === 20 ? 'crit' : 'gold',
        dice: [{ sides: 20, value: extra, theme: 'lucky', tag: 'Lucky' }]
      });
      notify();
      return state.lastRoll;
    }

    // ---- Spell Casting & Inline Metamagic ----

    function castSpell(spellId, requestedLevel, metamagic) {
      const spell = Canon.SPELLS.find(function (s) { return s.id === spellId; });
      if (!spell) return;

      const r = state.resources;
      if (!r.turn) {
        r.turn = { actionUsed: false, bonusUsed: false, reactionUsed: false, slotSpellCast: false, quickenUsed: false };
      }
      const elig = getSpellEligibility(spell);

      // Enforce 5.5e spellcasting & metamagic eligibility rules
      if (metamagic === 'quicken' && !elig.canQuicken) {
        emitToast({ tone: 'danger', title: `Cannot Quicken ${spell.name}`, body: elig.quickenReason || 'Blocked by 5.5e rules.' });
        return;
      }
      if (metamagic === 'subtle' && !elig.canSubtle) {
        emitToast({ tone: 'danger', title: `Cannot Subtle-Cast ${spell.name}`, body: elig.subtleReason || 'Blocked by 5.5e rules.' });
        return;
      }
      if (!metamagic && !elig.canCastNormal) {
        emitToast({ tone: 'danger', title: `Cannot Cast ${spell.name}`, body: elig.normalReason || 'Blocked by 5.5e rules.' });
        return;
      }

      const castLevel = spell.level === 0 ? 0 : Math.max(spell.level, Number(requestedLevel) || elig.defaultSlot || spell.level);
      const metaCost = metamagic === 'subtle' ? 1 : metamagic === 'quicken' ? 2 : 0;
      const metaLabel = metamagic === 'subtle' ? 'Subtle (1 SP)' : metamagic === 'quicken' ? 'Quicken (2 SP)' : '';

      // Validate Metamagic SP
      if (metaCost > 0 && r.sp < metaCost) {
        emitToast({
          tone: 'danger',
          title: `Need ${metaCost} SP for ${metamagic === 'subtle' ? 'Subtle' : 'Quicken'}`,
          body: `Current Sorcery Points: ${r.sp}/${r.maxSp}. Melt a slot in Flexible Casting.`
        });
        return;
      }

      // Validate Spell Slot if leveled
      if (castLevel > 0) {
        const slot = r.slots[castLevel];
        if (!slot || slot.current < 1) {
          emitToast({
            tone: 'danger',
            title: `No L${castLevel} Spell Slots Left`,
            body: `L${castLevel} is at 0/${slot ? slot.max : 0}. Select a higher available slot or convert SP.`
          });
          return;
        }
        slot.current -= 1;
      }

      if (metaCost > 0) {
        r.sp -= metaCost;
      }

      // Update 5.5e Turn Economy live!
      if (metamagic === 'quicken') {
        r.turn.bonusUsed = true;
        r.turn.quickenUsed = true;
        if (castLevel > 0) r.turn.slotSpellCast = true;
      } else if (elig.actionType === 'action') {
        r.turn.actionUsed = true;
        if (castLevel > 0) r.turn.slotSpellCast = true;
      } else if (elig.actionType === 'bonus') {
        r.turn.bonusUsed = true;
        if (castLevel > 0) r.turn.slotSpellCast = true;
      } else if (elig.actionType === 'reaction') {
        r.turn.reactionUsed = true;
      }

      // Side effects
      const notes = [];
      if (castLevel > 0) {
        notes.push(`L${castLevel} slot (${r.slots[castLevel].current}/${r.slots[castLevel].max})`);
      } else {
        notes.push('Cantrip');
      }
      if (metaLabel) {
        notes.push(`${metaLabel} → SP ${r.sp}/${r.maxSp}`);
      }

      if (spell.activatesShield) {
        r.shieldActive = true;
        notes.push('AC → 21');
      }
      if (spell.mirrorImageHelper) {
        r.mirrorImages = 3;
        notes.push('3 Duplicates active (AC 13)');
      }
      if (spell.concentration) {
        if (r.concentration && r.concentration !== spell.name) {
          notes.push(`Ended Conc: ${r.concentration}`);
        }
        r.concentration = spell.name;
        notes.push(`Conc: ${spell.name}`);
      }

      // Automated attack & damage rolling for combat spells
      let rollSummary = '';
      let spellFxPayload = null;
      if (spell.raySpell) {
        const numRays = spell.baseRays + (castLevel - spell.level);
        const rayTexts = [];
        const rayFxDice = [];
        let affinityApplied = false;
        let totalPotentialDmg = 0;
        let anyCrit = false;
        for (let i = 1; i <= numRays; i++) {
          const atkDie = rollDie(20);
          const atkTotal = atkDie + spell.attackBonus;
          const isCrit = atkDie === 20;
          if (isCrit) anyCrit = true;
          const dmgExpr = isCrit ? '4d6' : spell.rayDamageDice;
          const bonus = !affinityApplied ? spell.elementalAffinityBonus : 0;
          const dmg = rollExpression(dmgExpr, bonus);
          if (!affinityApplied) affinityApplied = true;
          totalPotentialDmg += dmg.total;
          rayTexts.push(`R${i}: Atk ${atkTotal}${isCrit ? ' CRIT' : atkDie === 1 ? ' MISS' : ''} (${dmg.total}${bonus ? ' w/+4' : ''})`);
          rayFxDice.push({ sides: 20, value: atkDie, theme: 'gold', tag: `R${i} Atk` });
          rayFxDice.push({ sides: 6, value: dmg.rolls[0], theme: 'fire', tag: `R${i} Fire` });
        }
        rollSummary = `${numRays} rays → ${rayTexts.join(' | ')} (Sum if all hit: ${totalPotentialDmg} Fire)`;
        spellFxPayload = {
          banner: `🔥 ${spell.name} (${numRays} Rays · ${totalPotentialDmg} Fire)`,
          bannerTone: anyCrit ? 'crit' : 'gold',
          dice: rayFxDice
        };
      } else if (spell.attackBonus && spell.damageDice) {
        const atkDie = rollDie(20);
        const atkTotal = atkDie + spell.attackBonus;
        const isCrit = atkDie === 20;
        const parsed = parseDiceExpr(spell.damageDice);
        const diceCount = isCrit ? parsed.count * 2 : parsed.count;
        const dmg = rollExpression(`${diceCount}d${parsed.sides}`, spell.damageFlat);
        state.lastRoll = {
          id: uid('roll'),
          label: `${spell.name} Attack`,
          mod: spell.attackBonus,
          mode: 'normal',
          dice: [atkDie],
          chosen: atkDie,
          total: atkTotal,
          luckyUsed: false,
          timestamp: formatTimeNow()
        };
        const flatText = spell.damageFlat ? ` + ${spell.damageFlat}` : '';
        rollSummary = `Atk [${atkDie}] + ${spell.attackBonus} = ${atkTotal}${isCrit ? ' CRIT!' : atkDie === 1 ? ' NAT 1!' : ''} · Dmg [${dmg.rolls.join(', ')}]${flatText} = ${dmg.total} ${spell.damageType}`;
        const dmgTheme = spell.damageType === 'Fire' ? 'fire' : 'cold';
        spellFxPayload = {
          banner: `${spell.name}: Atk ${atkTotal} · ${dmg.total} ${spell.damageType}`,
          bannerTone: isCrit ? 'crit' : atkDie === 1 ? 'danger' : 'gold',
          dice: [{ sides: 20, value: atkDie, theme: 'gold', tag: 'Atk' }].concat(
            dmg.rolls.map(function (rv) {
              return { sides: parsed.sides, value: rv, theme: dmgTheme, tag: spell.damageType };
            })
          )
        };
      } else if (spell.saveDC) {
        rollSummary = `${spell.saveAbility || 'Check'} DC ${spell.saveDC}`;
      }

      const title = `Cast ${spell.name}${castLevel > 0 ? ' (L' + castLevel + ')' : ''}${metamagic ? ' · ' + (metamagic === 'subtle' ? 'Subtle' : 'Quicken') : ''}`;
      const detail = [notes.join(' · '), rollSummary].filter(Boolean).join(' — ');

      addLog('Spells', title, detail);
      emitToast({
        tone: 'brass',
        title,
        body: rollSummary || notes.join(' · '),
        canLucky: Boolean(spell.attackBonus && !spell.raySpell && r.luck > 0)
      });
      if (spellFxPayload) {
        emitDice(spellFxPayload);
      }
      notify();
    }

    function rollMirrorImageCheck() {
      const r = state.resources;
      const count = r.mirrorImages;
      if (count <= 0) {
        emitToast({ tone: 'info', title: 'No Active Duplicates', body: 'Cast Mirror Image to conjure 3 duplicates.' });
        return;
      }
      const threshold = count === 3 ? 6 : count === 2 ? 8 : 11;
      const d = rollDie(20);
      const hitDupe = d >= threshold;
      const msg = hitDupe
        ? `Rolled [${d}] (needed ${threshold}+) → Attack targets a DUPLICATE (AC 13)!`
        : `Rolled [${d}] (needed ${threshold}+) → Attack targets AL DIN (AC ${r.baseAc + (r.shieldActive ? 5 : 0)}).`;
      addLog('Combat', `Mirror Image Check (${count} dupes): ${d}`, msg);
      emitToast({ tone: hitDupe ? 'success' : 'warn', title: hitDupe ? 'Duplicate Intercepts!' : 'Targets Al Din', body: msg });
      emitDice({
        banner: hitDupe ? `Mirror Intercept (${d})` : `Targets Al Din (${d})`,
        bannerTone: hitDupe ? 'gold' : 'danger',
        dice: [{ sides: 20, value: d, theme: 'lucky', tag: 'Mirror' }]
      });
      notify();
    }

    function adjustMirrorImages(delta) {
      state.resources.mirrorImages = Math.max(0, Math.min(3, state.resources.mirrorImages + delta));
      notify();
    }

    // ---- Two-Way Synced Inventory & Potion Consumption ----

    function getConsumableItems() {
      return state.inventory.filter(function (item) {
        return Boolean(item.potionType);
      });
    }

    function useConsumable(itemId) {
      const item = state.inventory.find(function (i) { return i.id === itemId; });
      if (!item) return;
      if (item.qty < 1) {
        emitToast({ tone: 'danger', title: `Out of ${item.name}`, body: 'Quantity is 0 in Inventory.' });
        return;
      }
      item.qty -= 1;
      if (item.qty === 0 && item.location !== 'Used') {
        item.location = 'Used';
      }

      if (item.healDice) {
        const healRoll = rollExpression(item.healDice, item.healFlat || 0);
        const r = state.resources;
        const prevHp = r.hp;
        r.hp = Math.min(r.maxHp, r.hp + healRoll.total);
        const actual = r.hp - prevHp;
        const detail = `Rolled ${item.healDice} [${healRoll.rolls.join(', ')}] + ${item.healFlat || 0} = ${healRoll.total} HP (${prevHp} → ${r.hp}/${r.maxHp}). Remaining: ×${item.qty}.`;
        addLog('Inventory', `Drank ${item.name} (+${actual} HP)`, detail);
        emitToast({
          tone: 'success',
          title: `Drank ${item.name}: +${healRoll.total} HP`,
          body: `[${healRoll.rolls.join(', ')}]+${item.healFlat || 0} · HP ${r.hp}/${r.maxHp} · Left: ×${item.qty}`
        });
        emitDice({
          banner: `Potion +${healRoll.total} HP`,
          bannerTone: 'gold',
          dice: healRoll.rolls.map(function (rv) {
            return { sides: healRoll.sides, value: rv, theme: 'heal', tag: 'Heal' };
          })
        });
      } else {
        const detail = `Consumed ${item.name} (${item.notes || 'Consumable'}). Remaining: ×${item.qty}.`;
        addLog('Inventory', `Used ${item.name}`, detail);
        emitToast({
          tone: 'brass',
          title: `Used ${item.name}`,
          body: `Remaining in inventory: ×${item.qty}`
        });
      }
      notify();
    }

    function adjustItemQty(itemId, delta) {
      const item = state.inventory.find(function (i) { return i.id === itemId; });
      if (!item) return;
      const prev = item.qty;
      item.qty = Math.max(0, item.qty + delta);
      if (item.qty === prev) return;
      if (prev === 0 && item.qty > 0 && item.location === 'Used') {
        item.location = 'In Pack';
      }
      addLog('Inventory', `${item.name} (${formatSigned(delta)} → ×${item.qty})`, `Location: ${item.location}.`);
      notify();
    }

    function cycleItemLocation(itemId) {
      const item = state.inventory.find(function (i) { return i.id === itemId; });
      if (!item) return;
      const idx = Canon.INVENTORY_LOCATIONS.indexOf(item.location);
      const nextLoc = Canon.INVENTORY_LOCATIONS[(idx + 1) % Canon.INVENTORY_LOCATIONS.length];
      item.location = nextLoc;
      addLog('Inventory', `Moved ${item.name} → [${nextLoc}]`, `Quantity: ×${item.qty}.`);
      emitToast({ tone: 'info', title: `${item.name}`, body: `Location: ${nextLoc}` });
      notify();
    }

    function addInventoryItem(payload) {
      const name = String(payload.name || '').trim();
      if (!name) return;
      const qty = Math.max(0, parseInt(payload.qty, 10) || 1);
      const location = Canon.INVENTORY_LOCATIONS.includes(payload.location) ? payload.location : 'In Pack';
      const category = String(payload.category || 'Gear').trim() || 'Gear';
      const notes = String(payload.notes || '').trim();

      const newItem = {
        id: uid('inv'),
        name,
        qty,
        location,
        category,
        notes
      };
      if (payload.potionPreset === 'regular') {
        newItem.potionType = 'regular';
        newItem.healDice = '2d4';
        newItem.healFlat = 2;
      } else if (payload.potionPreset === 'greater') {
        newItem.potionType = 'greater';
        newItem.healDice = '4d4';
        newItem.healFlat = 4;
      } else if (payload.potionPreset === 'antivenom') {
        newItem.potionType = 'antivenom';
      }

      state.inventory.unshift(newItem);
      addLog('Inventory', `Added ${name} (×${qty})`, `Stored [${location}]${notes ? ' — ' + notes : ''}`);
      emitToast({ tone: 'success', title: 'Item Added to Pack', body: `${name} (×${qty}) [${location}]` });
      notify();
    }

    function deleteInventoryItem(itemId) {
      const idx = state.inventory.findIndex(function (i) { return i.id === itemId; });
      if (idx < 0) return;
      const removed = state.inventory.splice(idx, 1)[0];
      addLog('Inventory', `Removed ${removed.name}`, `Deleted from inventory.`);
      notify();
    }

    // ---- Relationships ----

    function cycleContactStance(contactId) {
      const c = state.relationships.find(function (r) { return r.id === contactId; });
      if (!c) return;
      const idx = Canon.STANCES.indexOf(c.stance);
      const next = Canon.STANCES[(idx + 1) % Canon.STANCES.length];
      const prev = c.stance;
      c.stance = next;
      addLog('Narrative', `Stance: ${c.name} (${prev} → ${next})`, `Faction: ${c.faction}`);
      emitToast({ tone: 'info', title: `${c.name}: ${next}`, body: c.faction });
      notify();
    }

    function addContact(payload) {
      const name = String(payload.name || '').trim();
      if (!name) return;
      const contact = {
        id: uid('rel'),
        name,
        role: String(payload.role || 'Contact').trim(),
        faction: Canon.FACTIONS.includes(payload.faction) ? payload.faction : Canon.FACTIONS[0],
        stance: Canon.STANCES.includes(payload.stance) ? payload.stance : 'Neutral',
        tag: Canon.CANON_TAGS.includes(payload.tag) ? payload.tag : 'Confirmed Fact',
        notes: String(payload.notes || '').trim()
      };
      state.relationships.unshift(contact);
      addLog('Narrative', `Added Contact: ${contact.name}`, `[${contact.faction}] · ${contact.stance} · [${contact.tag}]`);
      emitToast({ tone: 'success', title: `Contact Added: ${contact.name}`, body: `${contact.faction} (${contact.stance})` });
      notify();
    }

    function updateContactNotes(contactId, newNotes) {
      const c = state.relationships.find(function (r) { return r.id === contactId; });
      if (!c) return;
      c.notes = String(newNotes || '');
      notify();
    }

    function deleteContact(contactId) {
      const idx = state.relationships.findIndex(function (r) { return r.id === contactId; });
      if (idx < 0) return;
      const removed = state.relationships.splice(idx, 1)[0];
      addLog('Narrative', `Removed Contact: ${removed.name}`, '');
      notify();
    }

    // ---- Memory (1st-Person) ----

    function addMemory(payload) {
      const title = String(payload.title || '').trim();
      const text = String(payload.text || '').trim();
      if (!title || !text) return;
      const mem = {
        id: uid('mem'),
        title,
        era: String(payload.era || 'Live Session · Sol Cañar (1701)').trim(),
        tag: Canon.CANON_TAGS.includes(payload.tag) ? payload.tag : 'Confirmed Fact',
        text
      };
      state.memories.unshift(mem);
      addLog('Narrative', `Memory Logged: ${title}`, `[${mem.tag}] (${mem.era})`);
      emitToast({ tone: 'brass', title: '1st-Person Memory Recorded', body: `${title} [${mem.tag}]` });
      notify();
    }

    function deleteMemory(memId) {
      const idx = state.memories.findIndex(function (m) { return m.id === memId; });
      if (idx < 0) return;
      state.memories.splice(idx, 1);
      notify();
    }

    // ---- Court Notes & UI State ----

    function setCourtNotes(text) {
      state.courtNotes = String(text || '');
      notify();
    }

    function setUi(patch) {
      state.ui = { ...state.ui, ...patch };
      notify();
    }

    function addManualLog(title, detail, category) {
      const t = String(title || '').trim();
      if (!t) return;
      addLog(category || 'Narrative', t, String(detail || '').trim());
      emitToast({ tone: 'info', title: 'Session Note Logged', body: t });
      notify();
    }

    function clearLog() {
      state.log = [];
      addLog('Narrative', 'Session Log Cleared', 'Started fresh log sheet.');
      notify();
    }

    // ---- Reset, Export & Import ----

    function resetToCanonicalState() {
      state = Canon.createInitialState();
      saveState();
      emitToast({ tone: 'warn', title: 'Reset to Canonical Live State', body: 'HP 34/51 · Slots 1/0/3/1 · SP 1/7 · Luck 2/3 · HD 5/7d6' });
      notify(true);
    }

    function exportJsonString() {
      return JSON.stringify(state, null, 2);
    }

    function importJsonString(rawText) {
      try {
        const parsed = JSON.parse(rawText);
        if (!parsed || typeof parsed !== 'object' || !parsed.resources || !Array.isArray(parsed.inventory)) {
          throw new Error('Missing required Al Din state fields (resources, inventory).');
        }
        const fallback = Canon.createInitialState();
        state = {
          ...fallback,
          ...parsed,
          schemaVersion: Canon.SCHEMA_VERSION,
          meta: { ...fallback.meta, ...(parsed.meta || {}) },
          ui: { ...fallback.ui, ...(parsed.ui || {}) },
          resources: {
            ...fallback.resources,
            ...(parsed.resources || {}),
            slots: {
              1: { ...fallback.resources.slots[1], ...((parsed.resources.slots && parsed.resources.slots[1]) || {}) },
              2: { ...fallback.resources.slots[2], ...((parsed.resources.slots && parsed.resources.slots[2]) || {}) },
              3: { ...fallback.resources.slots[3], ...((parsed.resources.slots && parsed.resources.slots[3]) || {}) },
              4: { ...fallback.resources.slots[4], ...((parsed.resources.slots && parsed.resources.slots[4]) || {}) }
            },
            deathSaves: {
              ...fallback.resources.deathSaves,
              ...(parsed.resources.deathSaves || {})
            },
            turn: {
              ...fallback.resources.turn,
              ...(parsed.resources.turn || {})
            }
          }
        };
        addLog('Narrative', 'Imported State Backup (JSON)', 'Restored Al Din dossier from JSON payload.');
        emitToast({ tone: 'success', title: 'JSON State Imported', body: `HP ${state.resources.hp}/${state.resources.maxHp} · ${state.inventory.length} items` });
        notify();
        return { ok: true };
      } catch (err) {
        emitToast({ tone: 'danger', title: 'Import Failed', body: err.message || 'Invalid JSON format.' });
        return { ok: false, error: err.message };
      }
    }

    function buildStatusSnapshotMarkdown() {
      const r = state.resources;
      const ac = r.baseAc + (r.shieldActive ? 5 : 0);
      const potions = getConsumableItems().map(function (p) { return `${p.name} (×${p.qty})`; }).join(', ');
      return [
        `**Al Din — Live Snapshot** (Lvl 7 Draconic Sorcerer [Fire] / Wayfarer / Diamond Guild)`,
        `- **HP:** ${r.hp}/${r.maxHp}${r.tempHp ? ` (+${r.tempHp} Temp)` : ''} | **AC:** ${ac}${r.shieldActive ? ' (Shield)' : ''} | **EXP:** ${r.xp.toLocaleString()}/${r.xpNext.toLocaleString()} | **Gold:** ${r.gold} GP`,
        `- **Slots:** L1 ${r.slots[1].current}/${r.slots[1].max} · L2 ${r.slots[2].current}/${r.slots[2].max} · L3 ${r.slots[3].current}/${r.slots[3].max} · L4 ${r.slots[4].current}/${r.slots[4].max}`,
        `- **SP:** ${r.sp}/${r.maxSp} | **Luck:** ${r.luck}/${r.maxLuck} | **HD:** ${r.hd}/${r.maxHd}d6`,
        `- **Concentration:** ${r.concentration || 'None'} | **Conditions:** ${r.conditions.length ? r.conditions.join(', ') : 'None'}`,
        `- **Potions/Antivenom:** ${potions}`
      ].join('\n');
    }

    function buildSessionLogMarkdown() {
      const lines = ['## Al Din — Session Log (Reverse-Chronological)'];
      state.log.forEach(function (entry) {
        lines.push(`- **[${entry.timestamp}] [${entry.category}] ${entry.title}**${entry.detail ? ' — ' + entry.detail : ''}`);
      });
      return lines.join('\n');
    }

    function buildFullDossierMarkdown() {
      const invLines = state.inventory.map(function (i) {
        return `- ${i.name} (×${i.qty}) [${i.location}]${i.notes ? ' — ' + i.notes : ''}`;
      });
      const memLines = state.memories.map(function (m) {
        return `### ${m.title} [${m.tag}] (${m.era})\n${m.text}`;
      });
      return [
        buildStatusSnapshotMarkdown(),
        '',
        '## Inventory',
        invLines.join('\n'),
        '',
        '## First-Person Memory (Al Din POV)',
        memLines.join('\n\n'),
        '',
        buildSessionLogMarkdown()
      ].join('\n');
    }

    return {
      getState: function () { return state; },
      subscribe: function (fn) { listeners.push(fn); },
      onToast: function (fn) { toastListeners.push(fn); },
      onDice: function (fn) { diceListeners.push(fn); },
      // HUD & Resources
      adjustHp,
      setTempHp,
      addTempHpPrompted,
      toggleShield,
      toggleFireResistance,
      adjustXp,
      adjustGold,
      adjustSlot,
      adjustSp,
      adjustLuck,
      adjustHd,
      // Flexible Casting & Spells
      meltSlotToSp,
      createSlotFromSp,
      castSpell,
      getSpellEligibility,
      nextTurn,
      toggleTurnFlag,
      rollMirrorImageCheck,
      adjustMirrorImages,
      // Rests
      rollHitDie,
      takeLongRest,
      // Status
      setConcentration,
      toggleCondition,
      clearConditions,
      toggleDeathSave,
      rollDeathSave,
      resetDeathSaves,
      // Checks & Dice
      rollD20Check,
      rollWithLuck,
      spendLuckOnLastRoll,
      // Inventory & Potions
      getConsumableItems,
      useConsumable,
      adjustItemQty,
      cycleItemLocation,
      addInventoryItem,
      deleteInventoryItem,
      // Relationships & Memory
      cycleContactStance,
      addContact,
      updateContactNotes,
      deleteContact,
      addMemory,
      deleteMemory,
      // Court Notes, UI & Log
      setCourtNotes,
      setUi,
      addManualLog,
      clearLog,
      // Persistence & Export
      resetToCanonicalState,
      exportJsonString,
      importJsonString,
      buildStatusSnapshotMarkdown,
      buildSessionLogMarkdown,
      buildFullDossierMarkdown,
      formatSigned
    };
  }

  global.AlDin = global.AlDin || {};
  global.AlDin.createEngine = createEngine;
  global.AlDin.Utils = { deepClone, formatSigned };
})(window);
