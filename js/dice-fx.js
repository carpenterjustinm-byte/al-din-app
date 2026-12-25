/**
 * Al Din (al_din_app) — Arabian Nights Flying Polyhedral Dice FX
 * Zero dependencies · Pure faceted SVG dice (d20, d10, d8, d6, d4) with smooth flight arcs
 */
(function (global) {
  'use strict';

  function buildDieSvg(sides, value, theme) {
    const palettes = {
      gold:    { fill: '#1e234a', stroke: '#ffd978', facet: 'rgba(255,217,120,0.22)', text: '#fff7e0' },
      fire:    { fill: '#5c1414', stroke: '#ff7a45', facet: 'rgba(255,148,77,0.28)',  text: '#fff0d6' },
      cold:    { fill: '#10354a', stroke: '#5ef2e6', facet: 'rgba(94,242,230,0.25)',  text: '#e6fffe' },
      heal:    { fill: '#0e3c33', stroke: '#4df2c6', facet: 'rgba(77,242,198,0.26)',  text: '#e8fff9' },
      lucky:   { fill: '#351b63', stroke: '#d4b3ff', facet: 'rgba(212,179,255,0.28)', text: '#fff5ff' },
      danger:  { fill: '#4d1018', stroke: '#ff5c4d', facet: 'rgba(255,92,77,0.26)',   text: '#ffd9d4' },
      crit:    { fill: '#6e4707', stroke: '#fff0a8', facet: 'rgba(255,240,168,0.38)', text: '#ffffff' }
    };
    const p = palettes[theme] || palettes.gold;

    let shape = '';
    if (sides === 20) {
      shape = `
        <polygon points="50,4 91,27 91,73 50,96 9,73 9,27" fill="${p.fill}" stroke="${p.stroke}" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="50,15 80,66 20,66" fill="${p.facet}" stroke="${p.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="50" y1="4" x2="50" y2="15" stroke="${p.stroke}" stroke-width="1.8"/>
        <line x1="91" y1="27" x2="80" y2="66" stroke="${p.stroke}" stroke-width="1.5" opacity="0.7"/>
        <line x1="9" y1="27" x2="20" y2="66" stroke="${p.stroke}" stroke-width="1.5" opacity="0.7"/>
        <line x1="91" y1="73" x2="80" y2="66" stroke="${p.stroke}" stroke-width="1.5" opacity="0.7"/>
        <line x1="9" y1="73" x2="20" y2="66" stroke="${p.stroke}" stroke-width="1.5" opacity="0.7"/>
        <line x1="50" y1="96" x2="20" y2="66" stroke="${p.stroke}" stroke-width="1.5" opacity="0.7"/>
        <line x1="50" y1="96" x2="80" y2="66" stroke="${p.stroke}" stroke-width="1.5" opacity="0.7"/>
      `;
    } else if (sides === 10) {
      shape = `
        <polygon points="50,5 92,46 50,95 8,46" fill="${p.fill}" stroke="${p.stroke}" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="50,5 72,50 50,74 28,50" fill="${p.facet}" stroke="${p.stroke}" stroke-width="1.6"/>
        <line x1="8" y1="46" x2="28" y2="50" stroke="${p.stroke}" stroke-width="1.5"/>
        <line x1="92" y1="46" x2="72" y2="50" stroke="${p.stroke}" stroke-width="1.5"/>
        <line x1="50" y1="74" x2="50" y2="95" stroke="${p.stroke}" stroke-width="1.5"/>
      `;
    } else if (sides === 8) {
      shape = `
        <polygon points="50,5 92,50 50,95 8,50" fill="${p.fill}" stroke="${p.stroke}" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="50,18 76,56 24,56" fill="${p.facet}" stroke="${p.stroke}" stroke-width="1.8"/>
      `;
    } else if (sides === 4) {
      shape = `
        <polygon points="50,8 92,86 8,86" fill="${p.fill}" stroke="${p.stroke}" stroke-width="4" stroke-linejoin="round"/>
        <line x1="50" y1="8" x2="50" y2="58" stroke="${p.stroke}" stroke-width="1.5" opacity="0.65"/>
        <line x1="8" y1="86" x2="50" y2="58" stroke="${p.stroke}" stroke-width="1.5" opacity="0.65"/>
        <line x1="92" y1="86" x2="50" y2="58" stroke="${p.stroke}" stroke-width="1.5" opacity="0.65"/>
      `;
    } else {
      // d6 beveled genie-brass cube
      shape = `
        <rect x="12" y="12" width="76" height="76" rx="15" fill="${p.fill}" stroke="${p.stroke}" stroke-width="4"/>
        <rect x="21" y="21" width="58" height="58" rx="9" fill="${p.facet}" stroke="${p.stroke}" stroke-width="1.5" opacity="0.75"/>
      `;
    }

    const textY = sides === 4 ? 68 : sides === 20 ? 57 : 58;
    const fontSize = String(value).length >= 2 ? 27 : 31;

    return `
      <svg class="flying-die-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${shape}
        <text class="flying-die-num" x="50" y="${textY}" text-anchor="middle" fill="${p.text}" font-size="${fontSize}" font-weight="900" font-family="SFMono-Regular, Consolas, monospace">${value}</text>
      </svg>
    `;
  }

  function createDiceFx(containerEl) {
    let activeTimers = [];

    function clearOld() {
      if (!containerEl) return;
      while (containerEl.children.length > 14) {
        containerEl.removeChild(containerEl.firstChild);
      }
    }

    function launch(eventPayload) {
      if (!containerEl || !eventPayload || !Array.isArray(eventPayload.dice) || !eventPayload.dice.length) return;
      clearOld();

      const diceList = eventPayload.dice.slice(0, 8); // cap visual clutter on huge volleys
      const count = diceList.length;

      // Optional floating headline banner when dice land
      if (eventPayload.banner) {
        const banner = document.createElement('div');
        banner.className = 'dice-fx-banner tone-' + (eventPayload.bannerTone || 'gold');
        banner.textContent = eventPayload.banner;
        containerEl.appendChild(banner);
        setTimeout(function () {
          if (banner.parentNode) banner.parentNode.removeChild(banner);
        }, 1650);
      }

      diceList.forEach(function (die, idx) {
        const sides = die.sides || 20;
        const val = die.value;
        const isCrit = sides === 20 && val === 20;
        const isFumble = sides === 20 && val === 1;
        const theme = isCrit ? 'crit' : isFumble ? 'danger' : (die.theme || 'gold');

        const wrap = document.createElement('div');
        wrap.className = 'flying-die' +
          (isCrit ? ' is-crit' : '') +
          (isFumble ? ' is-fumble' : '') +
          (die.dropped ? ' is-dropped' : '');

        // Spread landing positions cleanly across the middle-upper viewport
        const spreadX = count === 1
          ? 0
          : ((idx / (count - 1)) - 0.5) * Math.min(240, count * 68);
        const spreadY = (idx % 2 === 0 ? -16 : 18) + (Math.random() * 14 - 7);

        // Launch from alternating left/right bottom corners across the screen
        const fromLeft = idx % 2 === 0;
        const startX = fromLeft ? -58 : 58; // vw
        const endX = fromLeft ? 62 : -62;   // vw
        const startY = 34 + (idx * 5);      // vh
        const endY = -36 - (idx * 3);       // vh
        const spinMid = (fromLeft ? 1 : -1) * (360 + (idx % 3) * 180);
        const spinEnd = spinMid + (fromLeft ? 280 : -280);
        const delayMs = idx * 75;

        wrap.style.setProperty('--start-x', startX + 'vw');
        wrap.style.setProperty('--start-y', startY + 'vh');
        wrap.style.setProperty('--mid-x', Math.round(spreadX) + 'px');
        wrap.style.setProperty('--mid-y', Math.round(spreadY) + 'px');
        wrap.style.setProperty('--end-x', endX + 'vw');
        wrap.style.setProperty('--end-y', endY + 'vh');
        wrap.style.setProperty('--spin-mid', spinMid + 'deg');
        wrap.style.setProperty('--spin-end', spinEnd + 'deg');
        wrap.style.animationDelay = delayMs + 'ms';

        // Start with a random tumbling face, then lock onto the real rolled value!
        const initFace = Math.floor(Math.random() * sides) + 1;
        wrap.innerHTML = buildDieSvg(sides, initFace, theme) +
          `<span class="flying-die-tag">d${sides}${die.tag ? ' · ' + die.tag : ''}</span>`;

        containerEl.appendChild(wrap);

        // Rapid tumble-number flicker during flight before locking onto true result
        const numEl = wrap.querySelector('.flying-die-num');
        let ticks = 0;
        const flicker = setInterval(function () {
          ticks++;
          if (!numEl || ticks >= 5) {
            clearInterval(flicker);
            if (numEl) numEl.textContent = String(val);
            return;
          }
          numEl.textContent = String(Math.floor(Math.random() * sides) + 1);
        }, 70);

        const cleanupTimer = setTimeout(function () {
          clearInterval(flicker);
          if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        }, 1750 + delayMs);
        activeTimers.push(cleanupTimer);
      });
    }

    return { launch };
  }

  global.AlDin = global.AlDin || {};
  global.AlDin.createDiceFx = createDiceFx;
})(window);
