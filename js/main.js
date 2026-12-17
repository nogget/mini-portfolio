/*
  main.js — the bedroom + the desktop inside the monitor.

  Everything a recruiter needs is already in the HTML (index.html and
  projects/cougar-electric.html). This file only adds the fun layer on top:
  parallax, the zoom into the CRT, the boot/login screens, and the desktop.
  The desktop windows copy their text from the plain portfolio, so there is
  only one place to edit content.
*/

// ---------------------------------------------------------------------------
// CONFIG: the only place to change links and the login password.
// ---------------------------------------------------------------------------
const CONFIG = {
  name: 'Ayanne',
  userName: 'Aya',
  username: 'aya',
  password: 'goldfish', // shown on the sticky note on the monitor (change it here, the note updates itself)

  // also written into index.html (mailto links) so it works without JavaScript
  email: 'xnogget@gmail.com',
  linkedin: 'https://www.linkedin.com/in/aya-amboy-0a3a15400/',

  github: 'https://github.com/nogget',
  caseStudy: 'projects/cougar-electric.html',
  teamRepo: 'https://github.com/Hameazy/Cougar-Electric-Mobile-App',
  mapPR: 'https://github.com/Hameazy/Cougar-Electric-Mobile-App/pull/19',
  formsPR: 'https://github.com/Hameazy/Cougar-Electric-Mobile-App/pull/27',
  pairplayDemo: 'demos/pairplay/',
  pairplayCode: 'https://github.com/nogget/mini-portfolio/tree/main/code/pairplay',
  pairplayZip: 'downloads/pairplay-source.zip',

  // Date/Time Properties (click the wall calendar) shows events from these PUBLIC
  // Google Calendars only. Never list a personal calendar here: anything listed is
  // readable by visitors. To show your own events, make a separate calendar just for
  // the portfolio, set it to public, and add its "Calendar ID" below.
  // The wall calendar opens my schedule: these Google Calendars, shown together.
  // Visitors can only see a calendar that is public: Google Calendar > Settings > the
  // calendar > "Make available to public". Pick "See only free/busy (hide details)" there
  // to show when you're busy without showing what the events are.
  scheduleCalendars: [
    { id: 'xnogget@gmail.com', color: '#039BE5' },
    { id: 'en.usa#holiday@group.v.calendar.google.com', color: '#0B8043' },
  ],
  // Public iCal feed of the same calendar: the schedule window's "Subscribe (iCal)" link.
  icalUrl: 'https://calendar.google.com/calendar/ical/xnogget%40gmail.com/public/basic.ics',
  // Google Calendar "add this calendar" link: the schedule window's "Add to Google Calendar" button.
  addCalendarUrl: 'https://calendar.google.com/calendar/u/0?cid=eG5vZ2dldEBnbWFpbC5jb20',
  publicCalendars: [
    { id: 'en.usa#holiday@group.v.calendar.google.com', name: 'US Holidays', color: '#0B8043' },
  ],
  // A Google API key restricted to the Calendar API and your site's address.
  // Without one, the calendar shows built-in US holidays.
  googleApiKey: '',
  // "Book a Meeting": a booking page (for example a Google Calendar appointment
  // schedule link). Without one, the button opens a ready-to-send email instead.
  bookingUrl: '',
  calendarTimeZone: 'America/Los_Angeles',
};

(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => reduceMotion.matches;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // =========================================================================
  // Sound: tiny Windows-ish blips made with Web Audio (no audio files).
  // Only plays after the visitor has clicked something; the tray speaker mutes it.
  // =========================================================================
  const Sound = (function () {
    const KEY = 'nogget-muted';
    let ctx = null;
    let muted = false;
    try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* private mode */ }
    function audio() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    // one note: frequency (Hz), start offset (s), length (s), wave type, volume
    function note(c, freq, at, len, type, vol) {
      const t = c.currentTime + at;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + len + 0.05);
    }
    function noise(c, at, len, vol) {
      const t = c.currentTime + at;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = c.createBufferSource();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      filter.type = 'lowpass'; filter.frequency.value = 900;
      gain.gain.value = vol;
      src.buffer = buf;
      src.connect(filter).connect(gain).connect(c.destination);
      src.start(t);
    }
    const SOUNDS = {
      // a soft rising chord when the desktop appears
      startup: (c) => [[311, 0], [392, 0.12], [466, 0.24], [622, 0.36], [784, 0.5]].forEach(([f, at]) => note(c, f, at, 1.6 - at, 'triangle', 0.08)),
      // the same idea going down
      logoff: (c) => [[784, 0], [622, 0.12], [466, 0.24], [311, 0.38]].forEach(([f, at]) => note(c, f, at, 1.1 - at * 0.5, 'triangle', 0.08)),
      shutdown: (c) => [[659, 0], [523, 0.18], [392, 0.36], [262, 0.56]].forEach(([f, at]) => note(c, f, at, 1.4 - at, 'triangle', 0.08)),
      // a two-note "dun-dun" for errors
      error: (c) => { note(c, 440, 0, 0.18, 'square', 0.05); note(c, 330, 0.16, 0.3, 'square', 0.05); },
      // a single bell for info messages
      ding: (c) => { note(c, 1319, 0, 0.6, 'sine', 0.1); note(c, 2637, 0, 0.3, 'sine', 0.03); },
      // a short tick for the Start button
      click: (c) => note(c, 1800, 0, 0.04, 'square', 0.03),
      tada: (c) => [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3]].forEach(([f, at]) => note(c, f, at, 0.7, 'triangle', 0.09)),
      boom: (c) => { noise(c, 0, 0.6, 0.5); note(c, 90, 0, 0.5, 'sine', 0.2); },
      // instant messages: a soft two-note pop in, a quick blip out (original, not any app's real sound)
      imIn: (c) => { note(c, 988, 0, 0.12, 'sine', 0.09); note(c, 1319, 0.08, 0.22, 'sine', 0.08); },
      imOut: (c) => note(c, 740, 0, 0.08, 'triangle', 0.06),
      // the drive tray motor: a short low whirr and a click
      tray: (c) => { noise(c, 0, 0.32, 0.18); note(c, 95, 0, 0.3, 'sawtooth', 0.025); note(c, 2400, 0.3, 0.03, 'square', 0.02); },
    };
    return {
      play(name) {
        if (muted || !SOUNDS[name]) return;
        const c = audio();
        if (c) { try { SOUNDS[name](c); } catch (e) { /* audio is optional */ } }
      },
      get muted() { return muted; },
      toggle() {
        muted = !muted;
        try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
        if (!muted) this.play('ding');
        return muted;
      },
    };
  })();

  // small DOM builder: h('div', {class: 'x', onclick: fn}, child, 'text')
  function h(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        if (value === undefined || value === null || value === false) continue;
        if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
        else if (key === 'html') node.innerHTML = value; // only used with our own static strings
        else node.setAttribute(key, value === true ? '' : value);
      }
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child.nodeType ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  // ---------------------------------------------------------------------------
  // Apply CONFIG to the static HTML (so the JS version and the HTML agree)
  // ---------------------------------------------------------------------------
  $$('[data-config-email]').forEach((a) => a.setAttribute('href', 'mailto:' + CONFIG.email));
  $$('[data-config-email-text]').forEach((s) => { s.textContent = CONFIG.email; });
  $$('[data-config-linkedin]').forEach((a) => a.setAttribute('href', CONFIG.linkedin));
  const stickyText = $('#sticky-pw-text');
  if (stickyText) stickyText.textContent = CONFIG.password;

  // ---------------------------------------------------------------------------
  // ICONS (original little SVGs, no logos)
  // ---------------------------------------------------------------------------
  const ICON = {
    folder: '<svg viewBox="0 0 48 48"><path d="M4 12h15l4 4h21v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#e8b84a"/><path d="M4 18h40v22a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#f7d36b"/><path d="M4 18h40v3H4z" fill="#fff" opacity=".35"/></svg>',
    docs: '<svg viewBox="0 0 48 48"><path d="M4 12h15l4 4h21v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#e8b84a"/><rect x="12" y="8" width="22" height="26" fill="#fff" stroke="#9aa"/><path d="M15 14h16M15 18h16M15 22h12" stroke="#7a8db8" stroke-width="2"/><path d="M4 20h40v20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#f7d36b"/></svg>',
    projects: '<svg viewBox="0 0 48 48"><path d="M4 12h15l4 4h21v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#e8b84a"/><path d="M4 18h40v22a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#f7d36b"/><path d="M26 22l-6 10h5l-3 8 9-12h-5l3-6z" fill="#2f6fe0"/></svg>',
    resume: '<svg viewBox="0 0 48 48"><path d="M10 4h20l8 8v32H10z" fill="#fff" stroke="#7a8aa6" stroke-width="2"/><path d="M30 4v8h8" fill="#dfe7f5" stroke="#7a8aa6" stroke-width="2"/><circle cx="19" cy="17" r="4" fill="#2f6fe0"/><path d="M14 27h20M14 31h20M14 35h14" stroke="#2f6fe0" stroke-width="2"/></svg>',
    ie: '<svg viewBox="0 0 48 48"><defs><linearGradient id="ie-b" gradientUnits="userSpaceOnUse" x1="14" y1="12" x2="34" y2="40"><stop offset="0" stop-color="#7cd0ff"/><stop offset=".55" stop-color="#1f7ae0"/><stop offset="1" stop-color="#0a3fa8"/></linearGradient><linearGradient id="ie-y" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#e08a00"/></linearGradient></defs><g transform="rotate(-30 24 26)"><path d="M1 26A23 9.5 0 0 1 47 26A22 6 0 0 0 1 26Z" fill="url(#ie-y)"/></g><path d="M35.5 26A11.5 11.5 0 1 0 32.8 33.4" fill="none" stroke="url(#ie-b)" stroke-width="7.5"/><rect x="15" y="23.2" width="24.3" height="5" fill="url(#ie-b)"/><path d="M17 18a9 9 0 0 1 8-5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/><g transform="rotate(-30 24 26)"><path d="M47 26A23 9.5 0 0 1 1 26A22 6 0 0 0 47 26Z" fill="url(#ie-y)"/></g></svg>',
    globe: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#3b8de8"/><path d="M14 14c6 2 4 8 10 8s4 8-2 10M30 9c-2 5 4 7 8 7M32 36c0-4 4-6 6-4" fill="none" stroke="#7ee27a" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="24" r="18" fill="none" stroke="#1d4fa8" stroke-width="2"/><ellipse cx="18" cy="16" rx="7" ry="4" fill="#fff" opacity=".3"/></svg>',
    mail: '<svg viewBox="0 0 48 48"><rect x="5" y="11" width="38" height="27" rx="2" fill="#fff" stroke="#6b7da3" stroke-width="2"/><path d="M5 13l19 14 19-14" fill="none" stroke="#6b7da3" stroke-width="2"/><circle cx="37" cy="34" r="8" fill="#f5b900"/><path d="M37 30v5M37 37.5v.5" stroke="#5a3a00" stroke-width="2.4" stroke-linecap="round"/></svg>',
    bin: '<svg viewBox="0 0 48 48"><path d="M12 14h24l-3 28H15z" fill="#d8e4f0" stroke="#7a8aa6" stroke-width="2"/><rect x="9" y="10" width="30" height="5" rx="2" fill="#b8c7da" stroke="#7a8aa6" stroke-width="2"/><path d="M19 19l1 18M24 19v18M29 19l-1 18" stroke="#7a8aa6" stroke-width="2"/><path d="M16 9c2-4 6-2 8-5 2 3 6 1 8 5" fill="#f4f0e0" stroke="#999"/></svg>',
    binEmpty: '<svg viewBox="0 0 48 48"><path d="M12 14h24l-3 28H15z" fill="#d8e4f0" stroke="#7a8aa6" stroke-width="2"/><rect x="9" y="10" width="30" height="5" rx="2" fill="#b8c7da" stroke="#7a8aa6" stroke-width="2"/><path d="M19 19l1 18M24 19v18M29 19l-1 18" stroke="#7a8aa6" stroke-width="2"/></svg>',
    mine: '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" fill="#c0c0c0" stroke="#7b7b7b" stroke-width="2"/><circle cx="24" cy="25" r="10" fill="#111"/><path d="M24 9v32M8 25h32M13 14l22 22M35 14L13 36" stroke="#111" stroke-width="3"/><circle cx="20" cy="21" r="3" fill="#fff"/></svg>',
    calc: '<svg viewBox="0 0 48 48"><rect x="8" y="3" width="32" height="42" rx="3" fill="#d4d0c8" stroke="#6d6d6d" stroke-width="2"/><rect x="12" y="7" width="24" height="9" fill="#e8f4d8" stroke="#6d6d6d"/><path d="M32 13h-6" stroke="#333" stroke-width="2"/><g fill="#fff" stroke="#6d6d6d"><rect x="12" y="20" width="6" height="5"/><rect x="21" y="20" width="6" height="5"/><rect x="30" y="20" width="6" height="5"/><rect x="12" y="28" width="6" height="5"/><rect x="21" y="28" width="6" height="5"/><rect x="30" y="28" width="6" height="5"/><rect x="12" y="36" width="6" height="5"/><rect x="21" y="36" width="6" height="5"/></g><rect x="30" y="36" width="6" height="5" fill="#e0524a" stroke="#6d6d6d"/></svg>',
    im: '<svg viewBox="0 0 48 48"><path d="M6 8h30a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H20l-9 8v-8H6a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="#ffd34d" stroke="#a87a00" stroke-width="2"/><path d="M14 20c3-4 9-4 12 0c-3 4-9 4-12 0z" fill="#ff8a2a"/><path d="M14 20l-4-3v6z" fill="#ff8a2a"/><circle cx="22" cy="19" r="1.3" fill="#111"/><circle cx="34" cy="14" r="2" fill="none" stroke="#fff" stroke-width="1.2"/><circle cx="31" cy="25" r="1.4" fill="none" stroke="#fff" stroke-width="1"/></svg>',
    imWarn: '<svg viewBox="0 0 48 48"><path d="M26 4L12 26h10L16 44l22-26H27L34 4z" fill="#e0242a" stroke="#7a0e10" stroke-width="2" stroke-linejoin="round"/></svg>',
    imBlock: '<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="11" fill="#ffd8a8" stroke="#8a5a2a" stroke-width="2"/><circle cx="20" cy="24" r="1.6"/><circle cx="28" cy="24" r="1.6"/><path d="M19 31q5 -3 10 0" fill="none" stroke="#333" stroke-width="1.6"/><circle cx="24" cy="24" r="19" fill="none" stroke="#e0242a" stroke-width="4"/><path d="M11 11l26 26" stroke="#e0242a" stroke-width="4"/></svg>',
    imExpr: '<svg viewBox="0 0 48 48"><path d="M6 30c0-14 12-22 24-20s14 14 6 18s-4 10-12 10S6 40 6 30z" fill="#d79a4a" stroke="#7a4e1a" stroke-width="2"/><circle cx="16" cy="24" r="4" fill="#e0242a"/><circle cx="24" cy="17" r="4" fill="#2f6fe0"/><circle cx="33" cy="18" r="3.5" fill="#3cb043"/><circle cx="17" cy="34" r="3.5" fill="#ffd34d"/></svg>',
    imVideo: '<svg viewBox="0 0 48 48"><rect x="6" y="14" width="26" height="20" rx="3" fill="#b8b8b8" stroke="#777" stroke-width="2"/><path d="M32 20l10-6v20l-10-6z" fill="#b8b8b8" stroke="#777" stroke-width="2"/><circle cx="19" cy="24" r="5" fill="#8a8a8a"/></svg>',
    imTalk: '<svg viewBox="0 0 48 48"><circle cx="18" cy="18" r="7" fill="#b8b8b8" stroke="#777" stroke-width="2"/><path d="M6 42c0-10 6-14 12-14s12 4 12 14z" fill="#b8b8b8" stroke="#777" stroke-width="2"/><path d="M32 12q6 6 0 12M37 8q10 10 0 20" fill="none" stroke="#999" stroke-width="2.5"/></svg>',
    imSend: '<svg viewBox="0 0 48 48"><path d="M4 22l38-14-10 34-8-12z" fill="#fff" stroke="#555" stroke-width="2" stroke-linejoin="round"/><path d="M24 30l18-22" stroke="#555" stroke-width="2"/><path d="M4 34h10M2 40h12" stroke="#888" stroke-width="2"/></svg>',
    imFish: '<svg viewBox="0 0 64 64"><rect width="64" height="64" fill="#7fd0ff"/><path d="M0 50q8-4 16 0t16 0t16 0t16 0V64H0z" fill="#e3b462"/><path d="M8 52c-4-10 4-14 0-24" fill="none" stroke="#2fbf5a" stroke-width="3"/><path d="M14 32c8-12 30-12 38 0c-8 12-30 12-38 0z" fill="#ff8a2a"/><path d="M14 32l-10-8v16z" fill="#ff6a1a"/><circle cx="44" cy="29" r="3" fill="#fff"/><circle cx="45" cy="29" r="1.6" fill="#111"/><path d="M28 22q4-6 10-2" fill="#ff6a1a"/><circle cx="54" cy="14" r="3" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="50" cy="6" r="2" fill="none" stroke="#fff" stroke-width="1.2"/></svg>',
    imCat: '<svg viewBox="0 0 64 64"><rect width="64" height="64" fill="#c9b8ff"/><g fill="#fff" opacity=".5"><circle cx="8" cy="10" r="2"/><circle cx="54" cy="8" r="1.5"/><circle cx="58" cy="40" r="2"/></g><path d="M14 22l4-14 10 10h8l10-10 4 14v18c0 12-10 18-18 18s-18-6-18-18z" fill="#4a4a5a"/><circle cx="25" cy="32" r="5" fill="#ffd34d"/><circle cx="39" cy="32" r="5" fill="#ffd34d"/><path d="M25 28v8M39 28v8" stroke="#111" stroke-width="2.5"/><path d="M29 42l3 3l3-3z" fill="#ff8fb1"/><path d="M10 40h12M10 46h12M42 40h12M42 46h12" stroke="#ddd" stroke-width="1.2"/></svg>',
    star: '<svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="6" fill="#ffd36b" stroke="#b5862a" stroke-width="2"/><path d="M24 11l4 9 10 1-7.5 6.5L33 37l-9-5-9 5 2.5-9.5L10 21l10-1z" fill="#fff" stroke="#b5862a" stroke-width="1.5"/></svg>',
    notepad: '<svg viewBox="0 0 48 48"><rect x="10" y="6" width="28" height="36" fill="#fff" stroke="#6b7da3" stroke-width="2"/><rect x="10" y="6" width="28" height="6" fill="#7fb2f0"/><path d="M15 18h18M15 23h18M15 28h18M15 33h12" stroke="#9aa6bf" stroke-width="2"/></svg>',
    html: '<svg viewBox="0 0 48 48"><path d="M10 4h20l8 8v32H10z" fill="#fff" stroke="#7a8aa6" stroke-width="2"/><circle cx="31" cy="33" r="9" fill="#3b8de8"/><path d="M26 30c3 1 2 4 5 4s2 3 0 4" fill="none" stroke="#7ee27a" stroke-width="2.5"/><path d="M15 15h12M15 20h14M15 25h8" stroke="#9aa6bf" stroke-width="2"/></svg>',
    link: '<svg viewBox="0 0 48 48"><path d="M10 4h20l8 8v32H10z" fill="#fff" stroke="#7a8aa6" stroke-width="2"/><rect x="14" y="20" width="20" height="14" rx="3" fill="#e9f1ff" stroke="#3b6fd0"/><path d="M19 30l10-8M24 22h5v5" fill="none" stroke="#3b6fd0" stroke-width="2.4"/><rect x="10" y="38" width="9" height="6" fill="#fff" stroke="#7a8aa6"/><path d="M12 43l5-4" stroke="#3b6fd0" stroke-width="2"/></svg>',
    code: '<svg viewBox="0 0 48 48"><rect x="5" y="8" width="38" height="32" rx="4" fill="#24292f"/><path d="M18 18l-6 6 6 6M30 18l6 6-6 6M26 15l-4 18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
    briefcase: '<svg viewBox="0 0 48 48"><rect x="6" y="14" width="36" height="26" rx="3" fill="#2f6fe0"/><path d="M18 14v-4h12v4" fill="none" stroke="#1a3f8a" stroke-width="3"/><rect x="6" y="22" width="36" height="4" fill="#1a4fb8"/></svg>',
    computer: '<svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="28" rx="3" fill="#e9e2cd" stroke="#8f876c" stroke-width="2"/><rect x="10" y="10" width="28" height="20" fill="#2a6ee0"/><path d="M10 26q14-8 28 0v4H10z" fill="#3fa63a"/><rect x="16" y="36" width="16" height="4" fill="#bdb497"/><rect x="12" y="40" width="24" height="3" fill="#9d9478"/></svg>',
    help: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#2f6fe0"/><path d="M18 19a6 6 0 1 1 8 5.6c-1.6.6-2 1.6-2 3.4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="35" r="2.6" fill="#fff"/></svg>',
    power: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#d9472b"/><path d="M24 12v12M16 17a11 11 0 1 0 16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#3ba53b"/><path d="M27 14l-10 10 10 10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fwd: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#3ba53b"/><path d="M21 14l10 10-10 10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    room: '<svg viewBox="0 0 48 48"><path d="M8 22L24 9l16 13v18H8z" fill="#f2c94c" stroke="#9a6b1a" stroke-width="2"/><rect x="20" y="28" width="8" height="12" fill="#9a6b1a"/></svg>',
    warn: '<svg viewBox="0 0 48 48"><path d="M24 5l21 37H3z" fill="#ffd22e" stroke="#9a7a00" stroke-width="2"/><path d="M24 17v12" stroke="#000" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="35" r="2.5"/></svg>',
    info: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#2f6fe0"/><circle cx="24" cy="14" r="3" fill="#fff"/><path d="M24 21v15" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',
    start: '<svg viewBox="0 0 48 48"><path d="M24 4l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z" fill="#ffd36b" stroke="#fff" stroke-width="2"/></svg>',
    error: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#e2341d" stroke="#8a1a0c" stroke-width="2"/><path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',
    run: '<svg viewBox="0 0 48 48"><rect x="6" y="10" width="36" height="28" rx="2" fill="#fff" stroke="#6b7da3" stroke-width="2"/><rect x="6" y="10" width="36" height="6" fill="#3b78e7"/><path d="M14 30l6-6-6-6" fill="none" stroke="#2f6fe0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 31h10" stroke="#2f6fe0" stroke-width="3" stroke-linecap="round"/></svg>',
    control: '<svg viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="30" rx="3" fill="#dfe8f7" stroke="#6b7da3" stroke-width="2"/><rect x="12" y="14" width="10" height="8" fill="#3fa63a"/><rect x="26" y="14" width="10" height="8" fill="#f5b900"/><rect x="12" y="26" width="10" height="8" fill="#2f6fe0"/><rect x="26" y="26" width="10" height="8" fill="#d9472b"/><rect x="16" y="38" width="16" height="4" fill="#9aa6bf"/></svg>',
    display: '<svg viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="26" rx="2" fill="#e9e2cd" stroke="#8f876c" stroke-width="2"/><rect x="10" y="12" width="28" height="18" fill="#2a6ee0"/><path d="M10 26q14-8 28 0v4H10z" fill="#3fa63a"/><rect x="18" y="34" width="12" height="4" fill="#bdb497"/><circle cx="36" cy="36" r="8" fill="#ffd36b" stroke="#a8691f" stroke-width="2"/><path d="M32 36h8M36 32v8" stroke="#a8691f" stroke-width="2"/></svg>',
    clock: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#fff" stroke="#2f6fe0" stroke-width="4"/><path d="M24 13v11l7 5" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/></svg>',
    access: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#2f6fe0"/><circle cx="24" cy="13" r="3.5" fill="#fff"/><path d="M13 19l11 2 11-2M24 21v8l-6 10M24 29l6 10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    addremove: '<svg viewBox="0 0 48 48"><rect x="6" y="14" width="22" height="26" fill="#f7d36b" stroke="#a8691f" stroke-width="2"/><rect x="20" y="6" width="22" height="26" fill="#9fd0ff" stroke="#2f6fe0" stroke-width="2"/><circle cx="34" cy="36" r="9" fill="#3fa63a" stroke="#1d6b1d" stroke-width="2"/><path d="M34 31v10M29 36h10" stroke="#fff" stroke-width="3"/></svg>',
    drive: '<svg viewBox="0 0 48 48"><rect x="4" y="16" width="40" height="18" rx="3" fill="#d9d4c4" stroke="#7a7460" stroke-width="2"/><rect x="8" y="26" width="18" height="3" fill="#7a7460"/><circle cx="37" cy="27" r="2.5" fill="#3ddc6a"/><rect x="4" y="16" width="40" height="5" fill="#fff" opacity=".4"/></svg>',
    cd: '<svg viewBox="0 0 48 48"><rect x="4" y="18" width="40" height="16" rx="3" fill="#d9d4c4" stroke="#7a7460" stroke-width="2"/><circle cx="24" cy="14" r="11" fill="#e9eef7" stroke="#9aa6bf" stroke-width="2"/><circle cx="24" cy="14" r="3" fill="#9fd6ff"/><path d="M24 3a11 11 0 0 1 10 6" stroke="#ff8fb1" stroke-width="3" fill="none"/></svg>',
    cmd: '<svg viewBox="0 0 48 48"><rect x="4" y="8" width="40" height="32" rx="2" fill="#000" stroke="#6b7da3" stroke-width="2"/><rect x="4" y="8" width="40" height="6" fill="#3b78e7"/><path d="M10 22l6 4-6 4" fill="none" stroke="#c0c0c0" stroke-width="2.5"/><path d="M19 31h9" stroke="#c0c0c0" stroke-width="2.5"/></svg>',
  };

  // original avatar: a pixel goldfish with hearts and bubbles (drawn from a pixel map)
  const AVATAR = (function () {
    const P = { O: '#b8460f', o: '#e8701a', y: '#ff9a2e', l: '#ffc46b', k: '#1a1a1a', w: '#fff', p: '#ff5fa2' };
    const map = [
      '................................',
      '................................',
      '....p.p..................p.p....',
      '....ppp..................ppp....',
      '.....p....................p.....',
      '................................',
      '................................',
      '..................OO............',
      '.................OyyO...........',
      '................OyyyyO..........',
      '...........OOOOOyyyyyOO.........',
      '.........OOylllyyyyyyyyOO....OO.',
      '........OlllyyyyyyoyyyyyyO..OyyO',
      '.......OlwkyyyyyyoyyyyyyyyO.OyyO',
      '.......OlkkyyyyyoyyyyyyyyyyOyyyO',
      '.......OyyyyyyyyoyyyyyyyyyyyyyO.',
      '.......OOyyyyyyyoyyyyyyyyyyyyyO.',
      '........OoooooooooooooooooOOyyyO',
      '.........OoooooOoooooooooO.OyyyO',
      '..........OOoooOOoooooOOO...OyyO',
      '............OOO..OOOOO.......OO.',
      '................................',
      '.....................p.p........',
      '.....................ppp........',
      '......................p.........',
    ];
    let rects = '';
    map.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x];
        let n = 1;
        while (row[x + n] === c) n++;
        if (P[c]) rects += `<rect x="${x}" y="${y + 3}" width="${n}" height="1" fill="${P[c]}"/>`;
        x += n;
      }
    });
    return '<svg viewBox="0 0 32 32" shape-rendering="crispEdges"><defs><linearGradient id="avbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c6f7"/><stop offset="1" stop-color="#a7b4ee"/></linearGradient></defs>'
      + '<rect width="32" height="32" fill="url(#avbg)"/>'
      + rects
      + '<g fill="none" stroke="#fff" stroke-width=".6" shape-rendering="geometricPrecision"><circle cx="5" cy="17" r="1.1"/><circle cx="3.6" cy="13.4" r=".8"/><circle cx="5.2" cy="10.4" r=".6"/></g>'
      + '<rect y="29" width="32" height="3" fill="#e9c98a"/><rect y="29" width="32" height="1" fill="#f6dfa8"/></svg>';
  })();

  // original helper character: a chicken nugget with googly eyes
  const NUGGET = '<svg viewBox="0 0 100 100"><path d="M20 58c-6-20 8-40 30-42 20-2 38 12 34 34-3 18-14 32-34 32-16 0-26-10-30-24z" fill="#e0a145" stroke="#a8691f" stroke-width="3"/><g fill="#c57f2a"><circle cx="36" cy="66" r="2"/><circle cx="62" cy="70" r="2.2"/><circle cx="70" cy="44" r="1.8"/><circle cx="30" cy="44" r="1.6"/><circle cx="50" cy="78" r="1.6"/></g><g class="eyes"><circle cx="40" cy="44" r="10" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="62" cy="42" r="10" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="43" cy="46" r="4" fill="#111"/><circle cx="64" cy="45" r="4" fill="#111"/></g><path d="M44 60q8 7 16 0" stroke="#5a3210" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18 62l-10 6M82 58l10 4" stroke="#a8691f" stroke-width="4" stroke-linecap="round"/></svg>';

  const icon = (name) => { const span = h('span', { 'aria-hidden': 'true', class: 'ic-wrap' }); span.innerHTML = ICON[name]; return span.firstChild; };

  // =========================================================================
  // ROOM: viewBox fitting, parallax, look-around, zoom into the monitor
  // =========================================================================
  const room = $('#room');
  const scene = $('#scene');
  const layers = $$('.layer', scene);
  const crtScreen = $('#crt-screen');
  const monitorLink = $('#monitor-link');
  const osRoot = $('#os');

  // zoom > 1 pulls the camera back a little so more of the room fits
  const VIEW = { w: 1600, h: 1000, monitorX: 800, monitorY: 470, panX: 0, zoom: 0.97 };
  let pointer = { x: 0, y: 0 };
  let target = { x: 0, y: 0 };
  let zoomed = false;

  function fitViewBox() {
    const vw = room.clientWidth || window.innerWidth;
    const vh = room.clientHeight || window.innerHeight;
    const aspect = vw / vh;
    let w, hgt, x, y;
    if (aspect >= VIEW.w / VIEW.h) {
      // wide screens: show the full width, crop top and bottom a little
      w = VIEW.w * VIEW.zoom; hgt = w / aspect; x = (VIEW.w - w) / 2; y = Math.max(-200, Math.min(VIEW.h - hgt * 0.94, 470 - hgt * 0.5));
    } else if (VIEW.h * aspect >= 620) {
      // normal screens: full height, crop the sides
      hgt = VIEW.h * VIEW.zoom; w = hgt * aspect; y = (VIEW.h - hgt) / 2;
      x = VIEW.monitorX - w / 2 + VIEW.panX;
    } else {
      // tall phones: keep the whole monitor visible, show more wall and desk
      w = 620 * VIEW.zoom; hgt = w / aspect;
      x = VIEW.monitorX - w / 2 + VIEW.panX;
      y = VIEW.monitorY - hgt * 0.47;
    }
    const maxPan = Math.max(0, (VIEW.w - w) / 2 + 120);
    VIEW.panX = Math.max(-maxPan, Math.min(maxPan, VIEW.panX));
    if (w < VIEW.w) x = VIEW.monitorX - w / 2 + VIEW.panX;
    scene.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${hgt.toFixed(1)}`);
  }

  function applyParallax() {
    // ease toward the target so it feels smooth
    pointer.x += (target.x - pointer.x) * 0.12;
    pointer.y += (target.y - pointer.y) * 0.12;
    layers.forEach((layer) => {
      const depth = parseFloat(layer.dataset.depth || '0.5');
      const dx = -pointer.x * depth * 34;
      const dy = -pointer.y * depth * 18;
      layer.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
    });
    if (Math.abs(target.x - pointer.x) > 0.001 || Math.abs(target.y - pointer.y) > 0.001) {
      requestAnimationFrame(applyParallax);
    } else {
      animating = false;
    }
  }
  let animating = false;
  function setTarget(x, y) {
    if (isReduced() || zoomed) return;
    target = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    if (!animating) { animating = true; requestAnimationFrame(applyParallax); }
  }

  // mouse: look around with the cursor
  room.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const r = room.getBoundingClientRect();
    setTarget(((event.clientX - r.left) / r.width) * 2 - 1, ((event.clientY - r.top) / r.height) * 2 - 1);
  });
  room.addEventListener('pointerleave', () => setTarget(0, 0));

  // touch: drag to look around (pans on narrow screens), tap the monitor to zoom
  let drag = null;
  let suppressClick = false;
  room.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    if (event.target.closest('.nameplate, .skip-room, .tilt-btn, .rw, .np-reopen')) return;
    drag = { x: event.clientX, y: event.clientY, panX: VIEW.panX, moved: false };
  });
  room.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerType === 'mouse') return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 10) { drag.moved = true; scene.classList.add('dragging'); }
    if (!drag.moved) return;
    const r = room.getBoundingClientRect();
    if (!isReduced()) {
      const unitsPerPx = parseFloat(scene.getAttribute('viewBox').split(' ')[2]) / r.width;
      VIEW.panX = drag.panX - dx * unitsPerPx;
      fitViewBox();
      setTarget(-dx / r.width * 2, -dy / r.height * 2);
    }
  });
  const endDrag = () => {
    if (drag && drag.moved) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 60); }
    drag = null;
    scene.classList.remove('dragging');
    setTarget(0, 0);
  };
  room.addEventListener('pointerup', endDrag);
  room.addEventListener('pointercancel', endDrag);

  // device tilt (phones). iOS asks for permission, so it needs a button press.
  function listenToTilt() {
    let base = null;
    window.addEventListener('deviceorientation', (event) => {
      if (event.gamma === null || drag || zoomed) return;
      if (base === null) base = event.beta || 0;
      setTarget((event.gamma || 0) / 30, ((event.beta || 0) - base) / 30);
    });
  }
  const tiltBtn = $('#tilt-btn');
  if (!isReduced() && 'DeviceOrientationEvent' in window && window.matchMedia('(pointer: coarse)').matches) {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      tiltBtn.hidden = false;
      tiltBtn.addEventListener('click', () => {
        DeviceOrientationEvent.requestPermission().then((answer) => {
          if (answer === 'granted') listenToTilt();
        }).catch(() => {}).finally(() => { tiltBtn.hidden = true; });
      });
    } else {
      listenToTilt();
    }
  }

  // what the little screen in the room shows, and the color it throws on the wall
  const GLOW = { standby: '#5fa8ff', desktop: '#8fd0ff', off: '#223', bsod: '#2f4bff' };
  function setRoomScreen(mode) {
    room.dataset.screen = mode === 'bsod' ? 'standby' : mode;
    room.style.setProperty('--glow', GLOW[mode] || GLOW.standby);
  }
  setRoomScreen('standby');

  function zoomIn() {
    if (zoomed) return;
    zoomed = true;
    window.scrollTo(0, 0);
    target = { x: 0, y: 0 }; pointer = { x: 0, y: 0 };
    layers.forEach((layer) => { layer.style.transform = ''; });
    const r = crtScreen.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = Math.max(vw / r.width, vh / r.height) * 1.04;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    room.classList.add('is-zoomed');
    scene.style.transformOrigin = `${cx}px ${cy}px`;
    const go = () => {
      scene.classList.toggle('zooming', !isReduced());
      scene.style.transform = `translate(${(vw / 2 - cx).toFixed(1)}px, ${(vh / 2 - cy).toFixed(1)}px) scale(${scale.toFixed(3)})`;
    };
    // wait one frame so the layer reset doesn't animate together with the zoom
    requestAnimationFrame(() => requestAnimationFrame(go));
    setTimeout(() => OS.open(), isReduced() ? 0 : 820);
  }

  function zoomOut(instant) {
    if (!zoomed) return;
    zoomed = false;
    scene.classList.toggle('zooming', !instant && !isReduced());
    scene.style.transform = '';
    room.classList.remove('is-zoomed');
    setTimeout(() => scene.classList.remove('zooming'), 950);
  }

  monitorLink.addEventListener('click', (event) => {
    event.preventDefault();
    if (suppressClick) return;
    zoomIn();
  });

  window.addEventListener('resize', () => {
    fitViewBox();
    if (zoomed && !osRoot.hidden) {
      // keep the zoom correct if the window changes size while inside
      scene.classList.remove('zooming');
      scene.style.transform = '';
      const r = crtScreen.getBoundingClientRect();
      const scale = Math.max(window.innerWidth / r.width, window.innerHeight / r.height) * 1.04;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      scene.style.transformOrigin = `${cx}px ${cy}px`;
      scene.style.transform = `translate(${window.innerWidth / 2 - cx}px, ${window.innerHeight / 2 - cy}px) scale(${scale})`;
    }
  });
  fitViewBox();

  // =========================================================================
  // Settings: Control Panel > Customize. Saved in this browser (localStorage).
  // =========================================================================
  // Mouse pointer trails, the classic Windows 98 mouse setting
  const Trails = (function () {
    const ARROW = '<svg viewBox="0 0 12 19"><path d="M.5.5v15.5l3.8-3.7 2.6 6 2.1-.9-2.6-6h5.3z" fill="#fff" stroke="#000"/></svg>';
    let dots = [];
    let pts = [];
    let raf = null;
    let idle = 0;
    function move(e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      pts.unshift([e.clientX, e.clientY]);
      pts.length = Math.min(pts.length, 24);
      idle = 0;
      if (!raf) raf = requestAnimationFrame(draw);
    }
    function draw() {
      idle += 1;
      dots.forEach((d, i) => {
        const p = pts[(i + 1) * 3];
        if (p) { d.style.transform = `translate(${p[0]}px, ${p[1]}px)`; d.style.opacity = String(0.6 - i * 0.1); } else d.style.opacity = '0';
      });
      if (idle > 45) { pts = []; dots.forEach((d) => { d.style.opacity = '0'; }); raf = null; return; }
      if (pts.length) { pts.unshift(pts[0]); pts.length = Math.min(pts.length, 24); }
      raf = requestAnimationFrame(draw);
    }
    function set(on) {
      if (on && !dots.length) {
        dots = [0, 1, 2, 3, 4].map(() => { const d = h('span', { class: 'mouse-trail', 'aria-hidden': 'true', html: ARROW }); document.body.append(d); return d; });
        window.addEventListener('pointermove', move, { passive: true });
      } else if (!on && dots.length) {
        window.removeEventListener('pointermove', move);
        dots.forEach((d) => d.remove());
        dots = []; pts = [];
      }
    }
    return { set };
  })();

  // ===================== ARCADE: three small browser games =====================
  // Original games in classic genres. Each run(canvas, setScore) returns stop().
  function arcadeLoop(canvas, tick) {
    let raf = 0, alive = true, lastT = 0;
    const frame = (t) => {
      if (!alive || !canvas.isConnected) return;
      const dt = Math.min(50, t - (lastT || t)); lastT = t;
      tick(dt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }
  function arcadeInput(canvas, onKey, onPoint) {
    const keys = new Set();
    // keys count while the game's window is the active one (not while typing in a box)
    const mine = (e) => {
      if (!canvas.isConnected) return false;
      const t = e.target;
      if (t !== canvas && t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return false;
      const win = canvas.closest('.win');
      return !win || (!win.hidden && !win.classList.contains('inactive'));
    };
    const GAME_KEYS = /^(Arrow(Up|Down|Left|Right)| |Enter|[wasdWASD])$/;
    const kd = (e) => { if (!mine(e) || !GAME_KEYS.test(e.key)) return; e.preventDefault(); keys.add(e.key); if (onKey) onKey(e.key, true); };
    const ku = (e) => { if (!keys.has(e.key)) return; keys.delete(e.key); if (onKey) onKey(e.key, false); };
    const pt = (type) => (e) => {
      if (type === 'down') canvas.focus({ preventScroll: true });
      const r = canvas.getBoundingClientRect();
      const p = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      if (onPoint && p) onPoint(type, ((p.clientX - r.left) / r.width) * canvas.width, ((p.clientY - r.top) / r.height) * canvas.height);
      if (e.cancelable && type === 'down' && e.type === 'touchstart') e.preventDefault();
    };
    const down = pt('down'), move = pt('move'), up = pt('up');
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    canvas.addEventListener('mousedown', down); canvas.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    canvas.addEventListener('touchstart', down, { passive: false }); canvas.addEventListener('touchmove', move, { passive: true }); canvas.addEventListener('touchend', up);
    return { keys, off: () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); canvas.removeEventListener('mousedown', down); canvas.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); canvas.removeEventListener('touchstart', down); canvas.removeEventListener('touchmove', move); canvas.removeEventListener('touchend', up); } };
  }
  function arcadeText(ctx, lines, W, H) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H / 2 - 30, W, 60);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe46b'; ctx.font = 'bold 16px "Comic Sans MS", cursive';
    ctx.fillText(lines[0], W / 2, H / 2 - 4);
    ctx.fillStyle = '#fff'; ctx.font = '11px Tahoma, sans-serif'; ctx.fillText(lines[1], W / 2, H / 2 + 16);
  }
  const ARCADE = [
    { id: 'flake', name: 'Flake Chase', blurb: 'Snake, but a goldfish', help: 'Arrow keys or WASD to swim (or swipe, or use the arrow buttons). Eat flakes, grow a tail, don\u2019t bump the glass or yourself.', pad: true,
      icon: '<svg viewBox="0 0 32 32"><rect width="32" height="32" fill="#0e2a4a"/><circle cx="20" cy="16" r="5" fill="#ff8a1f"/><circle cx="13" cy="16" r="4" fill="#ff8a1f" opacity=".7"/><circle cx="7" cy="16" r="3" fill="#ff8a1f" opacity=".45"/><circle cx="27" cy="9" r="2" fill="#ffe46b"/></svg>',
      run(canvas, setScore) {
        const ctx = canvas.getContext('2d'); const W = canvas.width, H = canvas.height, S = 16, CW = W / S, CH = H / S;
        let snake, dir, next, food, acc, over, score, started, swipe = null;
        const place = () => { do { food = { x: Math.floor(Math.random() * CW), y: Math.floor(Math.random() * CH) }; } while (snake.some((p) => p.x === food.x && p.y === food.y)); };
        const reset = () => { snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }]; dir = { x: 1, y: 0 }; next = dir; acc = 0; over = false; score = 0; started = false; setScore(0); place(); };
        const turn = (x, y) => { if (x === -dir.x && y === -dir.y) { started = true; return; } next = { x, y }; started = true; };
        const input = arcadeInput(canvas, (k, down) => {
          if (!down) return;
          if (over && (k === ' ' || k === 'Enter')) { reset(); return; }
          const m = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[k];
          if (m) turn(m[0], m[1]); else if (k === ' ') started = true;
        }, (type, x, y) => {
          // swipe to steer; a plain tap just starts (or restarts) the game
          if (type === 'down') { swipe = { x, y }; return; }
          if (type !== 'up' || !swipe) return;
          const dx = x - swipe.x, dy = y - swipe.y; swipe = null;
          if (Math.hypot(dx, dy) < 12) { if (over) reset(); else started = true; return; }
          if (over) return;
          if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy));
        });
        reset();
        const stop = arcadeLoop(canvas, (dt) => {
          if (started && !over) {
            acc += dt;
            const speed = Math.max(60, 120 - score * 2);
            while (acc > speed) {
              acc -= speed; dir = next;
              const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
              if (head.x < 0 || head.y < 0 || head.x >= CW || head.y >= CH || snake.some((p) => p.x === head.x && p.y === head.y)) { over = true; Sound.play('error'); break; }
              snake.unshift(head);
              if (head.x === food.x && head.y === food.y) { score += 1; setScore(score); place(); } else snake.pop();
            }
          }
          const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1e5aa8'); g.addColorStop(1, '#0c2850');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#d9a35a'; ctx.fillRect(0, H - 4, W, 4);
          ctx.fillStyle = '#ffe46b'; ctx.beginPath(); ctx.arc(food.x * S + 8, food.y * S + 8, 3.5, 0, 7); ctx.fill();
          snake.forEach((p, i) => {
            ctx.globalAlpha = i ? Math.max(0.35, 1 - i * 0.04) : 1; ctx.fillStyle = '#ff8a1f';
            ctx.beginPath(); ctx.arc(p.x * S + 8, p.y * S + 8, i ? 6 : 7.5, 0, 7); ctx.fill();
          });
          ctx.globalAlpha = 1; const hd = snake[0];
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hd.x * S + 8 + dir.x * 3 + dir.y * 2, hd.y * S + 8 + dir.y * 3 - dir.x * 2, 2.4, 0, 7); ctx.fill();
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hd.x * S + 8 + dir.x * 3.6 + dir.y * 2, hd.y * S + 8 + dir.y * 3.6 - dir.x * 2, 1.2, 0, 7); ctx.fill();
          if (!started && !over) arcadeText(ctx, ['FLAKE CHASE', 'Press an arrow key, or tap, to start'], W, H);
          if (over) arcadeText(ctx, ['GAME OVER', 'Score ' + score + ' \u2022 Space or tap to play again'], W, H);
        });
        return () => { stop(); input.off(); };
      } },
    { id: 'bricks', name: 'Brick Bash', blurb: 'Bounce the ball, smash bricks', help: 'Move the mouse (or drag, or use arrow keys) to slide the paddle. Click or Space to launch. 3 lives.',
      icon: '<svg viewBox="0 0 32 32"><rect width="32" height="32" fill="#111"/><g><rect x="2" y="4" width="8" height="4" fill="#ff5c9a"/><rect x="12" y="4" width="8" height="4" fill="#ffe46b"/><rect x="22" y="4" width="8" height="4" fill="#7fe6ff"/><rect x="7" y="10" width="8" height="4" fill="#b4ff6b"/><rect x="17" y="10" width="8" height="4" fill="#c07aff"/></g><circle cx="17" cy="21" r="2" fill="#fff"/><rect x="10" y="27" width="12" height="3" fill="#d4d0c8"/></svg>',
      run(canvas, setScore) {
        const ctx = canvas.getContext('2d'); const W = canvas.width, H = canvas.height;
        const COLORS = ['#ff5c9a', '#ffb05c', '#ffe46b', '#b4ff6b', '#7fe6ff'];
        let pad, ball, bricks, lives, score, held, over, won;
        const newBricks = () => { bricks = []; for (let r = 0; r < 5; r += 1) for (let c = 0; c < 8; c += 1) bricks.push({ x: 8 + c * 38.5, y: 26 + r * 14, w: 34, h: 10, c: COLORS[r], hit: false }); };
        const serve = () => { held = true; ball = { x: pad.x, y: H - 26, vx: 0, vy: 0, r: 4 }; };
        const reset = () => { pad = { x: W / 2, w: 52 }; lives = 3; score = 0; over = false; won = false; setScore(0); newBricks(); serve(); };
        const launch = () => { if (over || won) { reset(); return; } if (held) { held = false; ball.vx = (Math.random() - 0.5) * 0.25; ball.vy = -0.22; } };
        const input = arcadeInput(canvas, (k, down) => { if (down && (k === ' ' || k === 'Enter')) launch(); }, (type, x) => { pad.x = Math.max(pad.w / 2, Math.min(W - pad.w / 2, x)); if (type === 'down') launch(); });
        reset();
        const stop = arcadeLoop(canvas, (dt) => {
          if (input.keys.has('ArrowLeft') || input.keys.has('a')) pad.x = Math.max(pad.w / 2, pad.x - dt * 0.35);
          if (input.keys.has('ArrowRight') || input.keys.has('d')) pad.x = Math.min(W - pad.w / 2, pad.x + dt * 0.35);
          if (held) { ball.x = pad.x; ball.y = H - 26; }
          else if (!over && !won) {
            ball.x += ball.vx * dt; ball.y += ball.vy * dt;
            if (ball.x < ball.r || ball.x > W - ball.r) { ball.vx *= -1; ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x)); }
            if (ball.y < ball.r) { ball.vy = Math.abs(ball.vy); }
            if (ball.vy > 0 && ball.y > H - 22 - ball.r && ball.y < H - 14 && Math.abs(ball.x - pad.x) < pad.w / 2 + ball.r) {
              const off = (ball.x - pad.x) / (pad.w / 2); const sp = Math.min(0.42, Math.hypot(ball.vx, ball.vy) * 1.02);
              ball.vx = off * sp * 0.85; ball.vy = -Math.sqrt(Math.max(0.01, sp * sp - ball.vx * ball.vx)); Sound.play('click');
            }
            for (const b of bricks) {
              if (b.hit) continue;
              if (ball.x > b.x - ball.r && ball.x < b.x + b.w + ball.r && ball.y > b.y - ball.r && ball.y < b.y + b.h + ball.r) {
                b.hit = true; score += 10; setScore(score);
                const fromSide = ball.x < b.x || ball.x > b.x + b.w; if (fromSide) ball.vx *= -1; else ball.vy *= -1; break;
              }
            }
            if (bricks.every((b) => b.hit)) won = true;
            if (ball.y > H + 10) { lives -= 1; if (lives <= 0) { over = true; Sound.play('error'); } else serve(); }
          }
          ctx.fillStyle = '#0a0a14'; ctx.fillRect(0, 0, W, H);
          bricks.forEach((b) => { if (b.hit) return; ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(b.x, b.y, b.w, 2); });
          ctx.fillStyle = '#d4d0c8'; ctx.fillRect(pad.x - pad.w / 2, H - 22, pad.w, 7); ctx.fillStyle = '#fff'; ctx.fillRect(pad.x - pad.w / 2, H - 22, pad.w, 2);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill();
          ctx.fillStyle = '#ff5c9a'; ctx.font = '11px Tahoma, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('\u2665'.repeat(Math.max(0, lives)), 6, 14);
          if (held && !over) arcadeText(ctx, ['BRICK BASH', 'Click or press Space to launch'], W, H);
          if (over) arcadeText(ctx, ['GAME OVER', 'Score ' + score + ' \u2022 click to play again'], W, H);
          if (won) arcadeText(ctx, ['YOU WIN!!', 'Score ' + score + ' \u2022 click to play again'], W, H);
        });
        return () => { stop(); input.off(); };
      } },
    { id: 'plane', name: 'Paper Plane', blurb: 'Fly through the cave', help: 'Hold the mouse button, Space or the up arrow to climb. Let go to glide down. Don\u2019t touch the walls.',
      icon: '<svg viewBox="0 0 32 32"><rect width="32" height="32" fill="#2a1f5c"/><path d="M0 0h32v7c-6 3-10 1-16 3S5 8 0 10z" fill="#5c4a9e"/><path d="M0 32v-6c6-2 10 1 16-1s10-3 16 0v7z" fill="#5c4a9e"/><path d="M6 17l18-5-10 9-2-3z" fill="#fff"/></svg>',
      run(canvas, setScore) {
        const ctx = canvas.getContext('2d'); const W = canvas.width, H = canvas.height, SEG = 8;
        let cave, plane, dist, over, started, holding, gap;
        const reset = () => { cave = []; gap = 150; let mid = H / 2; for (let x = 0; x <= W + SEG; x += SEG) cave.push({ top: mid - gap / 2, bot: mid + gap / 2 }); plane = { y: H / 2, vy: 0 }; dist = 0; over = false; started = false; holding = false; setScore(0); };
        const press = (on) => { if (on && over) { reset(); return; } if (on) started = true; holding = on; };
        const input = arcadeInput(canvas, (k, down) => { if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'Enter') press(down); }, (type) => { if (type === 'down') press(true); if (type === 'up') press(false); });
        reset();
        let scroll = 0;
        const stop = arcadeLoop(canvas, (dt) => {
          if (started && !over) {
            plane.vy += (holding ? -0.0009 : 0.0008) * dt; plane.vy = Math.max(-0.22, Math.min(0.26, plane.vy)); plane.y += plane.vy * dt;
            const speed = 0.11 + Math.min(0.08, dist / 40000);
            scroll += speed * dt; dist += speed * dt;
            while (scroll >= SEG) {
              scroll -= SEG; cave.shift();
              const last = cave[cave.length - 1]; gap = Math.max(84, 150 - dist / 60);
              let mid = (last.top + last.bot) / 2 + (Math.random() - 0.5) * 14; mid = Math.max(gap / 2 + 8, Math.min(H - gap / 2 - 8, mid));
              cave.push({ top: mid - gap / 2, bot: mid + gap / 2 });
            }
            const s = Math.floor(dist / 10); setScore(s);
            const col = cave[Math.floor((70 + scroll) / SEG)];
            if (col && (plane.y - 5 < col.top || plane.y + 5 > col.bot)) { over = true; Sound.play('error'); }
          }
          ctx.fillStyle = '#2a1f5c'; ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#5c4a9e';
          ctx.beginPath(); ctx.moveTo(0, 0); cave.forEach((c, i) => ctx.lineTo(i * SEG - scroll, c.top)); ctx.lineTo(W + SEG, 0); ctx.fill();
          ctx.beginPath(); ctx.moveTo(0, H); cave.forEach((c, i) => ctx.lineTo(i * SEG - scroll, c.bot)); ctx.lineTo(W + SEG, H); ctx.fill();
          ctx.save(); ctx.translate(70, plane.y); ctx.rotate(Math.max(-0.5, Math.min(0.5, plane.vy * 3)));
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-10, -7); ctx.lineTo(-4, 0); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#b9b2d6'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-4, 0); ctx.stroke(); ctx.restore();
          if (!started) arcadeText(ctx, ['PAPER PLANE', 'Hold Space or the mouse to climb'], W, H);
          if (over) arcadeText(ctx, ['CRASH!', Math.floor(dist / 10) + ' m \u2022 click to fly again'], W, H);
        });
        return () => { stop(); input.off(); };
      } },
  ];

  const Settings = (function () {
    const KEY = 'nogget-settings';
    const DEFAULTS = { wallpaper: 'hills', crt: true, ambience: true, clock24: false, trails: false, tod: 'night' };
    // Only settings the visitor actually changed are saved, so new defaults reach
    // everyone. Version 1 saved every value; its 'tod' was never a real choice.
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* ignore */ }
    if (saved.v !== 2) { delete saved.tod; saved.v = 2; }
    const data = { ...DEFAULTS, ...saved };
    delete data.v;
    const subs = [];
    function apply() {
      const r = document.documentElement;
      r.classList.toggle('fx-no-crt', !data.crt);
      r.classList.toggle('fx-no-ambience', !data.ambience);
      Trails.set(!!data.trails);
    }
    function set(patch) {
      Object.assign(data, patch);
      Object.assign(saved, patch);
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* ignore */ }
      apply();
      subs.forEach((fn) => fn(data));
    }
    apply();
    return {
      get: (k) => data[k],
      all: () => ({ ...data }),
      set,
      reset: () => set({ ...DEFAULTS }),
      on: (fn) => subs.push(fn),
      DEFAULTS,
    };
  })();

  // =========================================================================
  // Windows that open over the room (Date/Time, sticky notes): Windows 98 style,
  // draggable by the title bar (or with arrow keys on it), Esc or X to close
  // =========================================================================
  // drag `el` by `handle`, kept inside `box`; arrow keys move it when the handle has focus
  function dragWithin(el, handle, box, onEnd) {
    let st = null;
    const place = (x, y) => {
      const maxX = Math.max(0, box.clientWidth - el.offsetWidth);
      const maxY = Math.max(0, box.clientHeight - el.offsetHeight);
      el.style.left = Math.round(Math.max(0, Math.min(maxX, x))) + 'px';
      el.style.top = Math.round(Math.max(0, Math.min(maxY, y))) + 'px';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    };
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, a, input, select')) return;
      const r = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      st = { dx: e.clientX - r.left, dy: e.clientY - r.top, b };
      place(r.left - b.left, r.top - b.top);
      handle.setPointerCapture(e.pointerId);
      el.classList.add('is-dragging');
      e.preventDefault();
    });
    handle.addEventListener('pointermove', (e) => {
      if (!st) return;
      place(e.clientX - st.b.left - st.dx, e.clientY - st.b.top - st.dy);
    });
    const end = () => {
      if (!st) return;
      st = null;
      el.classList.remove('is-dragging');
      if (onEnd) onEnd();
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 40 : 10;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      place(el.offsetLeft + d[0], el.offsetTop + d[1]);
      if (onEnd) onEnd();
    });
    return { place };
  }

  const RoomWin = (function () {
    const open = new Map();
    let z = 10;
    const front = (el) => { z += 1; el.style.zIndex = String(z); };
    function close(id) {
      const w = open.get(id);
      if (!w) return;
      open.delete(id);
      w.el.remove();
      if (w.onClose) w.onClose();
      if (w.returnTo && w.returnTo.isConnected && typeof w.returnTo.focus === 'function') w.returnTo.focus({ preventScroll: true });
    }
    function show(id, opts) {
      const host = $('#room');
      if (open.has(id)) { const w = open.get(id); front(w.el); w.el.focus({ preventScroll: true }); return w; }
      const x = h('button', { type: 'button', class: 'rw-x', 'aria-label': 'Close' }, '✕');
      const bar = h('div', { class: 'rw-title', tabindex: '0', 'aria-label': `${opts.title}. Use the arrow keys to move this window.` },
        opts.icon ? h('span', { class: 'rw-ic', 'aria-hidden': 'true', html: opts.icon }) : null,
        h('span', { class: 'rw-t' }, opts.title), x);
      const body = h('div', { class: 'rw-body' });
      const el = h('section', { class: 'rw ' + (opts.className || ''), role: 'dialog', 'aria-label': opts.title, tabindex: '-1' }, bar, body);
      el.style.width = `min(${opts.width || 420}px, calc(100% - 16px))`;
      const rec = { el, onClose: opts.onClose, returnTo: document.activeElement };
      open.set(id, rec);
      body.append(opts.build(() => close(id)));
      host.append(el);
      const drag = dragWithin(el, bar, host);
      const n = open.size - 1;
      drag.place((host.clientWidth - el.offsetWidth) / 2 + n * 24, Math.max(12, (host.clientHeight - el.offsetHeight) / 2 - 20) + n * 24);
      x.addEventListener('click', () => close(id));
      el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(id); } });
      el.addEventListener('pointerdown', () => front(el));
      front(el);
      el.focus({ preventScroll: true });
      return rec;
    }
    // keep windows on screen when the room changes size
    window.addEventListener('resize', () => open.forEach((w) => {
      const host = w.el.parentNode;
      if (!host) return;
      w.el.style.left = Math.max(0, Math.min(host.clientWidth - w.el.offsetWidth, w.el.offsetLeft)) + 'px';
      w.el.style.top = Math.max(0, Math.min(host.clientHeight - w.el.offsetHeight, w.el.offsetTop)) + 'px';
    }));
    return { show, close, isOpen: (id) => open.has(id) };
  })();

  // a polite live region for things that happen in the room (fish fed, water logged...)
  const roomSay = (function () {
    let region = null;
    return (text) => {
      if (!region) { region = h('p', { class: 'sr-only', role: 'status', 'aria-live': 'polite' }); document.body.append(region); }
      region.textContent = '';
      setTimeout(() => { region.textContent = text; }, 30);
    };
  })();

  // =========================================================================
  // Public calendar events for the Date/Time app. Only the PUBLIC calendars in
  // CONFIG.publicCalendars are read, never a personal calendar. Without an API key
  // (or if Google can't be reached) it falls back to built-in US holidays.
  // =========================================================================
  const PublicCal = (function () {
    const cache = new Map();
    const pad = (n) => String(n).padStart(2, '0');
    const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
    // day of month of the nth weekday (n = -1 for the last one)
    function nth(y, m, dow, n) {
      if (n > 0) return 1 + ((dow - new Date(y, m, 1).getDay() + 7) % 7) + (n - 1) * 7;
      const last = new Date(y, m + 1, 0);
      return last.getDate() - ((last.getDay() - dow + 7) % 7);
    }
    function builtIn(y, m) {
      const list = [
        [0, 1, 'New Year’s Day'], [0, nth(y, 0, 1, 3), 'Martin Luther King Jr. Day'],
        [1, 14, 'Valentine’s Day'], [1, nth(y, 1, 1, 3), 'Presidents’ Day'],
        [4, nth(y, 4, 1, -1), 'Memorial Day'], [5, 19, 'Juneteenth'], [6, 4, 'Independence Day'],
        [8, nth(y, 8, 1, 1), 'Labor Day'], [9, nth(y, 9, 1, 2), 'Indigenous Peoples’ Day'],
        [9, 31, 'Halloween'], [10, 11, 'Veterans Day'], [10, nth(y, 10, 4, 4), 'Thanksgiving'],
        [11, 24, 'Christmas Eve'], [11, 25, 'Christmas Day'], [11, 31, 'New Year’s Eve'],
      ];
      return list.filter(([mm]) => mm === m).sort((a, b) => a[1] - b[1])
        .map(([mm, d, title]) => ({ date: key(y, mm, d), title, time: '', cal: 'US Holidays', color: '#0B8043' }));
    }
    function month(y, m) {
      const k = `${y}-${m}`;
      if (cache.has(k)) return cache.get(k);
      const cals = (CONFIG.publicCalendars || []).filter((c) => c && c.id);
      const tz = CONFIG.calendarTimeZone || 'America/Los_Angeles';
      let p;
      if (!CONFIG.googleApiKey || !cals.length || !window.fetch) {
        p = Promise.resolve(builtIn(y, m));
      } else {
        const dayIn = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
        const min = new Date(Date.UTC(y, m, 1) - 864e5).toISOString();
        const max = new Date(Date.UTC(y, m + 1, 1) + 864e5).toISOString();
        p = Promise.all(cals.map((c) => fetch('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(c.id) + '/events?' + new URLSearchParams({
          key: CONFIG.googleApiKey, timeMin: min, timeMax: max, singleEvents: 'true', orderBy: 'startTime', maxResults: '100', timeZone: tz,
        }))
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
          .then((d) => (d.items || []).map((ev) => {
            const s = ev.start || {};
            return {
              date: s.date || dayIn(s.dateTime),
              time: s.dateTime ? new Date(s.dateTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }) : '',
              title: ev.summary || 'Busy', cal: c.name, color: c.color,
            };
          }))))
          .then((lists) => lists.flat().filter((e) => e.date.startsWith(`${y}-${pad(m + 1)}`)).sort((a, b) => a.date.localeCompare(b.date)))
          .catch(() => builtIn(y, m));
      }
      cache.set(k, p);
      return p;
    }
    return { month, key };
  })();

  // "Book a Meeting": the booking page if one is set, otherwise a ready-to-send email
  function bookMeeting() {
    if (CONFIG.bookingUrl) { window.open(CONFIG.bookingUrl, '_blank', 'noopener'); return; }
    const subject = 'Meeting request: let’s talk';
    const body = `Hi ${CONFIG.name},\n\nI came across your portfolio and would like to set up a time to talk.\n\nA few times that work for me (with time zone):\n- \n- \n\nThanks!`;
    window.location.href = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  const CLOCK_ICON = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#fff" stroke="#000"/><path d="M8 3.5V8l3 2" fill="none" stroke="#000" stroke-width="1.4"/></svg>';

  // =========================================================================
  // Date/Time Properties, Windows 98 style: month and year pickers, the month grid,
  // an analog clock, public calendar events and a Book a Meeting button.
  // Used by the wall calendar in the room and by Control Panel on the desktop.
  // =========================================================================
  function buildDateTime(close) {
    const today = new Date();
    let view = { y: today.getFullYear(), m: today.getMonth() };
    let sel = { y: view.y, m: view.m, d: today.getDate() };
    let events = [];
    const tz = CONFIG.calendarTimeZone || 'America/Los_Angeles';
    const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en-US', { month: 'long' }));
    const btn = (label, attrs) => h('button', Object.assign({ type: 'button', class: 'b98' }, attrs || {}), label);

    // ----- Date group -----
    const monthSel = h('select', { class: 'f98', 'aria-label': 'Month' }, ...MONTHS.map((n, i) => h('option', { value: String(i) }, n)));
    const yearIn = h('input', { class: 'f98 dt-year', type: 'number', min: '1980', max: '2099', 'aria-label': 'Year' });
    const prev = btn('◀', { class: 'b98 b98-sm', 'aria-label': 'Previous month' });
    const next = btn('▶', { class: 'b98 b98-sm', 'aria-label': 'Next month' });
    const grid = h('div', { class: 'dt-grid', role: 'group', 'aria-label': 'Days of the month' });
    // ----- Events -----
    const evHead = h('p', { class: 'dt-ev-h' });
    const evList = h('ul', { class: 'dt-ev f98' });
    const evLive = h('p', { class: 'sr-only', 'aria-live': 'polite' });

    function render(focusSel) {
      monthSel.value = String(view.m);
      yearIn.value = String(view.y);
      grid.textContent = '';
      ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d) => grid.append(h('span', { class: 'dt-dow', 'aria-hidden': 'true' }, d)));
      const first = new Date(view.y, view.m, 1).getDay();
      const days = new Date(view.y, view.m + 1, 0).getDate();
      if (sel.y !== view.y || sel.m !== view.m) sel = { y: view.y, m: view.m, d: Math.min(sel.d, days) };
      for (let i = 0; i < first; i += 1) grid.append(h('span'));
      const has = new Set(events.map((e) => Number(e.date.slice(8, 10))));
      for (let d = 1; d <= days; d += 1) {
        const isToday = view.y === today.getFullYear() && view.m === today.getMonth() && d === today.getDate();
        const isSel = d === sel.d;
        const label = new Date(view.y, view.m, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
          + (isToday ? ', today' : '') + (has.has(d) ? ', has events' : '');
        const b = h('button', {
          type: 'button', class: 'dt-day' + (isSel ? ' sel' : '') + (isToday ? ' today' : '') + (has.has(d) ? ' has-ev' : ''),
          'aria-pressed': String(isSel), 'aria-label': label, tabindex: isSel ? '0' : '-1', 'data-d': String(d),
        }, String(d));
        b.addEventListener('click', () => { sel.d = d; render(true); });
        grid.append(b);
      }
      renderEvents();
      if (focusSel) { const s = $('.dt-day.sel', grid); if (s) s.focus(); }
    }
    function renderEvents() {
      evList.textContent = '';
      const dayKey = PublicCal.key(sel.y, sel.m, sel.d);
      const dayEvents = events.filter((e) => e.date === dayKey);
      const list = dayEvents.length ? dayEvents : events;
      const dayName = new Date(sel.y, sel.m, sel.d).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
      evHead.textContent = dayEvents.length ? `On ${dayName}:` : (events.length ? `In ${MONTHS[view.m]}:` : `Nothing on the public calendar in ${MONTHS[view.m]}.`);
      list.slice(0, 6).forEach((e) => {
        const [yy, mm, dd] = e.date.split('-').map(Number);
        evList.append(h('li', null,
          h('i', { style: `background:${e.color || '#0B8043'}`, 'aria-hidden': 'true' }),
          h('b', null, new Date(yy, mm - 1, dd).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
          ' ', e.time ? e.time + ' · ' : '', e.title));
      });
      evLive.textContent = evHead.textContent + ' ' + list.slice(0, 6).map((e) => e.title).join(', ');
    }
    function load() {
      const want = `${view.y}-${view.m}`;
      evHead.textContent = 'Loading events...';
      PublicCal.month(view.y, view.m).then((list) => {
        if (want !== `${view.y}-${view.m}`) return;
        events = list;
        const focused = grid.contains(document.activeElement);
        render(focused);
      });
    }
    function goMonth(delta, day) {
      const d = new Date(view.y, view.m + delta, 1);
      view = { y: d.getFullYear(), m: d.getMonth() };
      sel = { y: view.y, m: view.m, d: day || 1 };
      events = [];
      render();
      load();
    }
    prev.addEventListener('click', () => goMonth(-1));
    next.addEventListener('click', () => goMonth(1));
    monthSel.addEventListener('change', () => { view.m = Number(monthSel.value); sel = { y: view.y, m: view.m, d: 1 }; events = []; render(); load(); });
    yearIn.addEventListener('change', () => {
      const y = parseInt(yearIn.value, 10);
      if (y >= 1980 && y <= 2099) { view.y = y; sel = { y, m: view.m, d: 1 }; events = []; render(); load(); } else yearIn.value = String(view.y);
    });
    // arrow keys move the selected day, crossing into the next or previous month
    grid.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!step && e.key !== 'PageUp' && e.key !== 'PageDown') return;
      e.preventDefault();
      if (e.key === 'PageUp' || e.key === 'PageDown') { goMonth(e.key === 'PageUp' ? -1 : 1); const s = $('.dt-day.sel', grid); if (s) s.focus(); return; }
      const t = new Date(sel.y, sel.m, sel.d + step);
      if (t.getMonth() !== view.m || t.getFullYear() !== view.y) {
        view = { y: t.getFullYear(), m: t.getMonth() };
        sel = { y: view.y, m: view.m, d: t.getDate() };
        events = []; render(true); load();
      } else { sel.d = t.getDate(); render(true); }
    });

    // ----- Time group: analog clock and the digital time -----
    let ticks = '';
    for (let i = 0; i < 60; i += 1) {
      const a = (i * 6 * Math.PI) / 180;
      const big = i % 5 === 0;
      const r1 = big ? 38 : 41;
      ticks += big
        ? `<rect x="${(50 + Math.sin(a) * 40 - 2).toFixed(1)}" y="${(50 - Math.cos(a) * 40 - 2).toFixed(1)}" width="4" height="4" fill="#000080"/>`
        : `<circle cx="${(50 + Math.sin(a) * r1).toFixed(1)}" cy="${(50 - Math.cos(a) * r1).toFixed(1)}" r="0.9" fill="#008080"/>`;
    }
    const face = h('div', { class: 'dt-clock', role: 'img', 'aria-label': 'Analog clock', html:
      `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#d4d0c8"/>${ticks}`
      + '<path class="dt-h" d="M50 50 L50 27" stroke="#000" stroke-width="4.5" stroke-linecap="square"/>'
      + '<path class="dt-m" d="M50 50 L50 15" stroke="#000" stroke-width="3" stroke-linecap="square"/>'
      + '<path class="dt-s" d="M50 56 L50 12" stroke="#000" stroke-width="1"/>'
      + '<circle cx="50" cy="50" r="2.4" fill="#000"/></svg>' });
    const digital = h('input', { class: 'f98 dt-time', type: 'text', readonly: true, 'aria-label': 'Current time' });
    const ayaNow = h('p', { class: 'dt-aya' });
    const visitorZone = (() => {
      try {
        const p = new Intl.DateTimeFormat('en-US', { timeZoneName: 'long' }).formatToParts(new Date());
        return (p.find((x) => x.type === 'timeZoneName') || {}).value || Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch (e) { return 'your time zone'; }
    })();
    let mounted = false;
    const tick = () => {
      if (mounted && !wrap.isConnected) { clearInterval(timer); return; }
      mounted = mounted || wrap.isConnected;
      const n = new Date();
      const s = n.getSeconds();
      const m = n.getMinutes() + s / 60;
      const hr = (n.getHours() % 12) + m / 60;
      $('.dt-h', face).setAttribute('transform', `rotate(${hr * 30} 50 50)`);
      $('.dt-m', face).setAttribute('transform', `rotate(${m * 6} 50 50)`);
      $('.dt-s', face).setAttribute('transform', `rotate(${s * 6} 50 50)`);
      const h24 = !!Settings.get('clock24');
      digital.value = n.toLocaleTimeString('en-US', { hour12: !h24, hour: 'numeric', minute: '2-digit', second: '2-digit' });
      ayaNow.textContent = `In Sacramento, CA it’s ${n.toLocaleTimeString('en-US', { timeZone: tz, hour12: !h24, hour: 'numeric', minute: '2-digit' })}.`;
    };
    const timer = setInterval(tick, 1000);

    // ----- Time Zone tab -----
    const tzPanel = h('div', { class: 'dt-tz', hidden: true },
      h('div', { class: 'g98' }, h('span', { class: 'g98-l' }, 'Your time zone'),
        h('p', null, visitorZone),
        ayaNow),
      h('div', { class: 'dt-map', 'aria-hidden': 'true', html: '<svg viewBox="0 0 200 80"><rect width="200" height="80" fill="#008080"/><path d="M20 22c8-6 22-8 30-2s4 14 12 18-2 16-12 18-14-6-20-14-18-14-10-20zM70 14c10-4 30-2 38 4s4 12 14 12 16 8 10 16-20 6-28 2-20-6-26-14-18-16-8-20zM132 20c12-4 30 0 40 8s6 18-4 22-18 0-26-4-24-8-24-14 2-10 14-12zM150 54c6-2 14 0 16 4s-4 8-10 8-10-4-6-12z" fill="#00a800"/><rect x="26" y="0" width="16" height="80" fill="#ffff00" opacity=".35"/><circle cx="33" cy="36" r="2.2" fill="#c2306a"/></svg>' }));

    // ----- Date & Time tab -----
    const dtPanel = h('div', { class: 'dt-main' },
      h('div', { class: 'g98 dt-date' }, h('span', { class: 'g98-l' }, 'Date'),
        h('div', { class: 'dt-nav' }, prev, monthSel, yearIn, next),
        grid),
      h('div', { class: 'g98 dt-timebox' }, h('span', { class: 'g98-l' }, 'Time'), face, digital),
      h('div', { class: 'g98 dt-events' }, h('span', { class: 'g98-l' }, 'Public calendar'), evHead, evList, evLive));

    const tabA = h('button', { type: 'button', class: 't98 on', role: 'tab', 'aria-selected': 'true' }, 'Date & Time');
    const tabB = h('button', { type: 'button', class: 't98', role: 'tab', 'aria-selected': 'false' }, 'Time Zone');
    const showTab = (a) => {
      tabA.classList.toggle('on', a); tabB.classList.toggle('on', !a);
      tabA.setAttribute('aria-selected', String(a)); tabB.setAttribute('aria-selected', String(!a));
      dtPanel.hidden = !a; tzPanel.hidden = a;
    };
    tabA.addEventListener('click', () => showTab(true));
    tabB.addEventListener('click', () => showTab(false));

    const book = btn('Book a Meeting', { class: 'b98 dt-book' });
    book.addEventListener('click', bookMeeting);
    const ok = btn('OK');
    const cancel = btn('Cancel');
    const apply = btn('Apply', { disabled: true });
    ok.addEventListener('click', close);
    cancel.addEventListener('click', close);

    const wrap = h('div', { class: 'dt98' },
      h('div', { class: 't98-row', role: 'tablist' }, tabA, tabB),
      h('div', { class: 't98-body' }, dtPanel, tzPanel),
      h('p', { class: 'dt-zone' }, 'Current time zone: ' + visitorZone),
      h('div', { class: 'dt-actions' }, book, h('span', { class: 'dt-gap' }), ok, cancel, apply));
    render();
    load();
    tick();
    return wrap;
  }

  // =========================================================================
  // OS: boot, login, desktop, windows, start menu, easter eggs
  // =========================================================================
  const OS = (function () {
    let state = 'off'; // off | boot | login | desktop | bsod | shutdown
    let timers = [];
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    // ---------- build the screens once ----------
    const boot = h('div', { class: 'os-screen boot', hidden: true, role: 'img', 'aria-label': 'Computer starting up. Press any key to skip.' },
      h('pre', { class: 'bios' }),
      h('div', { class: 'boot-logo', hidden: true },
        h('div', { class: 'boot-word', html: 'Nogget<span>XP</span><small>PORTFOLIO EDITION</small>' }),
        h('div', { class: 'boot-bar' }, h('i'), h('i'), h('i')),
        h('p', { class: 'boot-start' }, 'Starting Nogget XP'),
        h('p', { class: 'boot-copy' }, 'Copyright © Bun Bytes 1999–2026')),
      h('p', { class: 'skip-hint' }, 'press any key to skip'));

    // white glyphs for the colored XP power squares (Turn off, Restart, Log off...)
    const PWR = {
      off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5v7.5M7.6 7.4a6.6 6.6 0 1 0 8.8 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
      restart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.6 8.6A6.6 6.6 0 1 0 18.6 13" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M19.6 3.8v6.4h-6.4z" fill="#fff"/></svg>',
      standby: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5a7.6 7.6 0 1 0 5 12.2 6.2 6.2 0 0 1-5-12.2z" fill="#fff"/></svg>',
      logoff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4.5H5.5v15H11" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><path d="M9.5 12h10M15.5 8l4 4-4 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      switch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 8.5h13M14 5l3.5 3.5L14 12M19.5 15.5h-13M10 12l-3.5 3.5L10 19" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      go: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h12M12 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    };
    const pwrSquare = (kind) => h('span', { class: 'xp-pwr ' + kind, html: PWR[kind] });
    const XP_LOGO = ICON.start + '<span class="xp-logo-word">Nogget<sup>XP</sup></span>';

    const userInput = h('input', { type: 'text', id: 'os-user', autocomplete: 'off', 'aria-label': 'User name', placeholder: 'User name', spellcheck: 'false', value: CONFIG.username });
    const pwInput = h('input', { type: 'password', id: 'os-pw', autocomplete: 'off', 'aria-label': 'Password', placeholder: 'Password', spellcheck: 'false' });
    const loginMsg = h('p', { class: 'msg', 'aria-live': 'polite' });
    const typeForMeBtn = h('button', { type: 'button', class: 'type-for-me', onclick: () => typeForMe() }, 'Just type it for me');
    const loginHint = h('div', { class: 'login-hint' }, loginMsg, typeForMeBtn);
    const loginForm = h('form', { onsubmit: (e) => { e.preventDefault(); tryLogin(true); } },
      h('div', { class: 'login-fields' }, userInput, pwInput),
      h('button', { type: 'submit', class: 'go-btn xp-pwr go', 'aria-label': 'Log on', title: 'Log on', html: PWR.go }));
    const loginLoading = h('p', { class: 'login-loading', hidden: true, 'aria-live': 'polite' });
    const loginCard = h('div', { class: 'login-card' },
      h('div', { class: 'avatar-frame', html: AVATAR }),
      h('h2', null, CONFIG.userName),
      loginForm,
      loginLoading,
      loginHint);
    const loginStatus = h('p', { class: 'login-status', hidden: true, 'aria-live': 'polite' });
    const login = h('div', { class: 'os-screen login xp-welcome', hidden: true },
      h('div', { class: 'xp-top' }),
      h('div', { class: 'xp-mid' }, loginCard, loginStatus),
      h('div', { class: 'login-sticky', 'aria-label': 'Sticky note with the password' }, 'password:', h('b', null, CONFIG.password)),
      h('div', { class: 'xp-foot login-foot' },
        h('button', { type: 'button', class: 'power-link', onclick: () => turnOffDialog() }, pwrSquare('off'), h('span', null, 'Turn off computer')),
        h('p', { class: 'login-brand', html: XP_LOGO }),
        h('a', { href: '#recruiter', class: 'skip-plain' }, 'Skip to plain portfolio')));
    const loginError = h('div', { class: 'login-error', hidden: true, role: 'alertdialog', 'aria-label': 'Log on message' });
    login.append(loginError);

    const desktop = h('div', { class: 'os-screen desktop', hidden: true });
    const bsod = h('div', { class: 'os-screen bsod', hidden: true, tabindex: '-1' });
    const shutdown = h('div', { class: 'os-screen shutdown xp-welcome', hidden: true },
      h('div', { class: 'xp-top' }),
      h('div', { class: 'xp-mid' },
        h('div', { class: 'shut-inner' }, h('div', { class: 'xp-logo', html: XP_LOGO }), h('p', { class: 'shut-msg', 'aria-live': 'polite' }, 'Saving your settings...'))),
      h('div', { class: 'xp-foot' }),
      h('p', { class: 'safe-msg' }, 'It’s now safe to turn off', h('br'), 'your computer.'));
    const hooks = {};

    osRoot.append(boot, login, desktop, bsod, shutdown);
    const screens = { boot, login, desktop, bsod, shutdown };

    function show(name) {
      Object.entries(screens).forEach(([key, node]) => { node.hidden = key !== name; node.classList.remove('greyed'); });
      closePowerDialog();
      state = name;
      setRoomScreen(name === 'desktop' ? 'desktop' : name === 'shutdown' ? 'off' : name === 'bsod' ? 'bsod' : 'standby');
    }

    // ---------- boot ----------
    const BIOS = [
      'NOGGET BIOS v1.0   (C) 1999 Bun Bytes Inc.',
      '',
      'CPU : Pentium-ish III 733 MHz',
      'Memory Test : 131072K OK',
      '',
      'Detecting IDE drives ...',
      '  Primary Master   : PORTFOLIO_HDD 40GB',
      "  Secondary Master : DVD/CD-ROM 48x",
      '',
      'Checking case study ....... OK',
      'Checking repo links ....... OK',
      '',
      'Verifying DMI Pool Data ........',
      'Boot from Hard Disk ...',
    ];
    function startBoot() {
      clearTimers();
      if (isReduced()) { showLogin(); return; }
      show('boot');
      const pre = $('.bios', boot);
      const logo = $('.boot-logo', boot);
      logo.hidden = true;
      pre.textContent = '';
      BIOS.forEach((line, i) => later(() => { pre.textContent += line + '\n'; }, 90 * i));
      later(() => { logo.hidden = false; }, 90 * BIOS.length + 250);
      later(showLogin, 90 * BIOS.length + 2100);
      boot.focus?.();
    }
    boot.addEventListener('click', () => { if (state === 'boot') showLogin(); });

    // ---------- login ----------
    // phase: 'form' (type password) | 'loading' (avatar + "Loading your personal settings...") | 'status' (big centered text only)
    function setLoginPhase(phase, text) {
      loginCard.hidden = phase === 'status';
      loginForm.hidden = phase !== 'form';
      loginHint.hidden = phase !== 'form';
      loginLoading.hidden = phase !== 'loading';
      loginLoading.textContent = phase === 'loading' ? text : '';
      loginStatus.hidden = phase !== 'status';
      loginStatus.textContent = phase === 'status' ? text : '';
      loginStatus.classList.toggle('welcome', phase === 'status' && text === 'welcome');
    }
    function showLogin() {
      clearTimers();
      show('login');
      setLoginPhase('form');
      pwInput.value = '';
      if (!userInput.value.trim()) userInput.value = CONFIG.username;
      loginError.hidden = true;
      loginMsg.className = 'msg';
      loginMsg.textContent = 'Password hint: it’s on the yellow sticky note stuck to the monitor.';
      later(() => pwInput.focus(), 50);
    }
    // the cute "wrong password" message box
    let wrongTries = 0;
    function loginFailed(kind) {
      wrongTries += 1;
      Sound.play('error');
      const faces = ['(´• ω •`)', '(⊙_⊙;)', '(っ˘̩╭╮˘̩)っ', 'ʕ•ᴥ•ʔ'];
      const text = kind === 'user'
        ? `There's no account called "${userInput.value.trim()}" on this computer. The only user here is "${CONFIG.username}".`
        : wrongTries < 3
          ? 'The password is incorrect. Hint: it’s written on the yellow sticky note.'
          : `Still not it! The sticky note says "${CONFIG.password}". I won’t tell anyone.`;
      const ok = h('button', { type: 'button', class: 'xp-btn' }, 'OK');
      loginError.textContent = '';
      loginError.append(
        h('div', { class: 'le-title' }, h('span', null, 'Log On Message'), h('button', { type: 'button', class: 'le-x', 'aria-label': 'Close', onclick: () => closeErr() }, '×')),
        h('div', { class: 'le-body' },
          h('div', { class: 'le-face', 'aria-hidden': 'true' }, faces[(wrongTries - 1) % faces.length]),
          h('div', null, h('p', { class: 'le-head' }, kind === 'user' ? 'Who are you?' : 'Oops, wrong password!'), h('p', null, text))),
        h('div', { class: 'le-actions' }, ok));
      function closeErr() { loginError.hidden = true; (kind === 'user' ? userInput : pwInput).select(); }
      ok.addEventListener('click', closeErr);
      loginError.hidden = false;
      loginCard.classList.remove('shake'); void loginCard.offsetWidth; loginCard.classList.add('shake');
      setTimeout(() => ok.focus(), 30);
    }
    // "type" the sticky note password for them, one letter at a time
    function typeForMe() {
      if (state !== 'login') return;
      clearTimers();
      loginError.hidden = true;
      if (userInput.value.trim().toLowerCase() !== CONFIG.username.toLowerCase()) userInput.value = CONFIG.username;
      pwInput.value = '';
      pwInput.focus();
      let i = 0;
      const step = () => {
        pwInput.value = CONFIG.password.slice(0, ++i);
        if (i < CONFIG.password.length) later(step, isReduced() ? 0 : 90); else later(welcome, 300);
      };
      step();
    }
    function tryLogin(fromButton) {
      const typed = pwInput.value.trim().toLowerCase();
      const user = userInput.value.trim().toLowerCase();
      if (user && user !== CONFIG.username.toLowerCase()) { if (fromButton) loginFailed('user'); return; }
      if (typed === CONFIG.password) { welcome(); return; }
      if (fromButton && typed === '') { typeForMe(); return; }
      if (fromButton) loginFailed('password');
    }
    pwInput.addEventListener('input', () => tryLogin(false));
    // XP: "Loading your personal settings..." under the picture, then the big "welcome", then the desktop
    function welcome() {
      clearTimers();
      pwInput.blur();
      if (isReduced()) { enterDesktop(); return; }
      setLoginPhase('loading', 'Loading your personal settings...');
      later(() => setLoginPhase('status', 'welcome'), 900);
      later(enterDesktop, 2000);
    }

    // ---------- desktop ----------
    const winLayer = h('div', { class: 'win-layer' });
    const iconsBox = h('div', { class: 'icons', role: 'list', 'aria-label': 'Desktop icons' });
    const tasks = h('div', { class: 'tasks', role: 'toolbar', 'aria-label': 'Open windows' });
    const clock = h('span', { class: 'clock' });
    const startBtn = h('button', { type: 'button', class: 'start-btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false' });
    startBtn.append(icon('start'), h('span', { class: 'start-word' }, 'start'));
    const startMenu = h('div', { class: 'start-menu', hidden: true, role: 'menu', 'aria-label': 'Start menu' });
    const helper = h('div', { class: 'helper', hidden: true });

    const TRAY = {
      volume: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10L5 10H2z" fill="#f2f2f2" stroke="#3a4a6a" stroke-width=".8"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.6 3.8a6 6 0 0 1 0 8.4" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg>',
      network: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="2" width="8" height="6" rx="1" fill="#cfe6ff" stroke="#22427a" stroke-width=".8"/><rect x="7" y="7" width="8" height="6" rx="1" fill="#cfe6ff" stroke="#22427a" stroke-width=".8"/><rect x="2.2" y="3.2" width="5.6" height="3.6" fill="#2f78e0"/><rect x="8.2" y="8.2" width="5.6" height="3.6" fill="#2f78e0"/></svg>',
      messenger: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6" cy="5" r="2.6" fill="#ffd34d" stroke="#7a5a00" stroke-width=".7"/><path d="M1.5 14c0-3.4 2-5 4.5-5s4.5 1.6 4.5 5z" fill="#3cb043" stroke="#1c5a1c" stroke-width=".7"/><path d="M9.5 1.5h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-2.6l-1.6 1.4V6.5H9.5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z" fill="#fff" stroke="#22427a" stroke-width=".6"/><circle cx="10.8" cy="4" r=".6" fill="#22427a"/><circle cx="12" cy="4" r=".6" fill="#22427a"/><circle cx="13.2" cy="4" r=".6" fill="#22427a"/></svg>',
    };
    // instant messenger lives in the tray, next to the clock, like the old messengers did
    const imTrayBtn = h('button', { type: 'button', class: 'tray-ic', title: 'Instant Message: nogget01 is online', 'aria-label': 'Instant Message (nogget01 is online)', html: TRAY.messenger });
    imTrayBtn.addEventListener('click', () => { hideImToast(); openIM(); });
    // the little "has just signed in" popup that slides up from the tray
    const imToast = h('button', { type: 'button', class: 'im-toast', hidden: true, 'aria-live': 'polite' });
    let imToastTimer = null;
    function hideImToast() { imToast.hidden = true; clearTimeout(imToastTimer); }
    function showImToast() {
      imToast.textContent = '';
      imToast.append(h('span', { class: 'im-toast-head' }, h('span', { html: TRAY.messenger }), 'Instant Message'),
        h('span', { class: 'im-toast-body' }, h('b', null, 'nogget01'), ' has just signed in.'), h('span', { class: 'im-toast-hint' }, 'Click here to say hi'));
      imToast.hidden = false;
      Sound.play('imIn');
      clearTimeout(imToastTimer);
      imToastTimer = setTimeout(hideImToast, 4800);
    }
    imToast.addEventListener('click', () => { hideImToast(); openIM(); });
    // the speaker in the tray mutes and unmutes the sound effects
    const volumeBtn = h('button', { type: 'button', class: 'tray-ic' });
    function paintVolume() {
      const off = Sound.muted;
      volumeBtn.innerHTML = TRAY.volume + (off ? '<svg class="tray-mute" viewBox="0 0 16 16" aria-hidden="true"><circle cx="11.5" cy="11.5" r="3.6" fill="#d8312a" stroke="#fff" stroke-width=".8"/><path d="M9.6 9.6l3.8 3.8" stroke="#fff" stroke-width="1.3"/></svg>' : '');
      volumeBtn.title = off ? 'Sound off (click to turn on)' : 'Sound on (click to mute)';
      volumeBtn.setAttribute('aria-label', 'Sound effects');
      volumeBtn.setAttribute('aria-pressed', String(!off));
    }
    volumeBtn.addEventListener('click', () => { Sound.toggle(); paintVolume(); });
    paintVolume();
    const taskbar = h('div', { class: 'taskbar' },
      startBtn,
      tasks,
      h('div', { class: 'tray' },
        h('a', { href: '#recruiter', class: 'tray-plain', title: 'Plain HTML version of this portfolio' }, icon('star'), h('span', { class: 'tray-label keep' }, 'Plain portfolio')),
        h('button', { type: 'button', title: 'Back to the room', onclick: () => leave() }, icon('room'), h('span', { class: 'tray-label' }, 'Room')),
        imTrayBtn,
        volumeBtn,
        h('span', { class: 'tray-ic', title: 'Local Area Connection: connected (probably)', html: TRAY.network }),
        clock));

    desktop.append(iconsBox, winLayer, helper, imToast, startMenu, taskbar);

    function tick() {
      const now = new Date();
      let hours = now.getHours();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      clock.textContent = Settings.get('clock24')
        ? `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`
        : `${hours}:${String(now.getMinutes()).padStart(2, '0')} ${ampm}`;
      clock.title = now.toDateString();
    }
    tick();
    setInterval(tick, 15000);
    Settings.on(tick);

    let firstDesktop = true;
    function enterDesktop() {
      clearTimers();
      show('desktop');
      // XP draws the wallpaper first, then the taskbar, then the icons
      if (!isReduced()) {
        desktop.classList.remove('arriving'); void desktop.offsetWidth;
        desktop.classList.add('arriving');
        later(() => desktop.classList.remove('arriving'), 1600);
      }
      if (firstDesktop) {
        firstDesktop = false;
        Sound.play('startup');
        later(openWelcome, isReduced() ? 0 : 1100);
        later(showImToast, 4000);
        later(() => Helper.show('intro'), 9000);
      }
      const firstIcon = $('.icon', iconsBox);
      if (firstIcon) firstIcon.focus({ preventScroll: true });
    }

    // ---------- desktop icons ----------
    const DESK_ICONS = [
      { id: 'docs', label: 'My Documents', icon: 'docs', open: () => openDocuments() },
      { id: 'mycomputer', label: 'My Computer', icon: 'computer', open: () => openMyComputer() },
      { id: 'browser', label: 'Internet Explorer', icon: 'ie', open: () => openBrowser() },
      { id: 'projects', label: 'Projects', icon: 'projects', open: () => openProjects() },
      { id: 'resume', label: 'Resume', icon: 'resume', open: () => openResume() },
      { id: 'contact', label: 'Contact', icon: 'mail', open: () => openContact() },
      { id: 'mines', label: 'Minesweeper', icon: 'mine', open: () => openMines() },
      { id: 'calc', label: 'Calculator', icon: 'calc', open: () => openCalc() },
      { id: 'recycle', label: 'Recycle Bin', icon: 'bin', open: () => openRecycle() },
      { id: 'recruiter', label: 'Plain Portfolio', icon: 'star', href: '#recruiter' },
    ];
    let lastPointer = 'mouse';
    function addDesktopIcon(def) {
      let node;
      if (def.href) {
        node = h('a', { class: 'icon', href: def.href, role: 'listitem' }, icon(def.icon), h('span', null, def.label));
      } else {
        node = h('button', { type: 'button', class: 'icon', role: 'listitem', 'data-id': def.id }, icon(def.icon), h('span', null, def.label));
        node.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
        node.addEventListener('click', () => {
          $$('.icon.selected', iconsBox).forEach((n) => n.classList.remove('selected'));
          node.classList.add('selected');
          // touch: one tap opens. mouse: double-click opens (like the real thing)
          if (lastPointer !== 'mouse') def.open();
        });
        node.addEventListener('dblclick', () => def.open());
        node.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); def.open(); } });
      }
      iconsBox.append(node);
      return node;
    }
    DESK_ICONS.forEach(addDesktopIcon);
    desktop.addEventListener('pointerdown', (e) => {
      if (e.target === desktop || e.target === winLayer) $$('.icon.selected', iconsBox).forEach((n) => n.classList.remove('selected'));
    });

    // =====================================================================
    // WINDOW MANAGER
    // =====================================================================
    const WM = (function () {
      const wins = new Map();
      let z = 10;
      let cascade = 0;

      function area() { return { w: desktop.clientWidth, h: desktop.clientHeight - 30 }; }
      function small() { return area().w < 700; }

      function open(id, opts) {
        if (wins.has(id)) { restore(id); return wins.get(id); }
        const a = area();
        const w = Math.min(opts.w || 560, a.w - 20);
        const hgt = Math.min(opts.h || 420, a.h - 20);
        // opts.center puts the window in the middle of the desktop (used by Welcome.txt)
        const left = opts.center ? Math.max(8, Math.round((a.w - w) / 2))
          : opts.x !== undefined ? opts.x : Math.max(8, Math.min(a.w - w - 8, 110 + cascade * 28));
        const top = opts.center ? Math.max(8, Math.round((a.h - hgt) / 2))
          : opts.y !== undefined ? opts.y : Math.max(8, Math.min(a.h - hgt - 8, 24 + cascade * 26));
        cascade = (cascade + 1) % 7;

        const titleIcon = icon(opts.icon || 'notepad'); titleIcon.setAttribute('class', 't-icon');
        const btnMin = h('button', { type: 'button', 'aria-label': 'Minimize', html: '<svg viewBox="0 0 12 12"><rect x="2" y="8" width="6" height="2" fill="#fff"/></svg>' });
        const btnMax = h('button', { type: 'button', 'aria-label': 'Maximize', html: '<svg viewBox="0 0 12 12"><rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="#fff" stroke-width="1.6"/><rect x="1.5" y="1.5" width="9" height="2.5" fill="#fff"/></svg>' });
        const btnClose = h('button', { type: 'button', class: 'close', 'aria-label': 'Close', html: '<svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="#fff" stroke-width="2"/></svg>' });
        const titlebar = h('div', { class: 'titlebar' }, titleIcon, h('span', { class: 't-title' }, opts.title), btnMin, btnMax, btnClose);
        const body = h('div', { class: 'win-body' });
        const grip = h('div', { class: 'resize-grip', 'aria-hidden': 'true' });
        const el = h('section', { class: 'win', role: 'dialog', 'aria-label': opts.title, 'data-win': id }, titlebar, body, grip);
        el.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${hgt}px`;
        body.append(opts.build(id));

        const taskIcon = icon(opts.icon || 'notepad');
        const task = h('button', { type: 'button', class: 'task', title: opts.title }, taskIcon, h('span', null, opts.title));
        task.addEventListener('click', () => {
          const rec = wins.get(id);
          if (rec && !rec.el.hidden && rec.el.classList.contains('active-win')) minimize(id); else restore(id);
        });
        tasks.append(task);

        const record = { id, el, task, opts };
        wins.set(id, record);
        winLayer.append(el);

        btnMin.addEventListener('click', () => minimize(id));
        btnMax.addEventListener('click', () => toggleMax(id));
        btnClose.addEventListener('click', () => close(id));
        titlebar.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) toggleMax(id); });
        el.addEventListener('pointerdown', () => focus(id), true);
        makeDraggable(record, titlebar);
        makeResizable(record, grip);
        if (small() || opts.maximized) el.classList.add('maximized');
        focus(id);
        return record;
      }

      function focus(id) {
        const rec = wins.get(id);
        if (!rec) return;
        z += 1;
        rec.el.style.zIndex = z;
        wins.forEach((other) => {
          const isMe = other.id === id;
          other.el.classList.toggle('inactive', !isMe);
          other.el.classList.toggle('active-win', isMe);
          other.task.classList.toggle('active', isMe && !other.el.hidden);
        });
      }
      function minimize(id) {
        const rec = wins.get(id);
        if (!rec) return;
        rec.el.hidden = true;
        rec.el.classList.remove('active-win');
        rec.task.classList.remove('active');
        // focus the next window on top
        const visible = [...wins.values()].filter((r) => !r.el.hidden).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex);
        if (visible[0]) focus(visible[0].id);
      }
      function restore(id) {
        const rec = wins.get(id);
        if (!rec) return;
        rec.el.hidden = false;
        focus(id);
      }
      function toggleMax(id) {
        const rec = wins.get(id);
        if (rec && !small()) rec.el.classList.toggle('maximized');
      }
      function close(id) {
        const rec = wins.get(id);
        if (!rec) return;
        if (rec.opts.onClose) rec.opts.onClose();
        rec.el.remove();
        rec.task.remove();
        wins.delete(id);
        const visible = [...wins.values()].filter((r) => !r.el.hidden).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex);
        if (visible[0]) focus(visible[0].id);
      }
      function closeAll() { [...wins.keys()].forEach(close); cascade = 0; }

      function makeDraggable(rec, handle) {
        let start = null;
        handle.addEventListener('pointerdown', (e) => {
          if (e.target.closest('button') || rec.el.classList.contains('maximized') || e.button !== 0) return;
          start = { x: e.clientX, y: e.clientY, left: rec.el.offsetLeft, top: rec.el.offsetTop };
          handle.setPointerCapture(e.pointerId);
        });
        handle.addEventListener('pointermove', (e) => {
          if (!start) return;
          const a = area();
          const left = Math.max(-rec.el.offsetWidth + 80, Math.min(a.w - 80, start.left + e.clientX - start.x));
          const top = Math.max(0, Math.min(a.h - 30, start.top + e.clientY - start.y));
          rec.el.style.left = left + 'px';
          rec.el.style.top = top + 'px';
        });
        const stop = () => { start = null; };
        handle.addEventListener('pointerup', stop);
        handle.addEventListener('pointercancel', stop);
      }
      function makeResizable(rec, grip) {
        let start = null;
        grip.addEventListener('pointerdown', (e) => {
          start = { x: e.clientX, y: e.clientY, w: rec.el.offsetWidth, h: rec.el.offsetHeight };
          grip.setPointerCapture(e.pointerId);
          e.stopPropagation();
        });
        grip.addEventListener('pointermove', (e) => {
          if (!start) return;
          rec.el.style.width = Math.max(260, start.w + e.clientX - start.x) + 'px';
          rec.el.style.height = Math.max(160, start.h + e.clientY - start.y) + 'px';
        });
        const stop = () => { start = null; };
        grip.addEventListener('pointerup', stop);
        grip.addEventListener('pointercancel', stop);
      }

      return { open, focus, close, closeAll, minimize, restore, has: (id) => wins.has(id), get: (id) => wins.get(id) };
    })();

    // =====================================================================
    // CONTENT: every window copies its text from the plain portfolio section
    // =====================================================================
    function mirror(selector) {
      const source = document.querySelector(selector);
      if (!source) return h('p', null, 'This section is in the plain portfolio.');
      const copy = source.cloneNode(true);
      copy.removeAttribute('id');
      $$('[id]', copy).forEach((n) => n.removeAttribute('id'));
      $$('[aria-labelledby]', copy).forEach((n) => n.removeAttribute('aria-labelledby'));
      copy.removeAttribute('aria-labelledby');
      copy.classList.remove('section', 'intro');
      // collapsed sections (like Experience) start minimized in windows too
      $$('details', copy).forEach((d) => { d.open = false; });
      $$('.wrap', copy).forEach((n) => n.classList.remove('wrap', 'read'));
      // external links open in a new tab so the desktop stays open
      $$('a[href^="http"]', copy).forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
      return copy;
    }
    function docWindowBody(...nodes) {
      const scroll = h('div', { class: 'scroll' }, h('div', { class: 'doc' }, ...nodes));
      return scroll;
    }
    function menubar(...items) { return h('div', { class: 'menubar', 'aria-hidden': 'true' }, items.map((i) => h('span', null, i))); }

    // Welcome.txt: the headline, shown on first login
    function openWelcome() {
      WM.open('welcome', {
        title: 'Welcome.txt - Notepad', icon: 'notepad', w: 540, h: 560, center: true,
        build: () => {
          const frag = document.createDocumentFragment();
          frag.append(menubar('File', 'Edit', 'Format', 'View', 'Help'));
          const headline = $('#intro .headline');
          const focus = $$('#intro .focus-list li').map((li) => '  - ' + li.textContent);
          const pre = h('div', { class: 'notepad' });
          pre.append(
            (headline ? headline.textContent.trim() : '') + '\n\n',
            'What I’m doing:\n' + focus.join('\n') + '\n\n',
            'Start here:\n',
          );
          const links = [
            ['  > Featured case study: Cougar Electric', null, () => openBrowser(CONFIG.caseStudy)],
            ['  > GitHub (github.com/nogget)', CONFIG.github],
            ['  > Email: ' + CONFIG.email, 'mailto:' + CONFIG.email],
            ['  > LinkedIn', CONFIG.linkedin],
            ['  > Plain portfolio (normal HTML page, no animation)', '#recruiter'],
          ];
          links.forEach(([label, href, fn]) => {
            const a = h('a', { href: href || CONFIG.caseStudy }, label);
            if (fn) a.addEventListener('click', (e) => { e.preventDefault(); fn(); });
            else if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; }
            pre.append(a, '\n');
          });
          pre.append('\nTip: double-click the icons on the left (or tap them on a phone).\nDrag windows by their blue title bars.\n');
          frag.append(h('div', { class: 'scroll' }, pre));
          return frag;
        },
      });
    }

    function notepadFrom(id, title, selector) {
      WM.open(id, {
        title: title + ' - Notepad', icon: 'notepad', w: 540, h: 420,
        build: () => {
          const frag = document.createDocumentFragment();
          frag.append(menubar('File', 'Edit', 'Format', 'View', 'Help'), docWindowBody(mirror(selector)));
          return frag;
        },
      });
    }

    // explorer-style folder window
    function explorer(id, title, iconName, opts) {
      return WM.open(id, {
        title, icon: iconName, w: opts.w || 640, h: opts.h || 420,
        build: () => {
          const frag = document.createDocumentFragment();
          frag.append(menubar('File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'));
          frag.append(h('div', { class: 'addr' }, 'Address', h('div', { class: 'addr-box' }, opts.path || ('C:\\' + title))));
          const side = h('div', { class: 'side-tasks' });
          (opts.tasks || []).forEach((box) => {
            const ul = h('ul');
            (box.items || []).forEach((item) => {
              const node = item.href
                ? h('a', { href: item.href, target: item.href.startsWith('http') ? '_blank' : null, rel: item.href.startsWith('http') ? 'noopener' : null }, item.label)
                : h('button', { type: 'button', onclick: item.run }, item.label);
              ul.append(h('li', null, node));
            });
            side.append(h('div', { class: 'task-box' }, h('h4', null, box.title), box.text ? h('p', null, box.text) : ul));
          });
          const files = h('div', { class: 'files', role: 'list' });
          (opts.files || []).forEach((f) => files.append(fileItem(f)));
          frag.append(h('div', { class: 'explorer' }, side, files));
          frag.append(h('div', { class: 'statusbar' }, `${(opts.files || []).length} object(s)`));
          return frag;
        },
      });
    }
    function fileItem(f) {
      const inner = [icon(f.icon), h('span', null, f.label), f.note ? h('small', null, f.note) : null];
      if (f.href) {
        const ext = f.href.startsWith('http');
        return h('a', { class: 'file', role: 'listitem', href: f.href, target: ext ? '_blank' : null, rel: ext ? 'noopener' : null, title: f.href }, ...inner);
      }
      const b = h('button', { type: 'button', class: 'file', role: 'listitem' }, ...inner);
      b.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
      b.addEventListener('click', () => { if (lastPointer !== 'mouse') f.open(); });
      b.addEventListener('dblclick', () => f.open());
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f.open(); } });
      return b;
    }

    const OTHER_PLACES = () => ({
      title: 'Other Places',
      items: [
        { label: 'My Documents', run: openDocuments },
        { label: 'Projects', run: openProjects },
        { label: 'My Computer', run: openMyComputer },
        { label: 'Control Panel', run: openControlPanel },
        { label: 'Recycle Bin', run: openRecycle },
        { label: 'Plain portfolio (HTML)', href: '#recruiter' },
      ],
    });

    function openDocuments() {
      explorer('docs', 'My Documents', 'docs', {
        path: 'C:\\Documents and Settings\\Aya\\My Documents',
        tasks: [
          { title: 'File and Folder Tasks', items: [
            { label: 'Read the case study', run: () => openBrowser(CONFIG.caseStudy) },
            { label: 'Email me', run: openContact },
          ] },
          OTHER_PLACES(),
          { title: 'Details', text: 'Everything here is copied from the plain portfolio page, so it is always up to date.' },
        ],
        files: [
          { label: 'About me.txt', icon: 'notepad', open: () => notepadFrom('about', 'About me.txt', '#about') },
          { label: 'Resume.doc', icon: 'resume', open: openResume },
          { label: 'Projects', icon: 'projects', open: openProjects },
          { label: 'Skills.txt', icon: 'notepad', open: () => notepadFrom('skills', 'Skills.txt', '#skills') },
          { label: 'Contact.eml', icon: 'mail', open: openContact },
          { label: 'Case study.htm', icon: 'html', open: () => openBrowser(CONFIG.caseStudy) },
        ],
      });
    }

    function openProjects() {
      const cards = $$('#projects .card').map((card) => {
        const title = $('h3', card).textContent.trim();
        return {
          label: title, icon: 'notepad', note: ($('.meta', card) || {}).textContent?.split('·')[0]?.trim(),
          open: () => notepadFrom('card-' + card.id, title + '.txt', '#' + card.id),
        };
      });
      explorer('projects', 'Projects', 'projects', {
        path: 'C:\\Documents and Settings\\Aya\\My Documents\\Projects',
        tasks: [
          { title: 'Featured', items: [
            { label: 'Open Cougar Electric', run: openCougar },
            { label: 'Read the case study', run: () => openBrowser(CONFIG.caseStudy) },
          ] },
          { title: 'PairPlay', items: [
            { label: 'Run the PairPlay demo', run: () => openBrowser(CONFIG.pairplayDemo) },
            { label: 'PairPlay source code', run: () => window.open(CONFIG.pairplayCode, '_blank', 'noopener') },
            { label: 'Download source (.zip)', run: () => { location.href = CONFIG.pairplayZip; } },
          ] },
          OTHER_PLACES(),
        ],
        files: [{ label: 'Cougar Electric', icon: 'projects', note: 'featured', open: openCougar }].concat(cards),
      });
    }

    function openCougar() {
      explorer('cougar', 'Cougar Electric', 'projects', {
        w: 600, h: 380,
        path: 'C:\\...\\Projects\\Cougar Electric',
        tasks: [
          { title: 'Case study', items: [
            { label: 'Problem and boundary', run: () => openBrowser(CONFIG.caseStudy + '#problem') },
            { label: 'Architecture', run: () => openBrowser(CONFIG.caseStudy + '#architecture') },
            { label: 'Bugs I fixed', run: () => openBrowser(CONFIG.caseStudy + '#verification') },
            { label: 'Evidence and demo', run: () => openBrowser(CONFIG.caseStudy + '#evidence') },
            { label: "What I'd improve", run: () => openBrowser(CONFIG.caseStudy + '#improve') },
          ] },
        ],
        files: [
          { label: 'case-study.htm', icon: 'html', open: () => openBrowser(CONFIG.caseStudy) },
          { label: 'architecture.svg', icon: 'html', open: () => openBrowser(CONFIG.caseStudy + '#diagram') },
          { label: 'map-demo.htm', icon: 'html', open: () => openBrowser(CONFIG.caseStudy + '#demo') },
          { label: 'Team repo.url', icon: 'link', href: CONFIG.teamRepo },
          { label: 'PR 19 map.url', icon: 'link', href: CONFIG.mapPR },
          { label: 'PR 27 forms.url', icon: 'link', href: CONFIG.formsPR },
        ],
      });
    }

    // ---------- Resume.doc: locked until you find the password ----------
    // The password is on "resume_password.txt" in the Recycle Bin.
    const RESUME_PASSWORD = 'hornet';
    let resumeUnlocked = false;
    // the Welcome window's Resume button: straight to the resume, no password puzzle
    function openResumeDirect() {
      if (osRoot.hidden) openDesktopDirect();
      resumeUnlocked = true;
      showResume();
    }
    function openResume() {
      if (resumeUnlocked) { showResume(); return; }
      const a = { w: desktop.clientWidth, h: desktop.clientHeight };
      Sound.play('ding');
      WM.open('resume-lock', {
        title: 'Password', icon: 'resume', w: 390, h: 240, x: Math.max(8, a.w / 2 - 195), y: Math.max(8, a.h / 2 - 140),
        build: () => {
          const input = h('input', { type: 'password', class: 'lock-input', 'aria-label': 'Password for Resume.doc', autocomplete: 'off', spellcheck: 'false' });
          const msg = h('p', { class: 'lock-msg', role: 'status' }, binEmptied
            ? 'Hint: the password was in the Recycle Bin... which you emptied. Fine, it’s "hornet".'
            : 'Hint: Aya wrote it down, then threw the note away.');
          const ok = h('button', { type: 'button', class: 'xp-btn' }, 'OK');
          const cancel = h('button', { type: 'button', class: 'xp-btn' }, 'Cancel');
          const tryIt = () => {
            if (input.value.trim().toLowerCase() === RESUME_PASSWORD) {
              resumeUnlocked = true;
              WM.close('resume-lock');
              Sound.play('tada');
              showResume();
              return;
            }
            Sound.play('error');
            msg.textContent = 'The password is incorrect. WordPad cannot open "Resume.doc".';
            input.select();
          };
          ok.addEventListener('click', tryIt);
          cancel.addEventListener('click', () => WM.close('resume-lock'));
          input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tryIt(); } });
          setTimeout(() => input.focus(), 30);
          return h('div', { class: 'lock-box' },
            h('div', { class: 'dialog-body' }, icon('resume'),
              h('div', null,
                h('p', { class: 'lock-head' }, '“Resume.doc” is protected.'),
                h('label', { class: 'lock-label' }, 'Password: ', input),
                msg)),
            h('div', { class: 'dialog-actions' }, ok, cancel));
        },
      });
      const rec = WM.get('resume-lock');
      if (rec) rec.el.classList.remove('maximized');
    }

    // a pretend, Word-style resume built from the plain portfolio's content
    function showResume() {
      WM.open('resume', {
        title: 'Resume.doc - WordPad', icon: 'resume', w: 680, h: 520,
        build: () => {
          const frag = document.createDocumentFragment();
          frag.append(menubar('File', 'Edit', 'View', 'Insert', 'Format', 'Help'));
          frag.append(h('div', { class: 'toolbar' },
            h('a', { class: 'tb-btn', href: '#experience' }, 'Open in plain portfolio'),
            h('button', { type: 'button', class: 'tb-btn', onclick: openContact }, 'Contact me')));
          const text = (sel, root) => ($(sel, root) || { textContent: '' }).textContent.trim();
          const section = (title, ...kids) => h('section', { class: 'rs-section' }, h('h3', null, title), ...kids);

          const jobs = $$('#experience .timeline > li').map((li) => h('div', { class: 'rs-entry' },
            h('p', { class: 'rs-row' }, h('b', null, text('h3', li)), h('span', null, text('.when', li))),
            text('.muted', li) ? h('p', { class: 'rs-where' }, text('.muted', li)) : null,
            $$('ul li', li).length ? h('ul', null, $$('ul li', li).map((x) => h('li', null, x.textContent.trim()))) : null));
          const projects = [$('#featured .pf-project')].concat($$('#projects .card')).filter(Boolean).map((card) => h('li', null,
            h('b', null, text('h3', card)), ' — ', text('.meta', card)));
          const skills = $$('#skills .skills > div').map((row) => h('li', null, h('b', null, text('dt', row) + ': '), text('dd', row)));

          const page = h('div', { class: 'rs-page' },
            h('h2', { class: 'rs-name' }, CONFIG.name),
            h('p', { class: 'rs-contact' }, `${CONFIG.email} · github.com/nogget · Sacramento, CA`),
            section('Objective', h('p', null, 'An internship or new-grad role in computing: software, web and mobile, security, IT, or something new.')),
            section('Experience and education', ...jobs),
            section('Projects', h('ul', null, projects)),
            section('Skills', h('ul', null, skills)),
            h('p', { class: 'rs-foot' }, 'References available upon request. (This is a pretend résumé on a pretend computer. E-mail me for the real one.)'));
          frag.append(h('div', { class: 'scroll rs-scroll' }, page));
          return frag;
        },
      });
    }

    // ---------- classic Windows 98 / IE5 scroll bars ----------
    // 16px gray bar, two-step 3D bevel on the arrow buttons and thumb, black arrow
    // triangles, and the checkered track. Like IE5, the vertical bar is always shown.
    // Scoped to the browser window (".nwn ") or unscoped for pages loaded in its frame.
    function w98ScrollbarCSS(scope) {
      const arrow = (d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' shape-rendering='crispEdges'><path d='${d}' fill='black'/></svg>`)}")`;
      const s = (sel) => scope + sel;
      const raised = 'background-color:#d4d0c8;box-shadow:inset -1px -1px #000,inset 1px 1px #d4d0c8,inset -2px -2px #808080,inset 2px 2px #fff;';
      const pressed = 'box-shadow:inset 0 0 0 1px #808080;';
      return [
        `${s('::-webkit-scrollbar')}{width:16px;height:16px;background:#d4d0c8;}`,
        `${s('::-webkit-scrollbar-track')}{background:repeating-conic-gradient(#d4d0c8 0 25%,#fff 0 50%) 0 0/2px 2px;}`,
        `${s('::-webkit-scrollbar-track:active')}{background:repeating-conic-gradient(#000 0 25%,#808080 0 50%) 0 0/2px 2px;}`,
        `${s('::-webkit-scrollbar-thumb')}{${raised}}`,
        `${s('::-webkit-scrollbar-thumb:vertical')}{min-height:16px;}`,
        `${s('::-webkit-scrollbar-thumb:horizontal')}{min-width:16px;}`,
        `${s('::-webkit-scrollbar-corner')}{background:#d4d0c8;}`,
        `${s('::-webkit-scrollbar-button:single-button')}{display:block;width:16px;height:16px;${raised}background-repeat:no-repeat;background-position:0 0;}`,
        `${s('::-webkit-scrollbar-button:single-button:active')}{${pressed}background-position:1px 1px;}`,
        `${s('::-webkit-scrollbar-button:single-button:vertical:decrement')}{background-image:${arrow('M7 6h1v1h1v1h1v1h1v1H4V9h1V8h1V7h1z')};}`,
        `${s('::-webkit-scrollbar-button:single-button:vertical:increment')}{background-image:${arrow('M4 6h7v1h-1v1H9v1H8v1H7V9H6V8H5V7H4z')};}`,
        `${s('::-webkit-scrollbar-button:single-button:horizontal:decrement')}{background-image:${arrow('M9 4h1v7H9v-1H8V9H7V8H6V7h1V6h1V5h1z')};}`,
        `${s('::-webkit-scrollbar-button:single-button:horizontal:increment')}{background-image:${arrow('M6 4h1v1h1v1h1v1h1v1H9v1H8v1H7v1H6z')};}`,
        // Firefox can't draw the arrow buttons, so it gets the classic colors only
        `@supports (-moz-appearance:none){${scope ? scope + '*' : ':root'}{scrollbar-color:#d4d0c8 #ece9e2;}}`,
      ].join('\n');
    }

    // ---------- browser ----------
    const START_PAGE = 'about:home';
    const GAMES_PAGE = 'about:games';
    function openBrowser(url) {
      const existing = WM.get('browser');
      if (existing) { WM.restore('browser'); existing.navigate(url || START_PAGE); return; }
      const rec = WM.open('browser', {
        title: 'Internet Explorer', icon: 'ie', w: 900, h: 620,
        build: () => buildBrowser(),
      });
      rec.navigate = rec.el.querySelector('.browser-root').navigate;
      rec.navigate(url || START_PAGE);
    }
    function buildBrowser() {
      if (!document.getElementById('w98-scroll')) document.head.append(h('style', { id: 'w98-scroll' }, w98ScrollbarCSS('.nwn ')));
      const history = [];
      let index = -1;
      const root = h('div', { class: 'browser-root nwn', style: 'display:flex;flex-direction:column;flex:1;min-height:0' });
      // toolbar art: small original icons in the IE5 spirit
      const BI = {
        back: '<svg viewBox="0 0 24 24"><path d="M11 4 3 12l8 8v-5h10V9H11z" fill="#2fa83a" stroke="#145c1c" stroke-width="1.2" stroke-linejoin="round"/><path d="M11 6.5 5.5 12" stroke="#b8f0a0" stroke-width="1.4"/></svg>',
        fwd: '<svg viewBox="0 0 24 24"><path d="M13 4l8 8-8 8v-5H3V9h10z" fill="#2fa83a" stroke="#145c1c" stroke-width="1.2" stroke-linejoin="round"/><path d="M13 6.5 18.5 12" stroke="#b8f0a0" stroke-width="1.4"/></svg>',
        reload: '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="#1d5fd0" stroke-width="3" stroke-linecap="round"/><path d="M20.5 3.5v6h-6z" fill="#1d5fd0"/></svg>',
        home: '<svg viewBox="0 0 24 24"><path d="M3 12 12 4l9 8" fill="none" stroke="#a33" stroke-width="2.4" stroke-linejoin="round"/><path d="M6 11v9h12v-9" fill="#f6e3a8" stroke="#7a5a20" stroke-width="1.2"/><rect x="10" y="14" width="4" height="6" fill="#b5651d"/><rect x="15" y="5" width="2.5" height="4" fill="#a33"/></svg>',
        fav: '<svg viewBox="0 0 24 24"><path d="M3 7h7l2 2h9v11H3z" fill="#f2c94c" stroke="#a8801e"/><path d="M12 10.5l1.4 2.9 3.1.4-2.3 2.1.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.1 3.1-.4z" fill="#ffef7a" stroke="#c48a00" stroke-width=".8"/></svg>',
        folders: '<svg viewBox="0 0 24 24"><path d="M3 6h7l2 2h9v12H3z" fill="#f2c94c" stroke="#a8801e"/><path d="M3 10h18v10H3z" fill="#ffe08a" stroke="#a8801e"/></svg>',
        history: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="#fff" stroke="#3a5fa0" stroke-width="1.6"/><path d="M12 7v5l3.5 2" fill="none" stroke="#333" stroke-width="1.6" stroke-linecap="round"/><path d="M2 9l3 4 3-4z" fill="#2fa83a" stroke="#145c1c" stroke-width=".8"/></svg>',
        mail: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="13" fill="#fff" stroke="#6b6b6b"/><path d="M2 6l10 8 10-8" fill="none" stroke="#6b6b6b" stroke-width="1.2"/><path d="M15 3h6v4h-6z" fill="#ffe46b" stroke="#a8801e" stroke-width=".8"/></svg>',
        print: '<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="7" fill="#fff" stroke="#6b6b6b"/><rect x="2" y="9" width="20" height="9" rx="1.5" fill="#d4d0c8" stroke="#555"/><rect x="6" y="15" width="12" height="6" fill="#fff" stroke="#6b6b6b"/><circle cx="18" cy="12" r="1" fill="#2fa83a"/></svg>',
        go: '<svg viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="2" fill="#2fa83a" stroke="#145c1c"/><path d="M4 8h6M8 5l3 3-3 3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        page: '<svg viewBox="0 0 16 16"><path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#6b7a99"/><path d="M10 1v3h3" fill="#dde4f0" stroke="#6b7a99"/><circle cx="8" cy="10" r="3" fill="none" stroke="#1f7ae0" stroke-width="1.4"/><path d="M5.5 10h5" stroke="#1f7ae0" stroke-width="1.2"/></svg>',
        stop: '<svg viewBox="0 0 24 24"><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z" fill="#d92b2b" stroke="#7a1010" stroke-width="1.2"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
        search: '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" fill="#bfe6ff" stroke="#1d5fd0" stroke-width="2.4"/><path d="M14.5 14.5 21 21" stroke="#7a5a20" stroke-width="3.4" stroke-linecap="round"/></svg>',
        ie: '<svg viewBox="0 0 48 48"><defs><linearGradient id="ie-b" gradientUnits="userSpaceOnUse" x1="14" y1="12" x2="34" y2="40"><stop offset="0" stop-color="#7cd0ff"/><stop offset=".55" stop-color="#1f7ae0"/><stop offset="1" stop-color="#0a3fa8"/></linearGradient><linearGradient id="ie-y" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#e08a00"/></linearGradient></defs><g transform="rotate(-30 24 26)"><path d="M1 26A23 9.5 0 0 1 47 26A22 6 0 0 0 1 26Z" fill="url(#ie-y)"/></g><path d="M35.5 26A11.5 11.5 0 1 0 32.8 33.4" fill="none" stroke="url(#ie-b)" stroke-width="7.5"/><rect x="15" y="23.2" width="24.3" height="5" fill="url(#ie-b)"/><path d="M17 18a9 9 0 0 1 8-5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/><g transform="rotate(-30 24 26)"><path d="M47 26A23 9.5 0 0 1 1 26A22 6 0 0 0 47 26Z" fill="url(#ie-y)"/></g></svg>',
        globe: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="#3a8ef0" stroke="#164f9e"/><path d="M4 5c2 1 2 3 1 4s1 3 2 3M10 3c-1 2 1 3 2 3s1 2 0 3" fill="none" stroke="#5fd05f" stroke-width="1.6"/></svg>',
        goggles: '<svg viewBox="0 0 32 16"><path d="M2 6c0-2 2-3 4-3h20c2 0 4 1 4 3" fill="none" stroke="#333" stroke-width="1.6"/><circle cx="9" cy="9" r="5.5" fill="#9fe0ff" stroke="#222" stroke-width="2"/><circle cx="23" cy="9" r="5.5" fill="#9fe0ff" stroke="#222" stroke-width="2"/><path d="M14.5 9h3" stroke="#222" stroke-width="2"/><path d="M6.5 7.5l2-2M20.5 7.5l2-2" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>',
      };
      // IE6 "selective text on right": icon, then a label on some buttons, then a drop arrow on some
      const bigBtn = (name, label, text, drop) => h('button', { type: 'button', class: 'nwn-btn' + (text ? ' has-text' : ''), 'aria-label': label, title: label },
        h('span', { class: 'nwn-ic', html: BI[name] }), text ? h('span', { class: 'nwn-lbl' }, label) : null, drop ? h('span', { class: 'nwn-drop', 'aria-hidden': 'true' }, '\u25BE') : null);
      const backBtn = bigBtn('back', 'Back', true, true);
      const fwdBtn = bigBtn('fwd', 'Forward', false, true);
      const stopBtn = bigBtn('stop', 'Stop');
      const refreshBtn = bigBtn('reload', 'Refresh');
      const homeBtn = bigBtn('home', 'Home');
      const searchBtn = bigBtn('search', 'Search', true);
      const favBtn = bigBtn('fav', 'Favorites', true);
      const histBtn = bigBtn('history', 'History');
      const mailBtn = bigBtn('mail', 'Mail', false, true);
      const printBtn = bigBtn('print', 'Print');
      const grip = () => h('span', { class: 'nwn-grip', 'aria-hidden': 'true' });
      const address = h('input', { type: 'text', 'aria-label': 'Address', spellcheck: 'false', list: 'nwn-typed' });
      const typed = h('datalist', { id: 'nwn-typed' });
      const goBtn = h('button', { type: 'button', class: 'nwn-go' }, h('span', { class: 'nwn-st-ic', html: BI.go }), 'Go');
      const addrDrop = h('button', { type: 'button', class: 'nwn-combo-btn', 'aria-label': 'Show typed addresses', tabindex: '-1' }, '\u25BE');
      const view = h('div', { class: 'nwn-view' });
      const statusText = h('span', null, 'Done');
      // IE6 status bar: sunken panes (message, progress, two small blanks, the security zone)
      const status = h('div', { class: 'statusbar nwn-status' },
        h('span', { class: 'nwn-pane nwn-pane-msg' }, h('span', { class: 'nwn-st-ic', html: BI.page }), statusText),
        h('span', { class: 'nwn-pane nwn-pane-prog' }, h('i')),
        h('span', { class: 'nwn-pane nwn-pane-sm' }), h('span', { class: 'nwn-pane nwn-pane-sm' }),
        h('span', { class: 'nwn-pane nwn-zone' }, h('span', { class: 'nwn-st-ic', html: BI.globe }), 'Internet'));
      const setStatus = (t) => { statusText.textContent = t; };

      // Links bar (Favorites shows and hides it)
      const LINKS = [['Aya\u2019s Web Corner', START_PAGE], ['Arcade', GAMES_PAGE], ['Case study', CONFIG.caseStudy], ['PairPlay demo', CONFIG.pairplayDemo], ['GitHub', CONFIG.github], ['LinkedIn', CONFIG.linkedin], ['Plain portfolio', '#recruiter']];
      const linkTo = (label, href) => {
        const ext = href.startsWith('http');
        const a = h('a', { href: ext || href.startsWith('#') ? href : '#', target: ext ? '_blank' : null, rel: ext ? 'noopener' : null }, h('span', { class: 'nwn-st-ic', html: BI.page }), label);
        if (!ext && !href.startsWith('#')) a.addEventListener('click', (e) => { e.preventDefault(); go(href); });
        return a;
      };
      const fav = h('div', { class: 'favbar nwn-band', 'aria-label': 'Links' }, grip(), h('span', { class: 'nwn-band-lbl' }, 'Links'), ...LINKS.map(([l, href]) => linkTo(l, href)));
      // the Explorer bar: Favorites or History in a pane on the left
      const sideTitle = h('span', null);
      const sideList = h('ul', { class: 'nwn-side-list' });
      const side = h('aside', { class: 'nwn-side', hidden: true },
        h('div', { class: 'nwn-side-head' }, sideTitle, h('button', { type: 'button', class: 'nwn-side-x', 'aria-label': 'Close', onclick: () => showSide(null) }, '\u2715')),
        sideList);
      let sideKind = null;
      function showSide(kind) {
        sideKind = sideKind === kind ? null : kind;
        side.hidden = !sideKind;
        favBtn.classList.toggle('on', sideKind === 'fav');
        histBtn.classList.toggle('on', sideKind === 'history');
        if (!sideKind) return;
        sideList.textContent = '';
        if (sideKind === 'fav') {
          sideTitle.textContent = 'Favorites';
          sideList.append(h('li', { class: 'nwn-side-folder' }, '\u{1F4C1} Links'), ...LINKS.map(([l, href]) => h('li', null, linkTo(l, href))));
        } else {
          sideTitle.textContent = 'History';
          const seen = [...new Set(history)].map((u) => [u === START_PAGE ? 'Aya\u2019s Web Corner' : u === GAMES_PAGE ? 'Aya\u2019s Arcade' : u.replace(/^.*\//, '') || u, u]);
          sideList.append(h('li', { class: 'nwn-side-folder' }, '\u{1F4C5} Today'), ...seen.map(([l, u]) => h('li', null, linkTo(l, u))));
        }
      }

      // the Goggles Toolbar, like the search toolbars everyone had installed in 2001
      const gq = h('input', { type: 'text', 'aria-label': 'Search the web with Goggles', placeholder: 'Search the Web...' });
      const gogglesSearch = (q) => {
        const v = String(q || '').trim();
        if (!v) { gq.focus(); return; }
        window.open('https://www.google.com/search?q=' + encodeURIComponent(v), '_blank', 'noopener');
        setStatus('Goggles is searching the Web for "' + v + '"... (opened in a new tab)');
      };
      const gbar = h('form', { class: 'nwn-goggles', role: 'search', onsubmit: (e) => { e.preventDefault(); gogglesSearch(gq.value); } },
        h('span', { class: 'gg-logo', html: BI.goggles + '<b>Goggles</b>' }), gq,
        h('button', { type: 'submit' }, 'Search Web'),
        h('span', { class: 'gg-extra' }, '\u2605 PageRank: ', h('i', { class: 'gg-rank' }, h('i')), '  \u{1F6AB} 0 pop-ups blocked'));

      root.append(
        // IE5 layout: menu bar and button bar stacked, the spinning-e box beside both,
        // then the address bar on its own full-width row
        h('div', { class: 'nwn-top' },
          h('div', { class: 'nwn-band nwn-menuband' }, grip(), menubar('File', 'Edit', 'View', 'Favorites', 'Tools', 'Help')),
          h('div', { class: 'nwn-band nwn-toolbar' }, grip(),
            backBtn, fwdBtn, stopBtn, refreshBtn, homeBtn, h('span', { class: 'nwn-sep' }),
            searchBtn, favBtn, histBtn, h('span', { class: 'nwn-sep' }), mailBtn, printBtn),
          h('span', { class: 'nwn-throbber', 'aria-hidden': 'true', html: BI.ie })),
        h('div', { class: 'nwn-band nwn-addrbar' }, grip(),
          h('label', { class: 'nwn-addr' }, h('span', null, 'Address'),
            h('span', { class: 'nwn-addr-box' }, h('span', { class: 'nwn-st-ic', html: BI.page }), address, addrDrop), typed), goBtn),
        fav, gbar, h('div', { class: 'nwn-main' }, side, view), status);

      function absolute(url) {
        if (url === START_PAGE || /^(https?:\/\/)?(www\.)?(nogget|ayanne)\.net\/?$/i.test(url)) return START_PAGE;
        if (url === GAMES_PAGE || /^(https?:\/\/)?(www\.)?ayanne\.net\/(arcade|games)(\.html?)?$/i.test(url)) return GAMES_PAGE;
        try { return new URL(url, location.href).href; } catch (e) { return url; }
      }
      function isInternal(url) {
        if (absolute(url) === START_PAGE || absolute(url) === GAMES_PAGE) return true;
        try {
          const u = new URL(url, location.href);
          return u.origin === location.origin || (location.protocol === 'file:' && u.protocol === 'file:');
        } catch (e) { return false; }
      }
      function setTitle(t) {
        const win = root.closest('.win');
        const el = win && win.querySelector('.t-title');
        if (el) el.textContent = t + ' - Microsoft Internet Explorer';
      }
      function render(url) {
        root.classList.add('loading'); clearTimeout(root._spin);
        root._spin = setTimeout(() => root.classList.remove('loading'), 800);
        view.textContent = '';
        if (absolute(url) === START_PAGE) url = START_PAGE;
        if (absolute(url) === GAMES_PAGE) url = GAMES_PAGE;
        address.value = url === START_PAGE ? 'http://www.ayanne.net/' : absolute(url);
        if (![...typed.options].some((o) => o.value === address.value)) typed.append(h('option', { value: address.value }));
        backBtn.disabled = index <= 0;
        fwdBtn.disabled = index >= history.length - 1;
        if (url === START_PAGE) { view.append(homePage()); setTitle('Aya\u2019s Web Corner'); setStatus('Done'); return; }
        if (url === GAMES_PAGE) { address.value = 'http://www.ayanne.net/arcade.htm'; view.append(gamesPage()); setTitle('Aya\u2019s Arcade - Free Online Games!'); setStatus('Done'); return; }
        if (isInternal(url)) {
          setStatus('Opening page ' + address.value + '...');
          setTitle(address.value);
          const frame = h('iframe', { class: 'browser-frame', title: 'Web page', src: url });
          frame.addEventListener('load', () => {
            setStatus('Done');
            let doc = null;
            try { doc = frame.contentDocument; } catch (e) { /* other origin */ }
            if (!doc) return;
            if (doc.title) setTitle(doc.title);
            // the page inside gets the same classic scroll bars, always showing like IE5
            if (doc.head && !doc.getElementById('w98-scroll')) {
              doc.head.append(Object.assign(doc.createElement('style'), { id: 'w98-scroll', textContent: w98ScrollbarCSS('') + '\nhtml{overflow-y:scroll;}' }));
            }
          });
          view.append(frame);
          return;
        }
        // other sites block being shown inside a frame, so open them for real
        setTitle('Cannot display page');
        const link = h('a', { href: url, target: '_blank', rel: 'noopener' }, url);
        view.append(h('div', { class: 'start-page' },
          h('h2', null, 'This page opens in a new tab'),
          h('p', null, 'Most sites (like GitHub) do not allow being shown inside another page, so this one opens in a real browser tab:'),
          h('p', null, link)));
        setStatus('Done');
      }
      function go(url, typedIn) {
        if (typedIn && !isInternal(url)) {
          let full = url;
          if (!/^[a-z]+:/i.test(full)) full = /\s/.test(full) || !/\./.test(full) ? null : 'https://' + full;
          if (!full) { gogglesSearch(url); return; } // typed words, not an address: search for them
          window.open(full, '_blank', 'noopener');
          url = full;
        }
        history.splice(index + 1);
        history.push(url);
        index = history.length - 1;
        render(url);
      }

      // ---------- Aya's Arcade: a free-games page like the ones everyone had bookmarked ----------
      function gamesPage() {
        const page = h('div', { class: 'arc' });
        const screen = h('canvas', { class: 'arc-canvas', width: 320, height: 240, tabindex: '0', 'aria-label': 'Game screen' });
        const scoreEl = h('span', null, '0');
        const bestEl = h('span', null, '0');
        const help = h('p', { class: 'arc-help' });
        const titleEl = h('h2', null);
        let stop = null;
        const best = () => { try { return JSON.parse(localStorage.getItem('nogget-arcade') || '{}'); } catch (e) { return {}; } };
        function play(g) {
          if (stop) stop();
          titleEl.textContent = g.name;
          help.textContent = g.help;
          bestEl.textContent = best()[g.id] || 0;
          tiles.forEach((t) => t.classList.toggle('on', t.dataset.id === g.id));
          pad.hidden = !g.pad;
          stop = g.run(screen, (s) => {
            scoreEl.textContent = s;
            const b = best();
            if (s > (b[g.id] || 0)) { b[g.id] = s; bestEl.textContent = s; try { localStorage.setItem('nogget-arcade', JSON.stringify(b)); } catch (e) { /* ignore */ } }
          });
          screen.focus({ preventScroll: true });
        }
        // arrow buttons for phones and mouse players (they press the same keys)
        const padBtn = (key, label, cls) => {
          const b = h('button', { type: 'button', class: 'arc-pad-' + cls, 'aria-label': label }, { up: '\u25B2', down: '\u25BC', left: '\u25C0', right: '\u25B6' }[cls]);
          b.addEventListener('pointerdown', (e) => { e.preventDefault(); screen.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); screen.focus({ preventScroll: true }); });
          return b;
        };
        const pad = h('div', { class: 'arc-pad', hidden: true }, padBtn('ArrowUp', 'Up', 'up'), padBtn('ArrowLeft', 'Left', 'left'), padBtn('ArrowDown', 'Down', 'down'), padBtn('ArrowRight', 'Right', 'right'));
        const tiles = ARCADE.map((g) => {
          const t = h('button', { type: 'button', class: 'arc-tile', 'data-id': g.id, onclick: () => play(g) },
            h('span', { class: 'arc-ic', html: g.icon }), h('b', null, g.name), h('small', null, g.blurb));
          return t;
        });
        page.append(
          h('div', { class: 'arc-head' }, h('h1', null, '\u2605 Aya\u2019s Arcade \u2605'), h('p', null, 'FREE online games!! No download needed!!')),
          h('marquee', { class: 'arc-marquee', scrollamount: '5' }, 'NEW: Brick Bash! \u2022 Beat my high scores \u2022 Click a game to play \u2022 Bookmark this page (Ctrl+D) \u2022 Games load faster on 56K than you think'),
          h('div', { class: 'arc-tiles' }, ...tiles),
          h('div', { class: 'arc-stage' }, titleEl, screen,
            h('p', { class: 'arc-score' }, 'SCORE: ', scoreEl, '   HI-SCORE: ', bestEl), pad, help),
          h('p', { class: 'arc-foot' }, 'Games made by me in Notepad \u2022 Best viewed in Internet Explorer 5 at 800\u00d7600 \u2022 ',
            h('a', { href: '#', onclick: (e) => { e.preventDefault(); go(START_PAGE); } }, 'Back to my homepage')));
        // stop the game loop when you leave the page
        const watch = setInterval(() => { if (!page.isConnected) { if (stop) stop(); clearInterval(watch); } }, 500);
        setTimeout(() => play(ARCADE[0]), 0);
        return page;
      }

      // ---------- Aya's Web Corner: a personal homepage from around 2001 ----------
      // Text comes from the plain portfolio below the room, so there is one place to edit it.
      function homePage() {
        const txt = (sel, rootEl) => { const n = $(sel, rootEl); return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; };
        const link = (label, href) => {
          const ext = /^https?:/.test(href) && !isInternal(href);
          const a = h('a', { href, target: ext ? '_blank' : null, rel: ext ? 'noopener' : null }, label);
          if (!ext && !href.startsWith('#')) a.addEventListener('click', (e) => { e.preventDefault(); go(href); });
          a.addEventListener('mouseenter', () => setStatus(a.href));
          a.addEventListener('mouseleave', () => setStatus('Done'));
          return a;
        };
        const act = (label, fn) => h('a', { href: '#', onclick: (e) => { e.preventDefault(); fn(); } }, label);
        const page = h('div', { class: 'awc' });
        const jump = (id) => act(id[0].toUpperCase() + id.slice(1), () => { const t = page.querySelector('#awc-' + id); if (t) t.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'start' }); });
        const folder = '<svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 3h6l2 2h10v10H1z" fill="#f2c94c" stroke="#8a6a18"/><path d="M1 6h18v9H1z" fill="#ffe08a" stroke="#8a6a18"/></svg>';
        const navItem = (a) => h('li', null, h('span', { class: 'awc-folder', html: folder }), a);
        const goldfish = '<svg viewBox="0 0 120 90" role="img" aria-label="My goldfish, the real owner of this homepage"><defs><linearGradient id="awc-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a7a6a"/><stop offset="1" stop-color="#173a34"/></linearGradient></defs><rect width="120" height="90" fill="url(#awc-w)"/><path d="M8 90c2-20 8-30 4-50M18 90c-2-16 6-22 2-40M104 90c2-18-6-26-2-44" stroke="#2f8f3a" stroke-width="4" fill="none"/><ellipse cx="22" cy="86" rx="22" ry="8" fill="#8a7a60"/><ellipse cx="100" cy="88" rx="26" ry="7" fill="#6d604a"/><g transform="translate(62 44)"><path d="M-23 0l-17-12c4 8 4 16 0 24z" fill="#ff9a3a" opacity=".9"/><path d="M-12-12C-6-28 14-24 20-8Z" fill="#ffb060"/><path d="M-6 12C-2 25 12 25 15 10Z" fill="#ffb060"/><ellipse rx="26" ry="16" fill="#ff8a1f"/><path d="M2 3q-9 7-4 14q7-4 4-14Z" fill="#ffc080" opacity=".95"/><circle cx="14" cy="-3" r="4" fill="#fff"/><circle cx="15" cy="-3" r="2.2" fill="#111"/><path d="M-10-10q8 6 0 20" stroke="#e06a10" stroke-width="1.4" fill="none"/></g><g fill="none" stroke="#dff" stroke-width="1.2"><circle cx="92" cy="30" r="3"/><circle cx="96" cy="18" r="2"/><circle cx="90" cy="8" r="1.4"/></g></svg>';

        // projects: the featured one plus every card in the plain portfolio
        const thumbs = {
          'card-portfolio': '<svg viewBox="0 0 80 56"><rect width="80" height="56" fill="#c8d8ff"/><rect x="16" y="8" width="48" height="36" rx="4" fill="#d9d1bb" stroke="#8f876c"/><rect x="21" y="12" width="38" height="26" rx="2" fill="#2a6ee0"/><rect x="21" y="34" width="38" height="4" fill="#2457c5"/><path d="M30 44h20l4 6H26z" fill="#b7ae92"/></svg>',
          'card-nogget': '<svg viewBox="0 0 80 56"><rect width="80" height="56" fill="#ffe0f0"/><path d="M28 12h24l-3 38H31z" fill="#f3d9b8" stroke="#a8691f"/><rect x="26" y="9" width="28" height="5" rx="2" fill="#ff9ad5"/><path d="M44 9l6-8" stroke="#ff5c9a" stroke-width="3"/><g fill="#4a2c1a"><circle cx="35" cy="44" r="2.4"/><circle cx="41" cy="45" r="2.4"/><circle cx="47" cy="44" r="2.4"/><circle cx="38" cy="39" r="2.4"/><circle cx="44" cy="39" r="2.4"/></g></svg>',
        };
        const projects = [{
          id: 'cougar', title: 'Cougar Electric Mobile App', isNew: true,
          meta: 'Senior project \u00b7 React Native / Expo \u00b7 2026\u201327',
          desc: 'A dispatch app for an electrical contractor. I built the technician map customers use to find nearby electricians, and the estimate and work forms electricians fill out on site.',
          img: 'assets/cougar/map-web.png',
          links: [['Case study', CONFIG.caseStudy], ['Map demo', CONFIG.caseStudy + '#demo'], ['Team repo', CONFIG.teamRepo]],
        }];
        $$('#projects .pf-project').forEach((card) => {
          const linkRow = $$('.pf-facts tr', card).find((tr) => /links/i.test(txt('th', tr)));
          const anchors = linkRow ? $$('a', linkRow).filter((a) => !a.hasAttribute('download')) : [];
          const img = $('figure img', card);
          projects.push({
            id: card.id, title: txt('h3', card), meta: txt('.meta', card),
            desc: txt(':scope > p:not(.meta)', card),
            img: img ? img.getAttribute('src') : null,
            links: anchors.map((a) => [a.textContent.trim(), a.getAttribute('href')]),
            note: anchors.length ? '' : (linkRow ? txt('td', linkRow) : ''),
          });
        });
        const projectRows = projects.map((p) => h('div', { class: 'awc-proj' },
          h('div', { class: 'awc-thumb', html: p.img ? '' : (thumbs[p.id] || thumbs['card-portfolio']) }, p.img ? h('img', { src: p.img, alt: '', loading: 'lazy' }) : null),
          h('div', null,
            h('h3', null, p.links[0] ? link(p.title, p.links[0][1]) : p.title, p.isNew ? h('img', { class: 'awc-new', src: 'assets/gif/new.gif', alt: 'New!' }) : null),
            h('p', { class: 'awc-meta' }, p.meta),
            h('p', null, p.desc),
            p.links.length
              ? h('p', { class: 'awc-src' }, 'Links: ', ...p.links.flatMap(([l, href], i) => [i ? ' | ' : null, link(l, href)]))
              : (p.note ? h('p', { class: 'awc-src' }, p.note) : null))));

        const skills = $$('#skills .skills > div').map((d) => h('tr', null, h('th', null, txt('dt', d)), h('td', null, txt('dd', d))));
        const hits = String(13370 + Math.floor((Date.now() / 3.6e6) % 9000)).padStart(7, '0');

        page.append(
          // banner
          h('div', { class: 'awc-banner' },
            h('span', { class: 'awc-fish', html: '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M16 20 2 8c2 8 2 16 0 24z" fill="#ffb060"/><path d="M22 12C25 1 38-1 45 11Z" fill="#ffb060"/><path d="M26 28c2 8 10 9 14 3Z" fill="#ffb060"/><ellipse cx="34" cy="20" rx="22" ry="13" fill="#ff8a1f"/><path d="M33 21q-7 5-3 10q5-2 3-10Z" fill="#ffc080" opacity=".95"/><circle cx="46" cy="17" r="3.2" fill="#fff"/><circle cx="47" cy="17" r="1.8" fill="#111"/></svg>' }),
            h('h1', null, 'Aya\u2019s Web Corner'),
            h('p', null, 'Computer Science \u2022 Sacramento State')),
          h('marquee', { class: 'awc-marquee', scrollamount: '4' }, '\u2605 Welcome to my homepage on the World Wide Web! \u2605 Graduating Spring 2027 and looking for internships and new-grad roles \u2605 NEW: the Cougar Electric case study is up! \u2605 Sign my guestbook \u2605 Thanks for stopping by :) \u2605'),
          h('div', { class: 'awc-cols' },
            // sidebar
            h('aside', { class: 'awc-side' },
              h('div', { class: 'awc-photo', html: goldfish }),
              h('h2', null, 'Ayanne'),
              h('p', null, 'Computer Science', h('br'), 'Sacramento State'),
              h('p', { class: 'awc-grad' }, h('span', { 'aria-hidden': 'true' }, '\u{1F393}'), ' Graduation:', h('br'), 'Spring 2027'),
              h('hr'),
              h('ul', { class: 'awc-nav' },
                navItem(jump('about')), navItem(jump('projects')), navItem(jump('skills')),
                navItem(act('Games!', () => go(GAMES_PAGE)))),
              h('hr'),
              h('p', { class: 'awc-online' }, h('i'), ' Aya is ', h('b', null, 'online')),
              h('img', { src: 'assets/gif/mail.gif', alt: '', class: 'awc-gif' }), h('br'),
              act('E-mail me!', () => openContact())),
            // main column
            h('main', { class: 'awc-main' },
              // a rotating 468x60 banner ad, the way every free host had one
              h('a', { href: '#', class: 'awc-ad', 'aria-label': 'Banner: Ayanne is looking for internships. Click to send a message.', onclick: (e) => { e.preventDefault(); openContact(); } },
                h('span', { class: 'awc-ad-track', 'aria-hidden': 'true' },
                  h('span', null, '\u2605 NOW HIRING? \u2605 Ayanne graduates Spring 2027 \u2014 ', h('u', null, 'CLICK HERE!')),
                  h('span', null, '\u26A1 Try the Cougar Electric map demo \u00bb'),
                  h('span', null, '\u{1F41F} You are visitor #', hits.replace(/^0+/, ''), '! You WIN... a portfolio!'),
                  h('span', null, '\u2605 NOW HIRING? \u2605 Ayanne graduates Spring 2027 \u2014 ', h('u', null, 'CLICK HERE!')))),
              h('h2', { class: 'awc-h', id: 'awc-projects' }, 'Selected Projects'),
              ...projectRows,
              h('h2', { class: 'awc-h', id: 'awc-about' }, 'About me'),
              h('p', { class: 'awc-p' }, txt('#intro .headline')),
              h('p', { class: 'awc-p' }, txt('#about .pf-panel-body p')),
              h('h2', { class: 'awc-h', id: 'awc-skills' }, 'Skills'),
              h('table', { class: 'awc-skills' }, h('tbody', null, ...skills)),
              // search the web from here too
              h('form', { class: 'awc-search', role: 'search', onsubmit: (e) => { e.preventDefault(); gogglesSearch(e.target.q.value); } },
                h('span', { class: 'gg-logo big', html: BI.goggles + '<b>Goggles</b>' }),
                h('input', { name: 'q', type: 'text', 'aria-label': 'Search the web with Goggles' }),
                h('button', { type: 'submit' }, 'Goggles Search'),
                h('button', { type: 'button', onclick: () => go(CONFIG.caseStudy) }, 'I\u2019m Feeling Nostalgic')),
              h('div', { class: 'awc-construction' }, h('span', null, '\u26A0 This page is ALWAYS under construction \u26A0')),
              h('div', { class: 'awc-foot' },
                h('div', { class: 'awc-counter', 'aria-label': `${Number(hits)} visitors` }, h('span', null, 'Visitors:'), ...hits.split('').map((d) => h('b', null, d))),
                h('p', { class: 'awc-ring' }, '\u00ab ', act('prev', () => go(CONFIG.pairplayDemo)), ' | ', h('b', null, 'Sac State CS Webring'), ' | ', act('random', () => go(CONFIG.caseStudy)), ' | ', link('next', CONFIG.github), ' \u00bb'),
                h('p', null, 'Built with HTML, CSS & JavaScript (and Notepad) \u00b7 Best viewed at 800\u00d7600 in Internet Explorer 5', h('br'),
                  link('Plain portfolio', '#recruiter'), ' | ', act('Back to room', () => leave()), ' | ', link('GitHub', CONFIG.github), ' | ', link('LinkedIn', CONFIG.linkedin)),
                h('p', { class: 'awc-copy' }, '\u00a9 1998\u20132026 Aya \u00b7 Last updated: ', new Date(document.lastModified || Date.now()).toLocaleDateString())))));
        return page;
      }

      backBtn.addEventListener('click', () => { if (index > 0) { index -= 1; render(history[index]); } });
      fwdBtn.addEventListener('click', () => { if (index < history.length - 1) { index += 1; render(history[index]); } });
      homeBtn.addEventListener('click', () => go(START_PAGE));
      refreshBtn.addEventListener('click', () => render(history[index] || START_PAGE));
      stopBtn.addEventListener('click', () => { clearTimeout(root._spin); root.classList.remove('loading'); setStatus('Done'); });
      favBtn.addEventListener('click', () => showSide('fav'));
      histBtn.addEventListener('click', () => showSide('history'));
      mailBtn.addEventListener('click', () => openContact());
      printBtn.addEventListener('click', () => { Sound.play('error'); setStatus('No printer installed. (The printer is in the den, and it\u2019s out of ink.)'); });
      addrDrop.addEventListener('click', () => { address.focus(); address.select(); });
      searchBtn.addEventListener('click', () => { gq.focus(); gq.select(); });
      goBtn.addEventListener('click', () => go(address.value.trim() || START_PAGE, true));
      address.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(address.value.trim() || START_PAGE, true); });

      root.navigate = (url) => go(url);
      return root;
    }

    // ---------- contact ----------
    function openContact() {
      WM.open('contact', {
        title: 'New Message', icon: 'mail', w: 520, h: 420,
        build: () => {
          const subject = h('input', { type: 'text', value: 'Hi Ayanne' });
          const message = h('textarea', { placeholder: 'Write your message here. Send opens your email app.' });
          const send = () => {
            const url = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(subject.value) + '&body=' + encodeURIComponent(message.value);
            window.location.href = url;
          };
          const frag = document.createDocumentFragment();
          frag.append(h('div', { class: 'toolbar' },
            h('button', { type: 'button', class: 'tb-btn', onclick: send }, icon('mail'), 'Send')));
          $('.toolbar svg', frag)?.setAttribute('style', 'width:20px;height:20px');
          frag.append(h('div', { class: 'mail' },
            h('label', null, 'To:', h('div', { class: 'to-line' }, h('a', { href: 'mailto:' + CONFIG.email }, CONFIG.email))),
            h('label', null, 'Subject:', subject),
            message,
            h('div', { class: 'mail-links' },
              h('a', { href: CONFIG.github, target: '_blank', rel: 'noopener' }, 'GitHub'),
              h('a', { href: CONFIG.linkedin, target: '_blank', rel: 'noopener' }, 'LinkedIn'),
              h('a', { href: '#contact' }, 'Contact info (plain portfolio)'))));
          return frag;
        },
      });
    }

    // ---------- plain text notepad (for small fake files) ----------
    function notepadText(id, title, text) {
      WM.open(id, {
        title: title + ' - Notepad', icon: 'notepad', w: 460, h: 300,
        build: () => {
          const frag = document.createDocumentFragment();
          frag.append(menubar('File', 'Edit', 'Format', 'View', 'Help'), h('div', { class: 'scroll' }, h('div', { class: 'notepad' }, text)));
          return frag;
        },
      });
    }

    // ---------- My Computer ----------
    function openMyComputer() {
      explorer('mycomputer', 'My Computer', 'computer', {
        path: 'My Computer',
        tasks: [
          { title: 'System Tasks', items: [
            { label: 'View system information', run: openSystemProps },
            { label: 'Add or remove programs', run: openAddRemove },
            { label: 'Change a setting', run: openControlPanel },
          ] },
          OTHER_PLACES(),
          { title: 'Details', text: 'My projects are in the Projects folder. The featured one is Cougar Electric.' },
        ],
        files: [
          { label: 'Projects', icon: 'projects', note: 'start here', open: openProjects },
          { label: 'My Documents', icon: 'docs', open: openDocuments },
          { label: 'Local Disk (C:)', icon: 'drive', open: openDriveC },
          { label: 'DVD/CD-ROM (D:)', icon: 'cd', open: openCD },
          { label: 'Control Panel', icon: 'control', open: openControlPanel },
          { label: 'github.com/nogget', icon: 'code', href: CONFIG.github },
        ],
      });
    }
    function openDriveC() {
      explorer('drivec', 'Local Disk (C:)', 'drive', {
        path: 'C:\\',
        tasks: [OTHER_PLACES()],
        files: [
          { label: 'Documents and Settings', icon: 'folder', open: openDocuments },
          { label: 'Projects', icon: 'projects', open: openProjects },
          { label: 'Program Files', icon: 'folder', open: openAddRemove },
          { label: 'WINDOWS', icon: 'folder', open: () => dialog('C:\\WINDOWS', 'warn', 'These files are hidden.\n\nThis folder contains files that keep your system working properly. You should not modify its contents.\n\n(It\u2019s a portfolio. There\u2019s nothing in here, I promise.)') },
          { label: 'AUTOEXEC.BAT', icon: 'notepad', open: () => notepadText('autoexec', 'AUTOEXEC.BAT',
            '@ECHO OFF\nREM runs every time this portfolio boots\nSET NAME=Ayanne\nSET SCHOOL=Sacramento State\nSET MAJOR=Computer Science\nSET GRAD=Spring 2027\nSET FOCUS=software;web_mobile;security;it;anything_computer\nPATH C:\\PROJECTS\\COUGAR;C:\\COFFEE\nWIN') },
        ],
      });
    }
    // D: is the tower's real DVD/CD-ROM drive: it shows whatever disc is in the room's drive
    // (see the CD section near the end of this file) and plays it through the CD Player.
    function openCD() {
      const cd = hooks.cd;
      if (!cd) return;
      const disc = cd.current();
      if (WM.has('cd')) WM.close('cd');
      if (!disc) {
        explorer('cd', 'DVD/CD-ROM (D:)', 'cd', {
          w: 560, h: 340, path: 'D:\\',
          tasks: [
            { title: 'Insert a disc', items: cd.discs().map((d) => ({ label: `${d.kind}: ${d.label}`, run: () => cd.insert(d.id).then(openCD) })) },
            { title: 'Drive D:', text: 'No disc in the drive. Insert it above, or click the CD on the desk in the room.' },
            OTHER_PLACES(),
          ],
          files: [],
        });
        return;
      }
      explorer('cd', `${disc.label} (D:)`, 'cd', {
        w: 560, h: 360, path: 'D:\\',
        tasks: [
          { title: 'Music Tasks', items: [
            { label: 'Play all', run: () => cd.playTrack(0) },
            { label: 'Pause or resume', run: () => cd.toggle() },
            { label: 'Eject', run: () => { WM.close('cd'); cd.eject(); } },
          ] },
          { title: 'Details', text: `${disc.kind}, ${disc.tracks.length} tracks. Original music, written as code and played live by your browser.` },
          OTHER_PLACES(),
        ],
        files: disc.tracks.map((t, i) => ({ label: `${String(i + 1).padStart(2, '0')} ${t.title}.cda`, note: cd.length(t), icon: 'cd', open: () => cd.playTrack(i) })),
      });
    }

    // ---------- Control Panel ----------
    function openControlPanel() {
      explorer('control', 'Control Panel', 'control', {
        path: 'Control Panel',
        tasks: [
          { title: 'Control Panel', text: 'Pick something to change. Customize settings are saved in this browser.' },
          OTHER_PLACES(),
        ],
        files: [
          { label: 'Customize', icon: 'control', open: openCustomize },
          { label: 'Display', icon: 'display', open: openDisplayProps },
          { label: 'System', icon: 'computer', open: openSystemProps },
          { label: 'Add or Remove Programs', icon: 'addremove', open: openAddRemove },
          { label: 'Date and Time', icon: 'clock', open: openDateTime },
          { label: 'Accessibility Options', icon: 'access', open: openAccess },
          { label: 'User Accounts', icon: 'docs', open: () => dialog('User Accounts', 'info', `There is one account on this computer: "${CONFIG.username}".\n\nPassword hint: look at the monitor.`) },
        ],
      });
    }

    const WALLPAPERS = [
      { id: 'hills', label: 'Rolling Hills (default)' },
      { id: 'teal', label: 'Classic Teal' },
      { id: 'sunset', label: 'Sacramento Sunset' },
      { id: 'night', label: 'Night Sky' },
    ];
    let wallpaper = 'hills';
    function setWallpaper(id) {
      if (!WALLPAPERS.some((w) => w.id === id)) id = 'hills';
      wallpaper = id;
      if (Settings.get('wallpaper') !== id) Settings.set({ wallpaper: id });
      WALLPAPERS.forEach((w) => desktop.classList.remove('wall-' + w.id));
      if (id !== 'hills') desktop.classList.add('wall-' + id);
    }
    function openDisplayProps() {
      WM.open('display', {
        title: 'Display Properties', icon: 'display', w: 400, h: 470,
        build: (id) => {
          let picked = wallpaper;
          const preview = h('div', { class: 'dp-screen' });
          const paint = () => { preview.className = 'dp-screen desktop-mini wall-' + picked; };
          const list = h('div', { class: 'dp-list', role: 'radiogroup', 'aria-label': 'Wallpaper' });
          WALLPAPERS.forEach((w) => {
            const input = h('input', { type: 'radio', name: 'wallpaper', value: w.id });
            input.checked = w.id === picked;
            input.addEventListener('change', () => { picked = w.id; paint(); });
            list.append(h('label', null, input, ' ', w.label));
          });
          paint();
          const btn = (label, run) => h('button', { type: 'button', class: 'xp-btn', onclick: run }, label);
          return h('div', { class: 'panel' },
            h('div', { class: 'tabs', 'aria-hidden': 'true' }, h('span', null, 'Themes'), h('span', { class: 'on' }, 'Desktop'), h('span', null, 'Screen Saver'), h('span', null, 'Settings')),
            h('div', { class: 'tab-body' },
              h('div', { class: 'dp-monitor' }, preview, h('i')),
              h('p', { class: 'small-label' }, 'Background:'),
              list),
            h('div', { class: 'dialog-actions right' },
              btn('OK', () => { setWallpaper(picked); WM.close(id); }),
              btn('Cancel', () => WM.close(id)),
              btn('Apply', () => setWallpaper(picked))));
        },
      });
    }
    function openSystemProps() {
      WM.open('sysprops', {
        title: 'System Properties', icon: 'computer', w: 430, h: 470,
        build: (id) => h('div', { class: 'panel' },
          h('div', { class: 'tabs', 'aria-hidden': 'true' }, h('span', { class: 'on' }, 'General'), h('span', null, 'Computer Name'), h('span', null, 'Hardware'), h('span', null, 'Advanced')),
          h('div', { class: 'tab-body sysprops' },
            h('div', { class: 'sp-art' }, icon('computer')),
            h('dl', null,
              h('dt', null, 'System:'),
              h('dd', null, 'Nogget XP', h('br'), 'Portfolio Edition', h('br'), 'Version 2026, Service Pack 1'),
              h('dt', null, 'Registered to:'),
              h('dd', null, `${CONFIG.name} (${CONFIG.userName})`, h('br'), 'Computer Science, Sacramento State', h('br'), 'Expected graduation: Spring 2027'),
              h('dt', null, 'Computer:'),
              h('dd', null, 'Front-end: React Native, TypeScript', h('br'), 'Open to: software, security, IT, and more', h('br'), 'Pentium-ish III, 733 MHz', h('br'), '128 MB of RAM, 1 iced coffee'))),
          h('div', { class: 'dialog-actions right' },
            h('button', { type: 'button', class: 'xp-btn', onclick: () => WM.close(id) }, 'OK'),
            h('button', { type: 'button', class: 'xp-btn', onclick: () => WM.close(id) }, 'Cancel'))),
      });
    }
    function openAddRemove() {
      // the "installed programs" are the tools from the skills section
      const rows = $$('#skills .skills > div').map((row) => ({ name: $('dt', row).textContent.trim(), detail: $('dd', row).textContent.trim() }));
      const excuses = [
        'Cougar Electric depends on this. Removing it would break the map.',
        'You can\u2019t remove this. I use it every week.',
        'Access is denied. This one stays.',
        'Are you sure? (That was rhetorical. The answer is no.)',
      ];
      WM.open('addremove', {
        title: 'Add or Remove Programs', icon: 'addremove', w: 560, h: 420,
        build: () => {
          const list = h('div', { class: 'ar-list' });
          rows.forEach((r, i) => {
            list.append(h('div', { class: 'ar-row' },
              icon('addremove'),
              h('div', null, h('b', null, r.name), h('small', null, r.detail)),
              h('button', { type: 'button', class: 'xp-btn', onclick: () => dialog('Add or Remove Programs', 'warn', `Remove "${r.name}"?\n\n${excuses[i % excuses.length]}`) }, 'Remove')));
          });
          return h('div', { class: 'addremove' },
            h('div', { class: 'ar-side', 'aria-hidden': 'true' }, h('span', { class: 'on' }, 'Change or Remove Programs'), h('span', null, 'Add New Programs')),
            h('div', { class: 'ar-main' }, h('p', { class: 'small-label' }, 'Currently installed programs (tools I\u2019ve actually used):'), list));
        },
      });
    }
    function openDateTime() {
      WM.open('datetime', {
        title: 'Date/Time Properties', icon: 'clock', w: 520, h: 560,
        build: (id) => buildDateTime(() => WM.close(id)),
      });
    }

    // ---------- Customize: everything here is saved in this browser ----------
    function openCustomize() {
      WM.open('customize', {
        title: 'Customize', icon: 'control', w: 420, h: 470,
        build: (id) => {
          const cur = Settings.all();
          const check = (key, label, hint, value) => {
            const input = h('input', { type: 'checkbox' });
            input.checked = value !== undefined ? value : !!cur[key];
            return { input, row: h('label', { class: 'cz-row' }, input, h('span', null, h('b', null, label), h('small', null, hint))) };
          };
          const wp = h('select', { class: 'cz-select', 'aria-label': 'Wallpaper' }, ...WALLPAPERS.map((w) => h('option', { value: w.id }, w.label)));
          wp.value = wallpaper;
          const sound = check(null, 'Sound effects', 'Clicks, dings and the startup sound.', !Sound.muted);
          const crt = check('crt', 'CRT effects', 'Scanlines, flicker and glass reflections on the monitor.');
          const amb = check('ambience', 'Room ambience', 'Film grain, drifting dust and moonlight behind the clouds.');
          const c24 = check('clock24', '24-hour clock', 'For the taskbar clock and Date/Time.');
          const trails = check('trails', 'Mouse pointer trails', 'The classic one. You know you want it.');
          const tod = h('select', { class: 'cz-select', 'aria-label': 'Room lighting' }, ...[['night', 'Night'], ['auto', 'Automatic (your local time)'], ['day', 'Day'], ['dusk', 'Dusk']].map(([v, l]) => h('option', { value: v }, l)));
          tod.value = cur.tod || 'night';
          const applyAll = () => {
            setWallpaper(wp.value);
            if (sound.input.checked === Sound.muted) Sound.toggle();
            Settings.set({ crt: crt.input.checked, ambience: amb.input.checked, clock24: c24.input.checked, trails: trails.input.checked, wallpaper: wp.value, tod: tod.value });
          };
          const btn = (label, run) => h('button', { type: 'button', class: 'xp-btn', onclick: run }, label);
          return h('div', { class: 'panel' },
            h('div', { class: 'tabs', 'aria-hidden': 'true' }, h('span', { class: 'on' }, 'Customize')),
            h('div', { class: 'tab-body customize' },
              h('label', { class: 'cz-wp' }, h('b', null, 'Wallpaper'), wp),
              h('label', { class: 'cz-wp' }, h('b', null, 'Room lighting'), tod),
              sound.row, crt.row, amb.row, c24.row, trails.row,
              h('button', { type: 'button', class: 'cz-reset', onclick: () => {
                const d = Settings.DEFAULTS;
                wp.value = d.wallpaper; crt.input.checked = d.crt; amb.input.checked = d.ambience;
                c24.input.checked = d.clock24; trails.input.checked = d.trails; sound.input.checked = true; tod.value = d.tod;
              } }, 'Restore defaults')),
            h('div', { class: 'dialog-actions right' },
              btn('OK', () => { applyAll(); WM.close(id); }),
              btn('Cancel', () => WM.close(id)),
              btn('Apply', applyAll)));
        },
      });
    }
    function openAccess() {
      dialog('Accessibility Options', 'access', 'Prefer plain text? The plain portfolio is a normal HTML page with exactly the same content and no animation.', [
        { label: 'Open plain portfolio', run: () => exitToRecruiter('#recruiter') },
        { label: 'Cancel' },
      ]);
    }

    // ---------- progress dialog (XP file-copy style) ----------
    let progressCount = 0;
    function progressDialog(title, label, steps, onDone, iconName) {
      const id = 'progress-' + (++progressCount);
      const a = { w: desktop.clientWidth, h: desktop.clientHeight };
      const stepMs = isReduced() ? 120 : 650;
      let cancelled = false;
      WM.open(id, {
        title, icon: iconName || 'docs', w: 400, h: 210, x: Math.max(8, a.w / 2 - 200), y: Math.max(8, a.h / 2 - 140),
        onClose: () => { cancelled = true; },
        build: () => {
          const fill = h('i');
          const now = h('p', { class: 'pg-now' }, steps[0] || '');
          const left = h('p', { class: 'pg-left' }, 'Calculating time remaining...');
          const anim = h('div', { class: 'pg-anim', 'aria-hidden': 'true' }, icon(iconName || 'docs'), h('span', { class: 'pg-fly' }, icon('notepad')), icon('folder'));
          const cancel = h('button', { type: 'button', class: 'xp-btn', onclick: () => WM.close(id) }, 'Cancel');
          steps.forEach((step, i) => later(() => {
            if (cancelled) return;
            now.textContent = step;
            fill.style.width = Math.round(((i + 1) / steps.length) * 100) + '%';
            const secs = (steps.length - i - 1) * Math.round(stepMs / 100) / 10;
            const n = Math.max(1, Math.round(secs));
            left.textContent = secs > 0 ? `About ${n} second${n === 1 ? '' : 's'} remaining` : 'Almost done...';
          }, stepMs * i + 80));
          later(() => { if (cancelled) return; WM.close(id); if (onDone) onDone(); }, stepMs * steps.length + 300);
          return h('div', { class: 'progress-box' }, anim, h('p', null, label), now, h('div', { class: 'xp-progress', role: 'progressbar', 'aria-label': label }, fill), h('div', { class: 'pg-foot' }, left, cancel));
        },
      });
      const rec = WM.get(id);
      if (rec) rec.el.classList.remove('maximized');
    }

    // ---------- Run... ----------
    const runHistory = [];
    function openRun() {
      const a = { w: desktop.clientWidth, h: desktop.clientHeight };
      WM.open('run', {
        title: 'Run', icon: 'run', w: 400, h: 210, x: 10, y: Math.max(8, a.h - 260),
        build: (id) => {
          const list = h('datalist', { id: 'run-history' });
          runHistory.forEach((c) => list.append(h('option', { value: c })));
          const input = h('input', { type: 'text', list: 'run-history', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Open', placeholder: 'try: help' });
          const go = () => {
            const value = input.value.trim();
            if (!value) return;
            if (!runHistory.includes(value)) runHistory.unshift(value);
            if (runCommand(value)) WM.close(id);
            else input.select();
          };
          input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
          setTimeout(() => input.focus(), 40);
          return h('div', { class: 'run-box' },
            h('div', { class: 'dialog-body' }, icon('run'), h('p', { style: 'margin:0' }, 'Type the name of a program, folder, document, or Internet resource, and Nogget XP will open it for you.')),
            h('label', { class: 'run-line' }, h('span', null, 'Open:'), input, list),
            h('div', { class: 'dialog-actions right' },
              h('button', { type: 'button', class: 'xp-btn', onclick: go }, 'OK'),
              h('button', { type: 'button', class: 'xp-btn', onclick: () => WM.close(id) }, 'Cancel'),
              h('button', { type: 'button', class: 'xp-btn', onclick: () => { WM.close(id); openMyComputer(); } }, 'Browse...')));
        },
      });
      const rec = WM.get('run');
      if (rec) rec.el.classList.remove('maximized');
    }

    // Run box + Command Prompt commands. Returns true if something opened.
    function runCommand(raw, quiet) {
      const cmd = raw.trim().toLowerCase().replace(/\.exe$/, '').replace(/\s+/g, ' ');
      const open = (url) => { window.open(url, '_blank', 'noopener'); return true; };
      const table = {
        'help': () => dialog('Run: help', 'info', 'Some things you can type here:\n\nwhoami, resume, projects, cougar, github, linkedin, email, winmine, calc, im, notepad, iexplore, control, cmd, defrag\n\nThere are a few secret ones too.'),
        'whoami': () => dialog('whoami', 'info', `${CONFIG.username}\n\n${CONFIG.name}: Computer Science student at Sacramento State (Spring 2027). I build front-end features for mobile and web apps and I'm open to internships and new-grad roles in any computer-related field.`),
        'resume': openResume, 'winword': openResume, 'wordpad': openResume,
        'projects': openProjects,
        'cougar': () => openBrowser(CONFIG.caseStudy), 'casestudy': () => openBrowser(CONFIG.caseStudy), 'case study': () => openBrowser(CONFIG.caseStudy),
        'github': () => open(CONFIG.github),
        'linkedin': () => open(CONFIG.linkedin),
        'email': openContact, 'mail': openContact, 'outlook': openContact, 'msimn': openContact, 'contact': openContact,
        'winmine': openMines, 'minesweeper': openMines, 'mines': openMines,
        'calc': openCalc, 'calculator': openCalc,
        'im': openIM, 'chat': openIM, 'messenger': openIM, 'instant message': openIM,
        'notepad': openWelcome, 'welcome': openWelcome,
        'iexplore': () => openBrowser(), 'ie': () => openBrowser(), 'internet': () => openBrowser(), 'browser': () => openBrowser(),
        'control': openControlPanel, 'control panel': openControlPanel, 'desk.cpl': openDisplayProps, 'sysdm.cpl': openSystemProps, 'appwiz.cpl': openAddRemove, 'timedate.cpl': openDateTime,
        'explorer': openMyComputer, 'my computer': openMyComputer, 'mycomputer': openMyComputer,
        'mydocs': openDocuments, 'my documents': openDocuments,
        'cmd': openCmd, 'command': openCmd,
        'recycle': openRecycle, 'recycle bin': openRecycle,
        'nugget': () => Helper.show('intro'),
        'clippy': () => Helper.say('Clippy? Never heard of him. I\u2019m Nugget, and I\u2019m crispier.'),
        'konami': () => hooks.konami && hooks.konami(), 'party': () => hooks.konami && hooks.konami(),
        'defrag': () => progressDialog('Disk Defragmenter', 'Defragmenting Local Disk (C:)', [
          'Moving case_study.htm to the front of the disk...', 'Sorting projects by how proud I am of them...', 'Stacking Minesweeper high scores...', 'Compacting free space...',
        ], () => dialog('Disk Defragmenter', 'info', 'Defragmentation is complete for: Local Disk (C:)\n\nYour portfolio is 0% fragmented. Everything important is one click away.'), 'drive'),
        'calc': () => dialog('Calculator', 'info', 'Calculator is busy. Try the estimate form in my case study instead: it adds line items and tax, and the tests check that it rounds right.', [
          { label: 'Open it', run: () => openBrowser(CONFIG.caseStudy + '#form-demo') }, { label: 'OK' }]),
        'shutdown': turnOffDialog, 'shutdown -s': turnOff, 'shutdown /s': turnOff, 'shutdown -r': restart, 'shutdown /r': restart,
        'logoff': logOff, 'log off': logOff,
        'bsod': blueScreen, 'crash': blueScreen,
        'plain': () => exitToRecruiter('#recruiter'), 'recruiter': () => exitToRecruiter('#recruiter'), 'html': () => exitToRecruiter('#recruiter'),
        'hire aya': hireMe, 'sudo hire aya': hireMe, 'hire': hireMe, 'sudo hire ayanne': hireMe, 'hire ayanne': hireMe,
        'password': () => dialog('password', 'info', 'The password is on the sticky note on the monitor.\n\nSecurity through Post-it. Please don\u2019t tell my cryptography professor.'),
        'sudo': () => dialog('sudo', 'warn', `${CONFIG.username} is not in the sudoers file. This incident will be reported.\n\n(Try "sudo hire aya".)`),
      };
      const denied = ['format c:', 'format c', 'rm -rf /', 'rm -rf', 'del system32', 'deltree c:\\windows', 'del c:\\windows\\system32', 'rmdir /s c:\\windows'];
      if (denied.includes(cmd)) { dialog('Access denied', 'error', 'Access is denied.\n\nNice try :)'); return true; }
      if (table[cmd]) { table[cmd](); return true; }
      if (/^(https?:\/\/|www\.)/.test(cmd) || /\.(com|io|org|edu|net|dev)(\/|$)/.test(cmd)) {
        open(/^https?:\/\//.test(raw.trim()) ? raw.trim() : 'https://' + raw.trim());
        return true;
      }
      if (!quiet) dialog(raw.trim(), 'error', `Nogget XP cannot find '${raw.trim()}'. Make sure you typed the name correctly, and then try again.\n\nType "help" to see what works.`);
      return false;
    }
    function hireMe() {
      dialog('sudo hire aya', 'info', 'Permission granted.\n\nNext step: send me an email. I\u2019m looking for internships and new-grad roles in any computer-related field: software, web and mobile, security, IT, and more.', [
        { label: 'Email her', run: openContact }, { label: 'Read the case study first', run: () => openBrowser(CONFIG.caseStudy) },
      ]);
    }

    // ---------- Command Prompt ----------
    function openCmd() {
      WM.open('cmd', {
        title: 'Command Prompt', icon: 'cmd', w: 580, h: 360,
        build: () => {
          const out = h('div', { class: 'cmd-out' });
          const input = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Command' });
          const promptText = 'C:\\Documents and Settings\\Aya>';
          const line = h('label', { class: 'cmd-line' }, h('span', null, promptText), input);
          const box = h('div', { class: 'cmd' }, out, line);
          const print = (text) => { out.append(text + '\n'); box.scrollTop = box.scrollHeight; };
          const aboutText = () => (($('#about p') || {}).textContent || '').trim();
          print('Nogget XP [Version 2026.12]\n(C) Copyright 1999-2026 Bun Bytes.\n\nType "help" for a list of commands.\n');
          const CMDS = {
            help: () => print('DIR      list files\nTYPE     show a file, e.g. "type about_me.txt"\nWHOAMI   who is logged in\nVER      show the version\nCLS      clear the screen\nEXIT     close this window\n\nAnything you can type in Start > Run also works here.'),
            dir: () => print(' Volume in drive C is PORTFOLIO\n Directory of C:\\Documents and Settings\\Aya\n\n12/07/2026  04:20 PM    <DIR>          Projects\n12/07/2026  04:20 PM             1,337 about_me.txt\n12/07/2026  04:20 PM             2,048 resume.doc\n12/07/2026  04:20 PM            38,458 case_study.htm\n12/07/2026  04:20 PM                42 password.txt\n               4 File(s)\n               1 Dir(s)   plenty of free space'),
            whoami: () => print(`portfolio\\${CONFIG.username}`),
            ver: () => print('\nNogget XP [Version 2026.12]\n'),
            cls: () => { out.textContent = ''; },
            exit: () => WM.close('cmd'),
          };
          const TYPE = {
            'about_me.txt': () => print(aboutText()),
            'password.txt': () => print('nice try. (it\u2019s on the sticky note)'),
            'resume.doc': () => { print('Opening resume.doc...'); openResume(); },
            'case_study.htm': () => { print('Opening case_study.htm...'); openBrowser(CONFIG.caseStudy); },
          };
          input.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            const raw = input.value; input.value = '';
            print(promptText + raw);
            const value = raw.trim(); const lower = value.toLowerCase();
            if (!value) return;
            const [word, ...rest] = lower.split(/\s+/);
            if (CMDS[word]) { CMDS[word](); return; }
            if (word === 'type' || word === 'cat') {
              const file = rest.join(' ');
              if (TYPE[file]) TYPE[file](); else print('The system cannot find the file specified.');
              return;
            }
            if (word === 'echo') { print(value.slice(5)); return; }
            if (word === 'cd') { print('Access is denied. You can look around, but you live here now.'); return; }
            if (word === 'ping') { print(`Pinging ${rest[0] || 'localhost'}... Reply: time=1ms. Still here!`); return; }
            // anything the Run box knows works here too
            if (runCommand(value, true)) { print(`Opening ${value}...`); return; }
            print(`'${value}' is not recognized as an internal or external command,\noperable program or batch file.`);
          });
          box.addEventListener('click', () => input.focus());
          setTimeout(() => input.focus(), 40);
          return box;
        },
      });
    }
    // ---------- recycle bin ----------
    const TRASH = [
      { label: 'portfolio_v1_FINAL_final2.html', icon: 'html' },
      { label: 'skill_progress_bars.css', icon: 'notepad', note: '"Java: 90%" lol' },
      { label: 'cs137-p2.zip', icon: 'docs' },
      { label: 'a.out', icon: 'notepad' },
      { label: 'generic_bio_v3.txt', icon: 'notepad', note: '"passionate innovator"' },
      { label: 'resume_password.txt', icon: 'notepad', note: 'oops', peek: 'Resume.doc password: hornet\n\n(go Hornets! don’t forget it AGAIN)' },
    ];
    let binEmptied = false;
    function openRecycle() {
      explorer('recycle', 'Recycle Bin', 'bin', {
        w: 620, h: 380, path: 'Recycle Bin',
        tasks: [
          { title: 'Recycle Bin Tasks', items: [
            { label: 'Empty the Recycle Bin', run: confirmEmpty },
            { label: 'Restore all items', run: () => dialog('Restore', 'info', 'Those files were deleted for a reason. A portfolio with skill progress bars and a buzzword bio? No thank you.') },
          ] },
          OTHER_PLACES(),
        ],
        files: binEmptied ? [] : TRASH.map((t) => Object.assign({}, t, {
          open: () => (t.peek
            ? dialog(t.label + ' - Notepad', 'info', 'This file is in the Recycle Bin, but you can still peek:\n\n' + t.peek, [{ label: 'Open Resume.doc', run: openResume }, { label: 'OK' }])
            : dialog(t.label, 'info', 'This file is in the Recycle Bin. To open it, restore it first. (Please don\u2019t.)')),
        })),
      });
    }
    function confirmEmpty() {
      dialog('Confirm Multiple File Delete', 'warn', `Are you sure you want to permanently delete these ${TRASH.length} items?`, [
        { label: 'Yes', run: () => { WM.close('recycle'); progressDialog('Deleting...', 'Deleting files from Recycle Bin', TRASH.map((t) => t.label), blueScreen, 'bin'); } },
        { label: 'No' },
      ]);
    }

    // small XP message box
    let dialogCount = 0;
    function dialog(title, iconName, text, buttons) {
      const id = 'dialog-' + (++dialogCount);
      const a = { w: desktop.clientWidth, h: desktop.clientHeight };
      Sound.play(iconName === 'error' ? 'error' : 'ding');
      WM.open(id, {
        title, icon: iconName, w: 390, h: 150 + Math.ceil(String(text).length / 48) * 18, x: Math.max(8, a.w / 2 - 195), y: Math.max(8, a.h / 2 - 130),
        build: () => {
          const actions = h('div', { class: 'dialog-actions' });
          (buttons || [{ label: 'OK' }]).forEach((b, i) => {
            const btn = h('button', { type: 'button', class: 'xp-btn' }, b.label);
            btn.addEventListener('click', () => { WM.close(id); if (b.run) b.run(); });
            actions.append(btn);
            if (i === 0) setTimeout(() => btn.focus(), 30);
          });
          const msg = typeof text === 'string' ? h('p', { style: 'margin:0;white-space:pre-line' }, text) : text;
          const box = h('div', { style: 'background:#ece9d8;flex:1;display:flex;flex-direction:column;justify-content:space-between' }, h('div', { class: 'dialog-body' }, icon(iconName), msg), actions);
          return box;
        },
      });
      const rec = WM.get(id);
      if (rec) rec.el.classList.remove('maximized');
    }

    // ---------- Calculator: the old standard calculator ----------
    function openCalc() {
      WM.open('calc', { title: 'Calculator', icon: 'calc', w: 290, h: 262, build: () => buildCalc() });
      const rec = WM.get('calc');
      if (rec) { rec.el.classList.remove('maximized'); setTimeout(() => $('.calc', rec.el)?.focus(), 30); }
    }
    function buildCalc() {
      let shown = '0';        // what the display shows
      let acc = null;         // the number waiting for an operator
      let op = null;          // pending operator
      let fresh = true;       // the next digit starts a new number
      let memory = 0;
      let errored = false;
      const display = h('div', { class: 'calc-display', role: 'status', 'aria-live': 'polite' }, '0.');
      const memBox = h('div', { class: 'calc-mem', 'aria-label': 'Memory' });
      const fmt = (n) => {
        if (!Number.isFinite(n)) return null;
        let t = String(parseFloat(n.toPrecision(14)));
        if (/e/.test(t)) t = n.toExponential(9).replace(/\.?0+e/, 'e');
        return t;
      };
      const show = () => { display.textContent = errored ? shown : (shown.includes('.') || /e/.test(shown) ? shown : shown + '.'); memBox.textContent = memory !== 0 ? 'M' : ''; };
      const fail = (msg) => { errored = true; shown = msg; acc = null; op = null; fresh = true; Sound.play('error'); };
      const value = () => parseFloat(shown);
      const compute = (a, b, o) => o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? (b === 0 ? NaN : a / b) : b;
      const setResult = (n, divByZero) => {
        const t = fmt(n);
        if (t === null) { fail(divByZero ? 'Cannot divide by zero.' : 'Invalid input for function.'); return; }
        shown = t;
      };
      function press(k) {
        if (errored && k !== 'C' && k !== 'CE') return;
        if (/^\d$/.test(k)) {
          if (fresh || shown === '0') { shown = k; fresh = false; } else if (shown.replace(/[-.]/g, '').length < 16) shown += k;
        } else if (k === '.') {
          if (fresh) { shown = '0.'; fresh = false; } else if (!shown.includes('.')) shown += '.';
        } else if (k === 'BS') {
          if (!fresh) { shown = shown.length > 1 && !(shown.length === 2 && shown[0] === '-') ? shown.slice(0, -1) : '0'; }
        } else if (k === 'CE') { shown = '0'; fresh = true; errored = false; }
        else if (k === 'C') { shown = '0'; acc = null; op = null; fresh = true; errored = false; }
        else if ('+-*/'.includes(k)) {
          if (op && !fresh) { const b = value(); setResult(compute(acc, b, op), op === '/' && b === 0); }
          if (!errored) { acc = value(); op = k; fresh = true; }
        } else if (k === '=') {
          if (op !== null) { const b = value(); setResult(compute(acc, b, op), op === '/' && b === 0); op = null; acc = null; }
          fresh = true;
        } else if (k === '+/-') { if (shown !== '0') shown = shown.startsWith('-') ? shown.slice(1) : '-' + shown; }
        else if (k === 'sqrt') { const v = value(); if (v < 0) fail('Invalid input for function.'); else { setResult(Math.sqrt(v)); fresh = true; } }
        else if (k === '%') { setResult(acc === null ? 0 : (acc * value()) / 100); fresh = true; }
        else if (k === '1/x') { const v = value(); if (v === 0) fail('Cannot divide by zero.'); else { setResult(1 / v); fresh = true; } }
        else if (k === 'MC') memory = 0;
        else if (k === 'MR') { setResult(memory); fresh = true; }
        else if (k === 'MS') { memory = value(); fresh = true; }
        else if (k === 'M+') { memory += value(); fresh = true; }
        show();
      }
      const btn = (label, key, cls) => h('button', { type: 'button', class: 'calc-btn ' + (cls || ''), 'data-key': key, 'aria-label': label === '*' ? 'times' : label }, label);
      const top = h('div', { class: 'calc-top' }, memBox, btn('Backspace', 'BS', 'red wide'), btn('CE', 'CE', 'red wide'), btn('C', 'C', 'red wide'));
      const rows = [
        [['MC', 'MC', 'red'], ['7', '7'], ['8', '8'], ['9', '9'], ['/', '/', 'red'], ['sqrt', 'sqrt']],
        [['MR', 'MR', 'red'], ['4', '4'], ['5', '5'], ['6', '6'], ['*', '*', 'red'], ['%', '%']],
        [['MS', 'MS', 'red'], ['1', '1'], ['2', '2'], ['3', '3'], ['-', '-', 'red'], ['1/x', '1/x']],
        [['M+', 'M+', 'red'], ['0', '0'], ['+/-', '+/-'], ['.', '.'], ['+', '+', 'red'], ['=', '=', 'red']],
      ];
      const grid = h('div', { class: 'calc-grid' }, rows.flat().map(([l, k, c]) => btn(l, k, c)));
      const root = h('div', { class: 'calc', tabindex: '0', 'aria-label': 'Calculator. You can type numbers and + - * / = with the keyboard.' },
        menubar('Edit', 'View', 'Help'), h('div', { class: 'calc-body' }, display, top, grid));
      root.addEventListener('click', (e) => { const b = e.target.closest('[data-key]'); if (b) { press(b.dataset.key); root.focus(); } });
      root.addEventListener('keydown', (e) => {
        const map = { Enter: '=', '=': '=', Backspace: 'BS', Escape: 'C', Delete: 'CE', '@': 'sqrt', r: '1/x', ',': '.' };
        const k = map[e.key] || (/^[\d.+\-*/%]$/.test(e.key) ? e.key : null);
        if (k) { e.preventDefault(); press(k); }
      });
      show();
      return root;
    }

    // ---------- Instant Message: chat with Ayanne's (pretend) screen name ----------
    const IM_ME = 'Visitor';
    const IM_BUDDY = 'nogget01';
    let imState = null;
    function openIM() {
      WM.open('im', {
        title: `${IM_ME} : ${IM_BUDDY} - Instant Message`, icon: 'im', w: 520, h: 420,
        build: () => buildIM(),
        onClose: () => { if (imState) imState.timers.forEach(clearTimeout); imState = null; },
      });
      const rec = WM.get('im');
      if (rec) setTimeout(() => $('.im-input', rec.el)?.focus(), 30);
    }
    function buildIM() {
      const st = imState = { timers: [], warn: 0, style: { b: false, i: false, u: false }, theme: 0, said: 0 };
      const later = (fn, ms) => st.timers.push(setTimeout(fn, ms));
      const warnLabel = h('span', { class: 'im-warn' }, `${IM_BUDDY}'s Warning Level: 0%`);
      const log = h('div', { class: 'im-log', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversation' });
      const typing = h('div', { class: 'im-typing', 'aria-hidden': 'true' });
      const input = h('div', { class: 'im-input', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Type a message. Enter sends.', spellcheck: 'true' });

      // a message line; text only (never HTML), links made into real anchors
      function line(who, text, style) {
        const row = h('p', { class: 'im-line' }, h('b', { class: who === IM_ME ? 'im-me' : 'im-them' }, who + ':'), ' ');
        const body = h('span', { class: 'im-text' });
        if (style) { if (style.b) body.style.fontWeight = 'bold'; if (style.i) body.style.fontStyle = 'italic'; if (style.u) body.style.textDecoration = 'underline'; }
        text.split(/(https?:\/\/\S+)/).forEach((part) => {
          if (/^https?:\/\//.test(part)) body.append(h('a', { href: part, target: '_blank', rel: 'noopener' }, part));
          else if (part) body.append(part);
        });
        row.append(body);
        log.append(row);
        log.scrollTop = log.scrollHeight;
      }
      const REPLIES = [
        [/\b(hi+|hey+|hello|yo|sup|hiya)\b/, ['hiii :) welcome to my page!!', 'heyyy! did you find the fish tank yet']],
        [/a\s*\/\s*s\s*\/\s*l|\basl\b/, ['lol. cs student / sacramento. that\'s all u get :P']],
        [/resume|cv|password/, ['my Resume.doc is password protected... i wrote the password down and threw it away. check the Recycle Bin ;)']],
        [/cougar|map|senior|case/, ['cougar electric is my senior project!! i built the technician map + the on-site work forms. the case study has a little demo you can play with: ' + new URL(CONFIG.caseStudy, location.href).href]],
        [/project|work|built|portfolio/, ['ooh check the Projects folder on the desktop. cougar electric is the big one, then pairplay, the greener davis game, and a 2-factor login server']],
        [/school|college|class|major|grad/, ['computer science at sac state, graduating spring 2027. go hornets!! \u{1F41D}']],
        [/hire|job|intern|work with|position|role|recruit/, ['YES i\'m looking for internships + new-grad roles. software, web/mobile, security, IT... anything computer-y. email me: ' + CONFIG.email]],
        [/email|contact|reach|linkedin/, ['email: ' + CONFIG.email + '  or linkedin: ' + CONFIG.linkedin]],
        [/github|code|repo/, ['my github is ' + CONFIG.github + ' :)']],
        [/skill|language|stack|know/, ['typescript, javascript, python, c++, react native, firebase... and AutoCAD from my internship lol']],
        [/calc|math/, ['there\'s a calculator in Start > Accessories if u need one. i only use it for tip math']],
        [/game|mine|bored/, ['play minesweeper!! my best time is a secret']],
        [/brb|bye|gtg|g2g|cya|ttyl/, ['ok ttyl!! :) thanks for visiting']],
        [/lol|haha|lmao|rofl/, ['hehe', 'lol :P']],
        [/\?$/, ['hmm good question. try asking about my projects, school, my resume, or how to reach me']],
      ];
      const IDLE = ['brb my mom needs the phone line', '...sorry the dial-up dropped lol', 'k', 'omg wait what', 'lol ok but have u seen my lava lamp'];
      function reply(text) {
        const t = text.toLowerCase();
        const hit = REPLIES.find(([re]) => re.test(t));
        const pool = hit ? hit[1] : IDLE;
        return pool[st.said++ % pool.length];
      }
      function buddySays(text, delay) {
        typing.textContent = `${IM_BUDDY} is typing...`;
        later(() => { typing.textContent = ''; line(IM_BUDDY, text); Sound.play('imIn'); }, delay);
      }
      function send() {
        const text = input.textContent.replace(/\s+/g, ' ').trim();
        if (!text) return;
        line(IM_ME, text.slice(0, 500), st.style);
        Sound.play('imOut');
        input.textContent = '';
        buddySays(reply(text), 900 + Math.min(2400, text.length * 40));
      }
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
      // paste as plain text only
      input.addEventListener('paste', (e) => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text'); document.execCommand('insertText', false, t); });

      const insert = (t) => { input.focus(); document.execCommand('insertText', false, t); };
      const fmtBtn = (label, key, extra) => {
        const b = h('button', { type: 'button', class: 'im-fmt', 'aria-pressed': 'false', title: extra }, label);
        b.addEventListener('click', () => { st.style[key] = !st.style[key]; b.setAttribute('aria-pressed', String(st.style[key])); input.style[{ b: 'fontWeight', i: 'fontStyle', u: 'textDecoration' }[key]] = st.style[key] ? ({ b: 'bold', i: 'italic', u: 'underline' }[key]) : ''; input.focus(); });
        return b;
      };
      const toolbar = h('div', { class: 'im-toolbar' },
        h('button', { type: 'button', class: 'im-fmt', title: 'Smaller text', onclick: () => { input.style.fontSize = '11px'; } }, h('small', null, 'A')),
        h('button', { type: 'button', class: 'im-fmt', title: 'Normal text', onclick: () => { input.style.fontSize = ''; } }, 'A'),
        h('button', { type: 'button', class: 'im-fmt', title: 'Bigger text', onclick: () => { input.style.fontSize = '17px'; } }, h('big', null, 'A')),
        h('span', { class: 'im-sep' }),
        fmtBtn(h('b', null, 'B'), 'b', 'Bold'), fmtBtn(h('i', null, 'I'), 'i', 'Italic'), fmtBtn(h('u', null, 'U'), 'u', 'Underline'),
        h('span', { class: 'im-sep' }),
        h('button', { type: 'button', class: 'im-fmt im-link', title: 'Insert link', onclick: () => insert(' ' + CONFIG.github + ' ') }, 'link'),
        h('button', { type: 'button', class: 'im-fmt', title: 'Insert smiley', 'aria-label': 'Insert smiley', onclick: () => insert(' :) ') }, '☺'),
        h('button', { type: 'button', class: 'im-fmt', title: 'Insert fish', 'aria-label': 'Insert fish', onclick: () => insert(' ><> ') }, '><>'));

      const bigBtn = (iconName, label, onclick, disabled) => h('button', { type: 'button', class: 'im-big', onclick, disabled: disabled || null }, icon(iconName), h('span', null, label));
      const themes = ['', 'im-theme-sky', 'im-theme-stars', 'im-theme-fish'];
      const actions = h('div', { class: 'im-actions' },
        bigBtn('imWarn', 'Warn', () => {
          if (st.warn >= 100) return;
          st.warn = Math.min(100, st.warn + 10);
          warnLabel.textContent = `${IM_BUDDY}'s Warning Level: ${st.warn}%`;
          Sound.play('error');
          buddySays(st.warn >= 100 ? 'ok rude. 100%?? i\'m telling my little brother' : 'hey!! what did i do :(', 700);
        }),
        bigBtn('imBlock', 'Block', () => dialog('Block', 'info', `You can't block ${IM_BUDDY}.\n\n${IM_BUDDY} IS the portfolio. :P`)),
        h('span', { class: 'im-sep tall' }),
        bigBtn('imExpr', 'Expressions', () => { st.theme = (st.theme + 1) % themes.length; log.className = 'im-log ' + themes[st.theme]; }),
        bigBtn('mine', 'Games', () => openMines()),
        bigBtn('imVideo', 'Video', null, true),
        bigBtn('imTalk', 'Talk', null, true),
        h('span', { class: 'im-spacer' }),
        h('button', { type: 'button', class: 'im-send', onclick: send }, icon('imSend'), h('span', null, h('u', null, 'S'), 'end'), h('i', { class: 'im-meter', 'aria-hidden': 'true' })));

      const root = h('div', { class: 'im' },
        h('div', { class: 'menubar im-menubar', 'aria-hidden': 'true' }, h('span', null, 'File'), h('span', null, 'Edit'), h('span', null, 'Insert'), h('span', null, 'People'), warnLabel),
        h('div', { class: 'im-top' }, h('div', { class: 'im-buddyicon them', html: ICON.imFish }), log),
        h('div', { class: 'im-bottom' }, h('div', { class: 'im-buddyicon me', html: ICON.imCat }),
          h('div', { class: 'im-compose' }, toolbar, input, typing)),
        actions);

      // she says hi first
      later(() => buddySays('hey!! thanks for stopping by my page :)', 600), 400);
      later(() => { if (log.children.length < 2) buddySays('ask me anything: projects, school, my resume, how to reach me...', 1400); }, 2600);
      return root;
    }

    // ---------- minesweeper ----------
    function openMines() {
      WM.open('mines', {
        title: 'Minesweeper', icon: 'mine', w: 290, h: 400,
        build: () => buildMines(),
        onClose: () => { if (minesTimer) clearInterval(minesTimer); },
      });
      const rec = WM.get('mines');
      if (rec) rec.el.classList.remove('maximized');
    }
    let minesTimer = null;
    function buildMines() {
      const SIZE = 9, MINES = 10;
      let cells, mined, opened, flagged, started, over, seconds;
      const counter = h('div', { class: 'lcd', 'aria-label': 'Mines left' });
      const timer = h('div', { class: 'lcd', 'aria-label': 'Seconds' });
      const face = h('button', { type: 'button', class: 'smiley', 'aria-label': 'New game' }, '🙂');
      const grid = h('div', { class: 'grid', role: 'grid', style: `grid-template-columns: repeat(${SIZE}, 24px)` });
      const wrap = h('div', { class: 'mines-wrap' },
        h('div', { class: 'mines' }, h('div', { class: 'mines-head' }, counter, face, timer), grid),
        h('p', null, 'Right-click or long-press to flag.'));
      const pad = (n) => String(Math.max(0, Math.min(999, n))).padStart(3, '0');
      const idx = (r, c) => r * SIZE + c;
      const around = (i) => {
        const r = Math.floor(i / SIZE), c = i % SIZE, out = [];
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const rr = r + dr, cc = c + dc;
          if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) out.push(idx(rr, cc));
        }
        return out;
      };
      function reset() {
        if (minesTimer) clearInterval(minesTimer);
        mined = new Set(); opened = new Set(); flagged = new Set(); started = false; over = false; seconds = 0;
        face.textContent = '🙂'; counter.textContent = pad(MINES); timer.textContent = pad(0);
        grid.textContent = '';
        cells = [];
        for (let i = 0; i < SIZE * SIZE; i++) {
          const cell = h('button', { type: 'button', class: 'cell', 'aria-label': 'Hidden square' });
          let press = null;
          cell.addEventListener('click', () => reveal(i));
          cell.addEventListener('contextmenu', (e) => { e.preventDefault(); flag(i); });
          cell.addEventListener('pointerdown', (e) => {
            if (!over) face.textContent = '😮';
            if (e.pointerType !== 'mouse') press = setTimeout(() => { press = 'flagged'; flag(i); }, 450);
          });
          const up = () => { if (!over) face.textContent = '🙂'; if (press && press !== 'flagged') clearTimeout(press); };
          cell.addEventListener('pointerup', (e) => { if (press === 'flagged') { e.preventDefault(); cell.dataset.skip = '1'; } up(); press = null; });
          cell.addEventListener('pointerleave', () => { if (press && press !== 'flagged') clearTimeout(press); press = null; });
          cells.push(cell);
          grid.append(cell);
        }
      }
      function placeMines(safe) {
        const keepClear = new Set([safe, ...around(safe)]);
        while (mined.size < MINES) {
          const i = Math.floor(Math.random() * SIZE * SIZE);
          if (!keepClear.has(i)) mined.add(i);
        }
      }
      function flag(i) {
        if (over || opened.has(i)) return;
        if (flagged.has(i)) { flagged.delete(i); cells[i].textContent = ''; cells[i].setAttribute('aria-label', 'Hidden square'); }
        else { flagged.add(i); cells[i].textContent = '🚩'; cells[i].setAttribute('aria-label', 'Flagged'); }
        counter.textContent = pad(MINES - flagged.size);
      }
      function reveal(i) {
        if (cells[i].dataset.skip) { delete cells[i].dataset.skip; return; }
        if (over || flagged.has(i) || opened.has(i)) return;
        if (!started) {
          started = true; placeMines(i);
          minesTimer = setInterval(() => { seconds += 1; timer.textContent = pad(seconds); }, 1000);
        }
        if (mined.has(i)) { lose(i); return; }
        const stack = [i];
        while (stack.length) {
          const j = stack.pop();
          if (opened.has(j) || flagged.has(j)) continue;
          opened.add(j);
          const n = around(j).filter((k) => mined.has(k)).length;
          const cell = cells[j];
          cell.classList.add('open');
          cell.textContent = n || '';
          if (n) cell.classList.add('n' + n);
          cell.setAttribute('aria-label', n ? n + ' mines nearby' : 'Empty');
          if (n === 0) around(j).forEach((k) => { if (!opened.has(k)) stack.push(k); });
        }
        if (opened.size === SIZE * SIZE - MINES) win();
      }
      function lose(i) {
        over = true; clearInterval(minesTimer); face.textContent = '😵';
        mined.forEach((m) => { cells[m].classList.add('open'); cells[m].textContent = '💣'; });
        cells[i].classList.add('boom');
        Sound.play('boom');
      }
      function win() {
        over = true; clearInterval(minesTimer); face.textContent = '😎';
        mined.forEach((m) => { cells[m].textContent = '🚩'; });
        counter.textContent = pad(0);
        Sound.play('tada');
        Helper.say(`You cleared Minesweeper in ${seconds} seconds! That's more focus than most people give a portfolio.`);
      }
      face.addEventListener('click', reset);
      reset();
      return wrap;
    }

    // ---------- secret file (Konami) ----------
    let secretAdded = false;
    function addSecret() {
      if (secretAdded) return;
      secretAdded = true;
      addDesktopIcon({ id: 'secret', label: 'secret.txt', icon: 'notepad', open: openSecret });
    }
    function openSecret() {
      WM.open('secret', {
        title: 'secret.txt - Notepad', icon: 'notepad', w: 460, h: 300,
        build: () => {
          const pre = h('div', { class: 'notepad' });
          const bug = h('a', { href: CONFIG.caseStudy + '#bug-markers' }, 'the marker bug write-up');
          bug.addEventListener('click', (e) => { e.preventDefault(); openBrowser(CONFIG.caseStudy + '#bug-markers'); });
          pre.append(
            'You found the secret file!\n\n',
            'Not many people try the Konami code on a portfolio.\n',
            'Your prize: a night sky wallpaper, and a link to the part\n',
            "of the case study I'm proudest of:\n\n  > ", bug, '\n\n',
            'Press the code again to switch the sky back.\n');
          const frag = document.createDocumentFragment();
          frag.append(menubar('File', 'Edit', 'Format', 'View', 'Help'), h('div', { class: 'scroll' }, pre));
          return frag;
        },
      });
    }

    // ---------- start menu ----------
    function smItem(iconName, label, sub, run, href) {
      const content = [icon(iconName), h('span', null, h('b', null, label), sub ? h('small', null, sub) : null)];
      const node = href
        ? h('a', { class: 'sm-item', role: 'menuitem', href, target: href.startsWith('http') ? '_blank' : null, rel: href.startsWith('http') ? 'noopener' : null }, ...content)
        : h('button', { type: 'button', class: 'sm-item', role: 'menuitem' }, ...content);
      node.addEventListener('click', () => { closeStart(); if (run) run(); });
      return node;
    }
    const allPrograms = h('div', { class: 'all-programs', hidden: true, role: 'menu', 'aria-label': 'All Programs' },
      smItem('ie', 'Internet Explorer', null, () => openBrowser()),
      smItem('mail', 'Contact (E-mail)', null, openContact),
      smItem('html', 'Cougar Electric case study', null, () => openBrowser(CONFIG.caseStudy)),
      smItem('resume', 'Resume', null, openResume),
      h('div', { class: 'sm-sep' }),
      smItem('mine', 'Games \u25B8 Minesweeper', null, openMines),
      smItem('notepad', 'Accessories \u25B8 Notepad', null, openWelcome),
      smItem('calc', 'Accessories \u25B8 Calculator', null, openCalc),
      smItem('im', 'Programs ▸ Instant Message', null, openIM),
      smItem('cmd', 'Accessories \u25B8 Command Prompt', null, openCmd),
      smItem('help', 'Nugget the helper', null, () => Helper.show('intro')),
      h('div', { class: 'sm-sep' }),
      smItem('star', 'Plain Portfolio', null, null, '#recruiter'));
    const allBtn = h('button', { type: 'button', class: 'sm-item', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, 'All Programs');
    allBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      allPrograms.hidden = !allPrograms.hidden;
      allBtn.setAttribute('aria-expanded', String(!allPrograms.hidden));
    });
    allBtn.addEventListener('mouseenter', () => { allPrograms.hidden = false; allBtn.setAttribute('aria-expanded', 'true'); });

    const avatarBox = h('div', { class: 'av', html: AVATAR });
    startMenu.append(
      h('div', { class: 'sm-head' }, avatarBox, CONFIG.userName),
      h('div', { class: 'sm-cols' },
        h('div', { class: 'sm-left' },
          smItem('ie', 'Internet', 'Internet Explorer', () => openBrowser()),
          smItem('mail', 'E-mail', 'Contact me', openContact),
          h('div', { class: 'sm-sep' }),
          smItem('html', 'Cougar Electric', 'Featured case study', () => openBrowser(CONFIG.caseStudy)),
          smItem('resume', 'Resume', 'Experience and skills', openResume),
          smItem('mine', 'Minesweeper', null, openMines),
          smItem('im', 'Instant Message', 'Chat with ' + IM_BUDDY, openIM),
          smItem('notepad', 'Welcome.txt', 'Start here', openWelcome),
          h('div', { class: 'sm-all' }, h('div', { class: 'sm-sep' }), allBtn, allPrograms)),
        h('div', { class: 'sm-right' },
          smItem('docs', 'My Documents', null, openDocuments),
          smItem('projects', 'My Projects', null, openProjects),
          smItem('computer', 'My Computer', null, openMyComputer),
          h('div', { class: 'sm-sep' }),
          smItem('control', 'Control Panel', null, openControlPanel),
          smItem('star', 'Plain Portfolio', null, null, '#recruiter'),
          smItem('code', 'GitHub', null, null, CONFIG.github),
          smItem('briefcase', 'LinkedIn', null, null, CONFIG.linkedin),
          h('div', { class: 'sm-sep' }),
          smItem('help', 'Help and Support', null, () => Helper.show('intro')),
          smItem('run', 'Run...', null, openRun),
          smItem('room', 'Back to the room', null, () => leave()))),
      h('div', { class: 'sm-foot' },
        h('button', { type: 'button', onclick: () => { closeStart(); logOffDialog(); } }, pwrSquare('logoff'), 'Log Off'),
        h('button', { type: 'button', onclick: () => { closeStart(); turnOffDialog(); } }, pwrSquare('off'), 'Turn Off Computer')));

    function openStart() {
      Sound.play('click');
      startMenu.hidden = false;
      startBtn.setAttribute('aria-expanded', 'true');
      allPrograms.hidden = true;
      const first = $('.sm-item', startMenu);
      if (first) first.focus({ preventScroll: true });
    }
    function closeStart() {
      startMenu.hidden = true;
      allPrograms.hidden = true;
      startBtn.setAttribute('aria-expanded', 'false');
    }
    startBtn.addEventListener('click', (e) => { e.stopPropagation(); if (startMenu.hidden) openStart(); else closeStart(); });
    desktop.addEventListener('pointerdown', (e) => {
      if (!startMenu.hidden && !e.target.closest('.start-menu, .start-btn')) closeStart();
    });

    // ---------- power ----------
    // XP: the screen behind the Log Off / Turn Off box slowly drains to grey
    let powerOverlay = null;
    function closePowerDialog(keepGrey) {
      if (!powerOverlay) return false;
      powerOverlay.remove();
      powerOverlay = null;
      if (!keepGrey) Object.values(screens).forEach((s) => s.classList.remove('greyed'));
      return true;
    }
    function powerDialog(title, choices) {
      closePowerDialog();
      closeStart();
      const behind = screens[state];
      if (behind) behind.classList.add('greyed');
      const overlay = h('div', { class: 'turnoff', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
      const buttons = choices.map((c) => {
        const b = h('button', { type: 'button', class: 'pw-choice' }, pwrSquare(c.kind), h('span', { class: 'pw-label' }, c.label));
        b.addEventListener('click', () => {
          if (c.keepGrey) {
            // leave the screen grey for a beat, like XP did while it got going
            closePowerDialog(true);
            later(c.run, isReduced() ? 0 : 500);
          } else {
            closePowerDialog();
            c.run();
          }
        });
        return b;
      });
      const cancel = h('button', { type: 'button', class: 'xp-btn' }, 'Cancel');
      cancel.addEventListener('click', () => closePowerDialog());
      overlay.append(h('div', { class: 'turnoff-box' },
        h('div', { class: 'turnoff-head' }, h('span', null, title), h('span', { class: 'turnoff-logo', html: ICON.start })),
        h('div', { class: 'turnoff-mid' }, buttons),
        h('div', { class: 'turnoff-foot' }, cancel)));
      // keep Tab inside the box
      overlay.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return;
        const items = [...buttons, cancel];
        const i = items.indexOf(document.activeElement);
        e.preventDefault();
        items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
      });
      osRoot.append(overlay);
      powerOverlay = overlay;
      setTimeout(() => (buttons[1] || cancel).focus(), 20);
    }
    function turnOffDialog() {
      powerDialog('Turn off computer', [
        { kind: 'standby', label: 'Stand By', run: () => leave() },
        { kind: 'off', label: 'Turn Off', run: () => turnOff(), keepGrey: true },
        { kind: 'restart', label: 'Restart', run: () => restart(), keepGrey: true },
      ]);
    }
    function logOffDialog() {
      powerDialog('Log Off Nogget XP', [
        { kind: 'switch', label: 'Switch User', run: () => switchUser(), keepGrey: true },
        { kind: 'logoff', label: 'Log Off', run: () => logOff(), keepGrey: true },
      ]);
    }
    // Switch User: back to the welcome screen, but your windows stay open
    function switchUser() {
      closeStart();
      Helper.hide();
      showLogin();
    }
    // Log Off: "Logging off..." -> "Saving your settings..." -> welcome screen, windows closed
    function logOff() {
      if (state === 'desktop') Sound.play('logoff');
      clearTimers();
      closeStart();
      Helper.hide();
      WM.closeAll();
      firstDesktop = true;
      show('login');
      loginError.hidden = true;
      if (isReduced()) { showLogin(); return; }
      setLoginPhase('status', 'Logging off...');
      later(() => setLoginPhase('status', 'Saving your settings...'), 1100);
      later(showLogin, 2300);
    }
    // the blue "shutting down" screen, then black, then the CRT picture collapses to a dot
    function powerDown(steps, then) {
      const fromDesktop = state === 'desktop';
      Sound.play('shutdown');
      clearTimers();
      WM.closeAll();
      Helper.hide();
      closeStart();
      firstDesktop = true;
      show('shutdown');
      shutdown.classList.remove('safe');
      const msg = $('.shut-msg', shutdown);
      const lines = fromDesktop ? ['Logging off...', 'Saving your settings...', ...steps] : steps;
      msg.textContent = lines[0];
      if (isReduced()) { later(then, 300); return; }
      lines.slice(1).forEach((line, i) => later(() => { msg.textContent = line; }, 1000 * (i + 1)));
      later(then, 1000 * lines.length + 200);
    }
    function turnOff() {
      const finish = () => {
        osRoot.classList.remove('crt-off');
        shutdown.classList.remove('safe');
        state = 'off';
        leave(true);
        setRoomScreen('off');
      };
      powerDown(['Nogget XP is shutting down...'], () => {
        if (isReduced()) { finish(); return; }
        shutdown.classList.add('safe');
        later(() => osRoot.classList.add('crt-off'), 1800);
        later(finish, 2500);
      });
    }
    // the power button on the tower: a hard switch. Off cuts everything at once (no
    // shutdown screens); on brings the monitor back to standby, and the next click boots it
    function pressPower() {
      if (room.dataset.screen === 'off') {
        Sound.play('click');
        later(() => { if (room.dataset.screen === 'off') { setRoomScreen('standby'); Sound.play('startup'); } }, isReduced() ? 0 : 500);
        return true;
      }
      Sound.play('click');
      clearTimers();
      WM.closeAll();
      Helper.hide();
      closeStart();
      firstDesktop = true;
      state = 'off';
      if (!osRoot.hidden) leave(true);
      setRoomScreen('off');
      return false;
    }
    function restart() {
      powerDown(['Nogget XP is restarting...'], () => {
        shutdown.classList.add('safe', 'blank');
        later(() => { shutdown.classList.remove('safe', 'blank'); startBoot(); }, isReduced() ? 0 : 900);
      });
    }

    // ---------- blue screen ----------
    function blueScreen() {
      clearTimers();
      binEmptied = true;
      const binIcon = $('.icon[data-id="recycle"] svg', iconsBox);
      if (binIcon) binIcon.outerHTML = ICON.binEmpty;
      Helper.hide();
      bsod.textContent = '';
      Sound.play('error');
      [
        'A problem has been detected and Nogget XP has been shut down to prevent damage to your portfolio.',
        'RECYCLE_BIN_TOO_EMPTY',
        'If this is the first time you have seen this stop error screen, congratulations: you emptied the Recycle Bin. Someone has to.',
        'Technical information:',
        '*** STOP: 0x0000AYA0 (0x00000190, 0xC0FFEE00, 0x00000000, 0x2027SPRG)',
        '***   portfolio.sys - Address F00DB0BA base at 0xCAFE0000, DateStamp 2026-12-07',
        'Press any key or click to restart your computer.',
      ].forEach((line) => bsod.append(h('p', null, line)));
      show('bsod');
      bsod.focus();
    }
    bsod.addEventListener('click', () => { if (state === 'bsod') { WM.closeAll(); startBoot(); } });

    // ---------- open / leave ----------
    function open() {
      osRoot.hidden = false;
      osRoot.classList.remove('fade-in'); void osRoot.offsetWidth;
      if (!isReduced()) osRoot.classList.add('fade-in');
      document.body.classList.add('os-open');
      if (state === 'off' || state === 'shutdown') startBoot();
      else if (state === 'boot') startBoot();
      else show(state);
      if (state === 'desktop') { const t = $('.icon', iconsBox); if (t) t.focus({ preventScroll: true }); }
    }
    // phones: skip the room, boot and login, and open the desktop right away
    function openDesktopDirect() {
      osRoot.hidden = false;
      document.body.classList.add('os-open');
      clearTimers();
      enterDesktop();
    }
    // leave the monitor and go back to the room (keeps the desktop "running")
    function leave(skipScreenUpdate) {
      closeStart();
      osRoot.hidden = true;
      document.body.classList.remove('os-open');
      if (!skipScreenUpdate) setRoomScreen(state === 'desktop' ? 'desktop' : 'standby');
      if (state === 'boot') { clearTimers(); state = 'off'; }
      zoomOut(false);
      setTimeout(() => monitorLink.focus({ preventScroll: true }), 50);
    }
    // jump straight to the plain portfolio
    function exitToRecruiter(hash) {
      closeStart();
      if (state === 'boot') { clearTimers(); state = 'off'; }
      osRoot.hidden = true;
      document.body.classList.remove('os-open');
      zoomOut(true);
      if (!hash || hash.length < 2) hash = '#recruiter';
      let target = null;
      try { target = document.querySelector(hash); } catch (e) { /* not a valid id */ }
      if (!target) { hash = '#recruiter'; target = $('#recruiter'); }
      if (location.hash !== hash) history.pushState(null, '', hash);
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
        const focusTarget = $('#recruiter');
        focusTarget.focus({ preventScroll: true });
      });
    }

    // links to recruiter sections from inside the OS
    // (bare "#" links are buttons inside windows, like the Web Corner's About / Projects /
    // Skills / Contact; they handle themselves and must not throw you out of the desktop)
    osRoot.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented) return;
      const href = a.getAttribute('href');
      if (href.length < 2) { e.preventDefault(); return; }
      e.preventDefault();
      exitToRecruiter(href);
    });

    // keyboard: skip boot, close start menu, restart from BSOD
    document.addEventListener('keydown', (e) => {
      if (osRoot.hidden) return;
      if (state === 'boot') { showLogin(); return; }
      if (state === 'bsod') { e.preventDefault(); WM.closeAll(); startBoot(); return; }
      if (e.key === 'Escape') {
        if (!startMenu.hidden) { closeStart(); startBtn.focus(); return; }
        if (closePowerDialog()) return;
        if (state === 'login' || state === 'desktop') leave();
      }
    });

    function party(on) {
      desktop.classList.toggle('night', on);
      room.classList.toggle('party', on);
      if (on) {
        addSecret();
        Helper.say('Cheat code accepted! A secret.txt just appeared on your desktop.');
        if (!isReduced()) {
          const layer = h('div', { class: 'starfall', 'aria-hidden': 'true' });
          (osRoot.hidden ? room : desktop).append(layer);
          for (let i = 0; i < 40; i++) {
            const s = h('i', null, '\u2605');
            s.style.left = Math.random() * 100 + '%';
            s.style.animationDuration = (2.5 + Math.random() * 3) + 's';
            s.style.animationDelay = (Math.random() * 1.5) + 's';
            s.style.fontSize = (12 + Math.random() * 18) + 'px';
            layer.append(s);
          }
          setTimeout(() => layer.remove(), 7000);
        }
      }
    }

    setWallpaper(Settings.get('wallpaper'));

    return {
      open, leave, exitToRecruiter, party, openDesktopDirect, openResumeDirect, openDateTime, hooks, pressPower,
      get state() { return state; },
      openBrowser, openWelcome,
      helperHost: helper,
    };
  })();

  // =========================================================================
  // NUGGET, the desktop helper
  // =========================================================================
  const Helper = (function () {
    const host = OS.helperHost;
    const bubble = h('div', { class: 'bubble', role: 'status', 'aria-live': 'polite' });
    const nugget = h('button', { type: 'button', class: 'nugget', 'aria-label': 'Nugget, the desktop helper', html: NUGGET });
    host.append(bubble, nugget);
    const TIPS = [
      'Everything in here is also a plain HTML page. Click "Plain portfolio" in the taskbar.',
      'Try this on your keyboard: \u2191 \u2191 \u2193 \u2193 \u2190 \u2192 \u2190 \u2192 B A',
      'Please don\u2019t empty the Recycle Bin. I mean it.',
      'Minesweeper is on the desktop and in All Programs \u25B8 Games.',
      'Drag windows by their blue title bars. Double-click a title bar to maximize.',
      'The case study has a working re-creation of the technician map. Zoom out and watch the pins cluster.',
    ];
    let tip = 0;
    let pokes = 0;

    function render(text, options) {
      bubble.textContent = '';
      bubble.append(h('p', null, text));
      const opts = h('div', { class: 'opts' });
      (options || []).forEach((o) => {
        const node = o.href ? h('a', { href: o.href }, o.label) : h('button', { type: 'button', onclick: o.run }, o.label);
        opts.append(node);
      });
      bubble.append(opts);
      host.hidden = false;
      host.classList.remove('bounce'); void host.offsetWidth; host.classList.add('bounce');
    }
    function show() {
      render('Hi! I\u2019m Nugget. It looks like you\u2019re reviewing a portfolio. Want the short version?', [
        { label: 'Show me the case study', run: () => { OS.openBrowser(CONFIG.caseStudy); hide(); } },
        { label: 'Open the plain portfolio', href: '#recruiter' },
        { label: 'Give me a tip', run: nextTip },
        { label: 'Go away, Nugget', run: hide },
      ]);
    }
    function nextTip() {
      render(TIPS[tip % TIPS.length], [
        { label: 'Another tip', run: nextTip },
        { label: 'Thanks, bye', run: hide },
      ]);
      tip += 1;
    }
    function say(text) {
      render(text, [{ label: 'OK', run: hide }]);
    }
    function hide() { host.hidden = true; }
    nugget.addEventListener('click', () => {
      pokes += 1;
      if (pokes % 5 === 0) say('Okay okay, I\u2019m awake! I\u2019m a chicken nugget, not a button.');
      else nextTip();
    });
    return { show, say, hide };
  })();

  // =========================================================================
  // Konami code (works in the room and on the desktop)
  // =========================================================================
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let konamiPos = 0;
  let partyOn = false;
  OS.hooks.konami = () => { partyOn = !partyOn; OS.party(partyOn); };
  document.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konamiPos = key === KONAMI[konamiPos] ? konamiPos + 1 : (key === KONAMI[0] ? 1 : 0);
    if (konamiPos === KONAMI.length) {
      konamiPos = 0;
      OS.hooks.konami();
    }
  });

  // =========================================================================
  // Music: the discs on the desk. Every track is original, written here as a
  // few lines of numbers (tempo, key, chords, groove) and played live with
  // Web Audio, so there are no audio files and nothing to license.
  // =========================================================================
  const Music = (function () {
    const SCALES = {
      major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
      dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
    };
    // drum patterns, one character per 16th note: x hit, g ghost (quiet), o open hi-hat
    const DRUMS = {
      four: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '..o...o...o...o.' },
      breakbeat: { k: 'x.....x...x.....', s: '....x..g....x..g', h: 'x.x.x.x.x.x.x.x.', o: '..............o.' },
      half: { k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...', o: '................' },
      hats: { k: '................', s: '................', h: 'x...x...x...x...', o: '................' },
    };
    const BASS = { half: [0, 8], pulse: [0, 2, 4, 6, 8, 10, 12, 14], walk: [0, 4, 8, 12], funk: [0, 3, 6, 8, 10, 14] };
    const LEAD_VOL = { square: 0.045, sawtooth: 0.035, triangle: 0.09, sine: 0.1 };

    // prog: chord roots as scale degrees (0 = I), one chord per bar
    const DISCS = [
      { id: 'mix4', label: "AYA'S MIX #4", kind: 'CD-R', tracks: [
        { title: 'Dial-Up Daydream', bpm: 94, root: 60, scale: 'major', prog: [0, 4, 5, 3], drums: 'half', bass: 'walk', bassWave: 'triangle', lead: 'triangle', arp: true, swing: 0.14, seed: 11 },
        { title: 'Floppy Drive Funk', bpm: 108, root: 57, scale: 'dorian', prog: [0, 3, 0, 4], drums: 'breakbeat', bass: 'funk', bassWave: 'square', lead: 'square', arp: false, swing: 0.2, seed: 23, density: 0.45 },
        { title: 'Midnight Compile', bpm: 82, root: 57, scale: 'minor', prog: [0, 5, 2, 6], drums: 'half', bass: 'half', bassWave: 'sine', lead: 'sine', arp: true, swing: 0.1, seed: 37, padCut: 1500 },
        { title: 'Sticky Note Serenade', bpm: 102, root: 65, scale: 'major', prog: [3, 4, 2, 5], drums: 'four', bass: 'pulse', bassWave: 'triangle', lead: 'square', arp: true, swing: 0, seed: 41 },
        { title: 'Millennium Bug', bpm: 128, root: 57, scale: 'minor', prog: [0, 5, 6, 4], drums: 'four', bass: 'pulse', bassWave: 'sawtooth', lead: 'sawtooth', arp: true, swing: 0, seed: 53 },
        { title: 'Neon Pager', bpm: 118, root: 62, scale: 'mixolydian', prog: [0, 6, 3, 0], drums: 'four', bass: 'funk', bassWave: 'square', lead: 'square', arp: false, swing: 0.08, seed: 67, density: 0.4 },
        { title: 'Last Bell Before Break', bpm: 100, root: 64, scale: 'lydian', prog: [0, 1, 5, 4], drums: 'breakbeat', bass: 'walk', bassWave: 'triangle', lead: 'triangle', arp: true, swing: 0.12, seed: 79 },
      ] },
    ];
    const BARS = 32;

    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // small seeded random numbers, so each track always plays the same melody
    function rng(seed) {
      return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    // a two-bar melody; each note is a degree relative to the chord, so it follows the changes
    function makeMotif(rand, density) {
      const byStep = {};
      let step = 0;
      while (step < 32) {
        const strong = step % 4 === 0;
        if (rand() < (strong ? 0.85 : density)) {
          const pool = strong ? [0, 2, 4, 7] : [1, 2, 3, 4, 5, -1];
          const lens = strong ? [2, 3, 4, 6] : [1, 2, 2, 3];
          const len = Math.min(lens[Math.floor(rand() * lens.length)], 32 - step);
          byStep[step] = { deg: pool[Math.floor(rand() * pool.length)], len };
          step += len;
        } else {
          step += 1;
        }
      }
      return byStep;
    }
    function compose(t) {
      const rand = rng(t.seed);
      const scale = SCALES[t.scale];
      const d = t.density || 0.32;
      return {
        motifs: [makeMotif(rand, d), makeMotif(rand, d + 0.1)],
        pitch: (deg, oct) => t.root + 12 * oct + scale[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7),
      };
    }
    const stepDur = (t) => 60 / t.bpm / 4;
    const lengthOf = (t) => BARS * 16 * stepDur(t);

    // ---------- instruments ----------
    let ctx = null, master = null, analyser = null, noiseBuf = null, levelBuf = null;
    function voice(out, o) {
      const osc = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      const a = o.a || 0.01, r = o.r || 0.08, end = o.t + o.len;
      osc.type = o.type;
      osc.frequency.setValueAtTime(o.freq, o.t);
      if (o.detune) osc.detune.value = o.detune;
      f.type = 'lowpass'; f.frequency.value = o.cutoff || 5000;
      g.gain.setValueAtTime(0.0001, o.t);
      g.gain.exponentialRampToValueAtTime(o.vol, o.t + a);
      g.gain.exponentialRampToValueAtTime(o.vol * (o.sus || 0.6), Math.max(o.t + a + 0.01, end));
      g.gain.exponentialRampToValueAtTime(0.0001, end + r);
      if (o.vib) {
        const lfo = ctx.createOscillator(), depth = ctx.createGain();
        lfo.frequency.value = 5.2; depth.gain.value = o.vib;
        lfo.connect(depth).connect(osc.detune);
        lfo.start(o.t); lfo.stop(end + r + 0.05);
      }
      osc.connect(f).connect(g).connect(out);
      osc.start(o.t); osc.stop(end + r + 0.05);
    }
    function kick(out, t, vol) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + 0.35);
    }
    function hiss(out, t, len, vol, type, freq) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf;
      f.type = type; f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      s.connect(f).connect(g).connect(out);
      s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
    }

    // ---------- one 16th-note step of the song ----------
    function playStep(out, T, S, bar, s, time) {
      const sd = stepDur(T);
      if (s % 2 === 1 && T.swing) time += T.swing * sd;
      const sec = bar < 4 ? 'intro' : bar < 12 ? 'a' : bar < 20 ? 'b' : bar < BARS - 4 ? 'c' : 'outro';
      const last = bar === BARS - 1;
      const chord = T.prog[bar % T.prog.length];
      const P = S.pitch;
      // pad: a soft, slightly detuned chord held through the bar
      if (s === 0) {
        const len = sd * 16 * (last ? 1.5 : 1);
        [0, 2, 4].forEach((d) => [-7, 7].forEach((det) => voice(out, {
          type: 'sawtooth', freq: mtof(P(chord + d, 0)), t: time, len, vol: 0.02, a: 0.3, r: last ? 1.4 : 0.5,
          cutoff: T.padCut || 1100, detune: det, sus: 0.85 })));
      }
      if (last && s > 0) return;
      // bass
      const hits = BASS[T.bass];
      if (hits.includes(s) && (sec !== 'intro' || s % 8 === 0)) {
        const deg = T.bass === 'walk' ? ({ 0: 0, 4: 4, 8: 7, 12: 4 })[s] : (T.bass === 'funk' && s === 10 ? 7 : 0);
        const len = sd * ({ half: 7, pulse: 1.5, walk: 3.5, funk: 1.4 })[T.bass];
        voice(out, { type: T.bassWave, freq: mtof(P(chord + deg, -2)), t: time, len, vol: T.bassWave === 'sine' ? 0.3 : 0.15, a: 0.005, r: 0.06, cutoff: 750, sus: 0.7 });
      }
      // drums
      const kit = DRUMS[sec === 'intro' ? 'hats' : T.drums];
      if (kit.k[s] === 'x' || (last && s === 0)) kick(out, time, 0.75);
      if (sec !== 'outro' || s % 8 === 4) {
        if (kit.s[s] !== '.') {
          const v = kit.s[s] === 'g' ? 0.12 : 0.38;
          hiss(out, time, 0.16, v, 'bandpass', 1900);
          voice(out, { type: 'triangle', freq: 190, t: time, len: 0.04, vol: v * 0.5, r: 0.04 });
        }
      }
      if (kit.o[s] === 'o') hiss(out, time, 0.18, 0.07, 'highpass', 7000);
      else if (kit.h[s] === 'x') hiss(out, time, 0.035, sec === 'intro' ? 0.05 : 0.09, 'highpass', 7500);
      // lead melody (and a quiet harmony a third below in the last section)
      if (sec === 'a' || sec === 'b' || sec === 'c') {
        const n = S.motifs[sec === 'b' ? 1 : 0][(bar % 2) * 16 + s];
        if (n) {
          const vol = LEAD_VOL[T.lead] || 0.06;
          const len = n.len * sd * 0.92;
          voice(out, { type: T.lead, freq: mtof(P(chord + n.deg, 1)), t: time, len, vol, a: 0.012, r: 0.12, cutoff: 2600, vib: n.len > 2 ? 9 : 0 });
          if (sec === 'c') voice(out, { type: 'triangle', freq: mtof(P(chord + n.deg - 2, 1)), t: time, len, vol: 0.04, a: 0.02, r: 0.12, cutoff: 2000 });
        }
      }
      // arpeggio: plucked chord tones in 8th notes
      if (T.arp && (sec === 'b' || sec === 'c') && s % 2 === 0) {
        const deg = [0, 2, 4, 7, 4, 2, 0, 2][s / 2];
        voice(out, { type: 'triangle', freq: mtof(P(chord + deg, 2)), t: time, len: sd * 1.2, vol: 0.03, a: 0.004, r: 0.1, cutoff: 3200, sus: 0.3 });
      }
    }

    // ---------- the transport ----------
    const VOL_KEY = 'nogget-cd-volume';
    let volume = 0.7;
    try { const v = parseFloat(localStorage.getItem(VOL_KEY)); if (v >= 0 && v <= 1) volume = v; } catch (e) { /* private mode */ }
    let muted = false;
    const applyGain = () => { if (master) master.gain.setTargetAtTime(muted ? 0 : volume * volume, ctx.currentTime, 0.02); };
    let disc = null, index = 0, song = null, bus = null, timer = null;
    let step = 0, nextTime = 0, trackStart = 0, playing = false, pausedAt = 0;
    const listeners = new Set();
    const emit = () => listeners.forEach((fn) => fn());

    function ensure() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : volume * volume;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      levelBuf = new Uint8Array(analyser.fftSize);
      master.connect(comp).connect(analyser).connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      return ctx;
    }
    function dropBus() {
      if (!bus) return;
      const old = bus;
      bus = null;
      try { old.gain.setTargetAtTime(0, ctx.currentTime, 0.03); } catch (e) { /* ignore */ }
      setTimeout(() => old.disconnect(), 400);
    }
    function schedule() {
      if (!bus || !playing || ctx.state !== 'running') return;
      const T = disc.tracks[index];
      while (nextTime < ctx.currentTime + 0.15) {
        const bar = Math.floor(step / 16);
        if (bar >= BARS) {
          // the track is over: let the last chord ring, then go on to the next one
          if (ctx.currentTime > nextTime + 1.6) {
            if (index + 1 < disc.tracks.length) startTrack(index + 1);
            else stop();
          }
          return;
        }
        try { playStep(bus, T, song, bar, step % 16, nextTime); } catch (e) { /* audio is optional */ }
        step++;
        nextTime += stepDur(T);
      }
    }
    function startTrack(i) {
      if (!disc || !ensure()) return;
      dropBus();
      index = (i + disc.tracks.length) % disc.tracks.length;
      song = compose(disc.tracks[index]);
      bus = ctx.createGain();
      bus.connect(master);
      step = 0;
      nextTime = ctx.currentTime + 0.08;
      trackStart = nextTime;
      playing = true;
      if (ctx.state === 'suspended') ctx.resume();
      if (!timer) timer = setInterval(schedule, 25);
      schedule();
      emit();
    }
    function play() {
      if (!disc || !ensure()) return;
      if (!bus) { startTrack(index); return; }
      playing = true;
      ctx.resume();
      emit();
    }
    function pause() {
      if (!playing || !ctx) return;
      pausedAt = elapsed();
      playing = false;
      ctx.suspend();
      emit();
    }
    function stop() {
      playing = false;
      dropBus();
      song = null;
      pausedAt = 0;
      clearInterval(timer); timer = null;
      emit();
    }
    function elapsed() {
      if (!ctx || !bus) return 0;
      if (!playing) return pausedAt;
      return Math.max(0, Math.min(lengthOf(disc.tracks[index]), ctx.currentTime - trackStart));
    }

    return {
      discs: () => DISCS,
      disc: (id) => DISCS.find((d) => d.id === id),
      load(id) { stop(); disc = DISCS.find((d) => d.id === id) || null; index = 0; emit(); },
      unload() { stop(); disc = null; emit(); },
      get current() { return disc; },
      get index() { return index; },
      get playing() { return playing; },
      get started() { return !!bus; },
      get volume() { return volume; },
      setVolume(v) {
        volume = Math.max(0, Math.min(1, v));
        if (volume > 0) muted = false;
        applyGain();
        try { localStorage.setItem(VOL_KEY, String(volume)); } catch (e) { /* ignore */ }
        emit();
      },
      get muted() { return muted; },
      toggleMute() { muted = !muted; applyGain(); emit(); return muted; },
      play, pause, stop,
      toggle() { if (playing) pause(); else play(); },
      track(i) { startTrack(i); },
      next() { startTrack(index + 1); },
      prev() { if (elapsed() > 3) startTrack(index); else startTrack(index - 1); },
      elapsed,
      length: lengthOf,
      // how loud it is right now, 0..1 (for the speaker cones)
      level() {
        if (!analyser || !playing) return 0;
        analyser.getByteTimeDomainData(levelBuf);
        let sum = 0;
        for (let i = 0; i < levelBuf.length; i++) { const v = (levelBuf[i] - 128) / 128; sum += v * v; }
        return Math.min(1, Math.sqrt(sum / levelBuf.length) * 3);
      },
      on(fn) { listeners.add(fn); },
      // start audio inside the click itself (some browsers only allow it there)
      warm() { if (ensure() && ctx.state === 'suspended' && playing) ctx.resume(); },
    };
  })();

  // =========================================================================
  // The DVD/CD-ROM drive: click a disc on the desk and it goes into the tower.
  // The CD Player window controls it, in the room and on the desktop.
  // =========================================================================
  const CDDrive = (function () {
    const fly = $('#disc-fly');
    const drive = $('#cd-drive');
    const cones = $$('.spk-cone', scene);
    const discEl = (id) => $(`.disc-btn[data-disc="${id}"]`, scene);
    // where each disc sits on the desk (and how to stretch the flying disc to match it)
    const HOME = { mix4: { x: 1348.6, y: 767.4, sx: 1.72, sy: 1.72 } }; // the case is drawn at 1.3x (#cd-case-3d)
    const TRAY = { x: 1171, y: 301, sx: 1.3, sy: 0.4 };
    let loaded = null;
    let busy = false;
    let flyAnim = null;

    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    // skip the animation when nobody can see the room (desktop open, phones) or motion is reduced
    const quick = () => isReduced() || zoomed || !osRoot.hidden || window.matchMedia('(max-width: 700px)').matches;
    const at = (p, sx, sy) => ({ transform: `translate(${p.x}px, ${p.y}px) scale(${sx === undefined ? p.sx : sx}, ${sy === undefined ? p.sy : sy})` });
    function setArt(id) {
      const el = discEl(id), art = $('#disc-fly-art');
      if (art) art.setAttribute('href', (el && el.dataset.art) || '#cd-base');
    }
    function move(frames, ms, easing) {
      if (flyAnim) flyAnim.cancel();
      fly.classList.add('flying');
      if (!fly.animate) return Promise.resolve();
      flyAnim = fly.animate(frames, { duration: ms, easing: easing || 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' });
      return flyAnim.finished.catch(() => {});
    }
    function hideFly() {
      fly.classList.remove('flying');
      if (flyAnim) { flyAnim.cancel(); flyAnim = null; }
    }
    function tray(open) {
      room.classList.toggle('tray-open', open);
      Sound.play('tray');
    }
    // the arc between the desk and the tray: up and a little toward you
    const midway = (home) => ({ x: (home.x + TRAY.x) / 2 + 40, y: (home.y + TRAY.y) / 2 + 30, sx: 1.2, sy: 1.2 });
    // a keyframe with its place in the timeline
    const key = (p, offset, sx, sy) => Object.assign(at(p, sx, sy), { offset });
    // lifted off the case, a little bigger (closer to you)
    const lifted = (home) => ({ x: home.x + 6, y: home.y - 26, sx: home.sx * 1.08, sy: home.sy * 1.08 });
    const inDrive = { x: TRAY.x, y: TRAY.y - 9 };
    // the drive's light flickers while it reads the disc
    function busyLight(ms) {
      room.classList.add('cd-busy');
      setTimeout(() => room.classList.remove('cd-busy'), ms);
    }

    async function insert(id) {
      if (busy || !HOME[id]) return;
      Music.warm();
      if (loaded === id) { Player.show(); if (!Music.playing) Music.play(); return; }
      busy = true;
      try {
        if (loaded) await takeOut();
        const fast = quick();
        const home = HOME[id];
        tray(true);
        if (!fast) await wait(480);
        setArt(id);
        discEl(id).classList.add('is-out');
        if (!fast) {
          // lift off the case, sweep up in an arc, then ease down onto the open tray
          await move([key(home, 0), key(lifted(home), 0.2), key(midway(home), 0.58), key(TRAY, 1)], 1050, 'cubic-bezier(0.37, 0, 0.2, 1)');
          tray(false);
          // ride the tray into the drive
          await move([at(TRAY), at(inDrive, TRAY.sx, 0)], 520, 'cubic-bezier(0.55, 0, 0.45, 1)');
          busyLight(1400);
        } else {
          tray(false);
        }
        hideFly();
        loaded = id;
        Music.load(id);
        Player.show();
        if (!fast) await wait(450); // spin up
        Music.track(0);
      } finally {
        busy = false;
      }
    }
    async function takeOut() {
      const id = loaded;
      Music.unload();
      loaded = null;
      Player.hide();
      const fast = quick();
      setArt(id);
      tray(true);
      if (!fast) {
        busyLight(500);
        // slide out of the drive on the tray
        await move([at(inDrive, TRAY.sx, 0), at(TRAY)], 520, 'cubic-bezier(0.22, 1, 0.36, 1)');
        await wait(220);
        // arc back to the case and settle in with a soft bounce
        const home = HOME[id];
        await move([key(TRAY, 0), key(midway(home), 0.42), key(lifted(home), 0.78),
          key(home, 0.9, home.sx * 0.97, home.sy * 0.97), key(home, 1)], 1100, 'cubic-bezier(0.33, 0, 0.25, 1)');
      }
      discEl(id).classList.remove('is-out');
      hideFly();
      tray(false);
      if (!fast) await wait(300);
    }
    async function eject() {
      if (busy || !loaded) return;
      busy = true;
      try { await takeOut(); } finally { busy = false; }
    }
    // the drive's own button: eject the disc, or open and close the empty tray
    function pressDrive() {
      if (busy) return;
      if (loaded) eject();
      else tray(!room.classList.contains('tray-open'));
    }

    // clicks and keys on the discs and the drive
    const activate = (el, fn) => {
      el.addEventListener('click', (e) => { e.preventDefault(); if (!suppressClick) fn(); });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
    };
    $$('.disc-btn', scene).forEach((el) => activate(el, () => insert(el.dataset.disc)));
    if (drive) activate(drive, pressDrive);

    // the speaker cones push in and out with the music
    let pulsing = false;
    function pulse() {
      if (!Music.playing || isReduced()) {
        cones.forEach((c) => { c.style.transform = ''; });
        pulsing = false;
        return;
      }
      const lv = Music.level();
      cones.forEach((c, i) => { c.style.transform = `scale(${(1 + lv * (i ? 0.22 : 0.14)).toFixed(3)})`; });
      requestAnimationFrame(pulse);
    }
    Music.on(() => {
      room.classList.toggle('cd-playing', Music.playing);
      room.classList.toggle('cd-loaded', !!Music.current);
      if (drive) drive.setAttribute('aria-label', Music.current ? 'DVD/CD-ROM drive: eject the CD and stop the music' : 'DVD/CD-ROM drive: open or close the tray');
      if (Music.playing && !pulsing) { pulsing = true; requestAnimationFrame(pulse); }
    });
    // turning the computer off stops the drive
    new MutationObserver(() => { if (room.dataset.screen === 'off') Music.pause(); })
      .observe(room, { attributes: true, attributeFilter: ['data-screen'] });

    return {
      insert, eject,
      current: () => (loaded ? Music.disc(loaded) : null),
      discs: () => Music.discs().filter((d) => d.id !== loaded),
    };
  })();

  // =========================================================================
  // CD Player: a small window with play/pause, stop, previous/next, eject,
  // a track list and a volume slider.
  // =========================================================================
  const Player = (function () {
    const svg = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`;
    const G = {
      prev: svg('<path d="M3 3h2v10H3zM14 3v10L6 8z" fill="#1c2a4a"/>'),
      play: svg('<path d="M4 2.5v11L13.5 8z" fill="#1d7a2c"/>'),
      pause: svg('<path d="M4 3h3v10H4zM9 3h3v10H9z" fill="#1c2a4a"/>'),
      stop: svg('<rect x="3.5" y="3.5" width="9" height="9" fill="#1c2a4a"/>'),
      next: svg('<path d="M11 3h2v10h-2zM2 3v10l8-5z" fill="#1c2a4a"/>'),
      eject: svg('<path d="M8 2.5 13.5 9h-11zM2.5 11h11v2.5h-11z" fill="#1c2a4a"/>'),
    };
    const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    const btn = (name, label, fn) => h('button', { type: 'button', class: 'xp-btn', 'aria-label': label, title: label, html: G[name], onclick: fn });

    const num = h('span', { class: 'cdp-num' }, '--');
    const state = h('span', { class: 'cdp-state' }, 'STOP');
    const time = h('span', { class: 'cdp-time' }, '00:00');
    const name = h('span', { class: 'cdp-name', 'aria-live': 'polite' }, '');
    const discName = h('span', { class: 'cdp-disc' }, '');
    const barFill = h('i');
    const playBtn = btn('play', 'Play', () => Music.toggle());
    const select = h('select', { id: 'cdp-track', onchange: () => Music.track(parseInt(select.value, 10)) });
    const vol = h('input', { type: 'range', id: 'cdp-vol', min: '0', max: '100', step: '1', value: String(Math.round(Music.volume * 100)),
      oninput: () => { Music.setVolume(vol.value / 100); vol.setAttribute('aria-valuetext', vol.value + '%'); } });
    const collapseBtn = h('button', { type: 'button', 'aria-label': 'Minimize', 'aria-expanded': 'true', html: '<svg viewBox="0 0 12 12"><rect x="2" y="8" width="6" height="2" fill="#fff"/></svg>',
      onclick: () => { const c = el.classList.toggle('collapsed'); collapseBtn.setAttribute('aria-expanded', String(!c)); } });
    const closeBtn = h('button', { type: 'button', class: 'close', 'aria-label': 'Eject the disc and close', title: 'Eject and close', html: '<svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="#fff" stroke-width="2"/></svg>',
      onclick: () => CDDrive.eject() });
    const el = h('section', { class: 'cdp', hidden: true, 'aria-label': 'CD Player' },
      h('div', { class: 'titlebar' }, h('span', { class: 't-icon', html: ICON.cd }), h('span', { class: 't-title' }, 'CD Player'), collapseBtn, closeBtn),
      h('div', { class: 'cdp-body' },
        h('div', { class: 'cdp-lcd' }, num, state, time, name, discName, h('span', { class: 'cdp-bar' }, barFill)),
        h('div', { class: 'cdp-btns' },
          btn('prev', 'Previous track', () => Music.prev()), playBtn,
          btn('stop', 'Stop', () => Music.stop()),
          btn('next', 'Next track', () => Music.next()),
          btn('eject', 'Eject', () => CDDrive.eject())),
        h('label', { class: 'cdp-row' }, 'Track', select),
        h('label', { class: 'cdp-row' }, 'Volume', vol)));
    $('svg', el).style.cssText = 'width:16px;height:16px';
    document.body.append(el);

    // drag the title bar to move the player anywhere on screen
    const bar = $('.titlebar', el);
    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      bar.setPointerCapture(e.pointerId);
      const moveTo = (ev) => {
        const x = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, ev.clientX - dx));
        const y = Math.max(0, Math.min(window.innerHeight - 24, ev.clientY - dy));
        el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
      };
      const up = () => { bar.removeEventListener('pointermove', moveTo); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
      bar.addEventListener('pointermove', moveTo);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });

    let shownDisc = null;
    let ticker = null;
    function paint() {
      const disc = Music.current;
      if (!disc) return;
      if (shownDisc !== disc) {
        shownDisc = disc;
        select.replaceChildren(...disc.tracks.map((t, i) => h('option', { value: String(i) }, `${String(i + 1).padStart(2, '0')}. ${t.title} (${fmt(Music.length(t))})`)));
        discName.textContent = `${disc.kind} · ${disc.label}`;
      }
      const t = disc.tracks[Music.index];
      const pos = Music.elapsed();
      num.textContent = String(Music.index + 1).padStart(2, '0');
      time.textContent = fmt(pos);
      state.textContent = Music.muted ? 'MUTE' : Music.playing ? 'PLAY' : Music.started ? 'PAUSE' : 'STOP';
      if (document.activeElement !== vol) vol.value = String(Math.round(Music.volume * 100));
      if (name.textContent !== t.title) name.textContent = t.title;
      if (select.value !== String(Music.index)) select.value = String(Music.index);
      barFill.style.width = `${Math.min(100, (pos / Music.length(t)) * 100).toFixed(1)}%`;
      playBtn.innerHTML = Music.playing ? G.pause : G.play;
      playBtn.setAttribute('aria-label', Music.playing ? 'Pause' : 'Play');
      playBtn.title = Music.playing ? 'Pause' : 'Play';
    }
    Music.on(() => {
      paint();
      clearInterval(ticker);
      if (Music.playing) ticker = setInterval(paint, 250);
    });
    return {
      show() { el.hidden = false; paint(); },
      hide() { el.hidden = true; clearInterval(ticker); shownDisc = null; },
    };
  })();

  // =========================================================================
  // The Welcome window over the room: drag it by the title bar, close it,
  // bring it back from the little "Welcome" button, plus Log on / Resume / Calendar
  // =========================================================================
  (function () {
    const box = $('#nameplate');
    if (!box) return;
    const handle = $('#np-drag');
    const reopen = $('#np-reopen');
    const KEY = 'nogget-welcome';
    let st = {};
    try { st = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch (e) { /* ignore */ }
    const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
    let drag = null;
    const restorePos = () => {
      if (!st.pos || !drag) return;
      drag.place(st.pos.x * room.clientWidth, st.pos.y * room.clientHeight);
    };
    function setOpen(open, moveFocus) {
      box.hidden = !open;
      if (reopen) reopen.hidden = open;
      st.closed = !open;
      save();
      if (open) restorePos();
      if (moveFocus) (open ? handle : reopen || monitorLink).focus({ preventScroll: true });
    }
    if (handle) {
      handle.tabIndex = 0;
      handle.setAttribute('aria-label', 'Welcome window. Drag, or use the arrow keys, to move it.');
      drag = dragWithin(box, handle, room, () => {
        st.pos = { x: box.offsetLeft / room.clientWidth, y: box.offsetTop / room.clientHeight };
        save();
      });
    }
    if (st.closed) setOpen(false); else restorePos();
    window.addEventListener('resize', () => { if (!box.hidden) restorePos(); });
    const close = $('#np-close');
    if (close) close.addEventListener('click', () => setOpen(false, true));
    if (reopen) reopen.addEventListener('click', () => setOpen(true, true));
    // Resume: straight to the resume window, no password puzzle (no JavaScript: the Experience section)
    const resume = $('#np-resume');
    if (resume) resume.addEventListener('click', (e) => { e.preventDefault(); OS.openResumeDirect(); });
  })();

  // =========================================================================
  // Time of day: the room follows the visitor's local clock (night 8pm-6am,
  // dusk around sunrise and sunset, day in between). Customize can pin it, and
  // ?tod=day|dusk|night in the URL previews one.
  (function () {
    const room = $('#room');
    if (!room) return;
    const pinned = new URLSearchParams(location.search).get('tod');
    function phase() {
      const want = /^(day|dusk|night)$/.test(pinned || '') ? pinned : Settings.get('tod');
      if (want === 'day' || want === 'dusk' || want === 'night') return want;
      const hr = new Date().getHours();
      if (hr >= 20 || hr < 6) return 'night';
      if (hr < 8 || hr >= 17) return 'dusk';
      return 'day';
    }
    const apply = () => { room.dataset.tod = phase(); };
    apply();
    Settings.on(apply);
    setInterval(apply, 5 * 60 * 1000);
  })();

  // =========================================================================
  // The wall calendar: opens my schedule (CONFIG.scheduleCalendars from Google Calendar)
  // in a Windows 98 window over the room, with a Book a Meeting button
  // =========================================================================
  function scheduleUrl(mode) {
    const q = new URLSearchParams({ ctz: CONFIG.calendarTimeZone || 'America/Los_Angeles', mode: mode || 'WEEK', showPrint: '0', showTitle: '0', showTz: '1' });
    (CONFIG.scheduleCalendars || []).filter((c) => c && c.id).forEach((c) => { q.append('src', c.id); if (c.color) q.append('color', c.color); });
    return 'https://calendar.google.com/calendar/embed?' + q;
  }
  function openSchedule() {
    RoomWin.show('schedule', {
      title: 'Aya\u2019s Schedule - Calendar', icon: CLOCK_ICON, width: 720, className: 'rw-sched',
      build: (close) => {
        const frame = h('iframe', { class: 'sched-frame', title: 'Aya\u2019s schedule (Google Calendar)', src: scheduleUrl('MONTH'), loading: 'lazy' });
        // Win98 tabs to switch the view; Month first, it shows the most at a glance
        const tabs = [['MONTH', 'Month'], ['WEEK', 'Week'], ['AGENDA', 'Agenda']].map(([mode, label], i) => {
          const t = h('button', { type: 'button', class: 't98' + (i ? '' : ' on'), role: 'tab', 'aria-selected': String(!i) }, label);
          t.addEventListener('click', () => {
            tabs.forEach((o) => { o.classList.toggle('on', o === t); o.setAttribute('aria-selected', String(o === t)); });
            frame.src = scheduleUrl(mode);
          });
          return t;
        });
        const ext = (href, label, title) => (href ? h('a', { href, target: '_blank', rel: 'noopener', title }, label) : null);
        const links = [ext(scheduleUrl('MONTH'), 'Open in Google Calendar'),
          ext(CONFIG.addCalendarUrl, 'Add to my Google Calendar', 'Add my calendar to your Google Calendar'),
          ext(CONFIG.icalUrl, 'iCal', 'Subscribe in another calendar app')].filter(Boolean);
        const book = h('button', { type: 'button', class: 'b98 dt-book', onclick: bookMeeting }, 'Book a Meeting');
        const ok = h('button', { type: 'button', class: 'b98', onclick: close }, 'Close');
        return h('div', { class: 'sched' },
          h('div', { class: 't98-row', role: 'tablist', 'aria-label': 'Calendar view' }, ...tabs),
          h('div', { class: 't98-body sched-body' }, frame,
            h('p', { class: 'sched-links' }, ...links.flatMap((a, i) => (i ? [h('span', { 'aria-hidden': 'true' }, '\u00b7'), a] : [a])))),
          h('div', { class: 'sched-actions' },
            h('span', { class: 'sched-note' }, 'All times Pacific (Sacramento, CA)'), book, ok));
      },
    });
  }
  (function () {
    const link = $('#calendar-link');
    if (!link) return;
    link.setAttribute('href', scheduleUrl('WEEK'));
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener');
    link.addEventListener('click', (e) => { e.preventDefault(); Sound.play('click'); openSchedule(); });
  })();

  // =========================================================================
  // Sticky notes on the wall: click one to read it up close
  // =========================================================================
  (function () {
    const NOTE_ICON = '<svg viewBox="0 0 16 16"><path d="M2 2h12v9l-3 3H2z" fill="#fff38a" stroke="#8a7a00"/><path d="M11 14v-3h3" fill="#e8d860" stroke="#8a7a00"/></svg>';
    const today = new Date().toDateString();
    const waterKey = 'nogget-water';
    const getCups = () => { try { const v = JSON.parse(localStorage.getItem(waterKey) || '{}'); return v.day === today ? v.cups : 0; } catch (e) { return 0; } };
    const setCups = (n) => { try { localStorage.setItem(waterKey, JSON.stringify({ day: today, cups: n })); } catch (e) { /* ignore */ } };
    const link = (href, label) => h('a', { href, class: 'note-link' }, label);
    const NOTES = {
      demo: {
        title: 'demo fri!! - Sticky Note', color: 'yellow',
        build: () => h('div', null,
          h('p', { class: 'note-big' }, 'demo fri!!'),
          h('p', null, 'CSC 190 senior project demo: the Cougar Electric mobile app (React Native / Expo).'),
          h('p', null, link(CONFIG.caseStudy, 'Read the case study »')),
          h('p', null, link(CONFIG.caseStudy + '#demo', 'Try the map demo »'))),
      },
      finals: {
        title: 'CSC 139 - Sticky Note', color: 'green',
        onOpen: () => Sound.play('tada'),
        build: () => h('div', null,
          h('p', { class: 'note-big' }, 'CSC 139: OS finals'),
          h('p', { class: 'note-done' }, 'DONE! ✔'),
          h('p', null, 'Operating Systems, survived. On to the next one.'),
          h('p', null, link('#projects', 'See my projects »'))),
      },
      water: {
        title: 'drink water :) - Sticky Note', color: 'pink',
        build: () => {
          const glasses = h('div', { class: 'note-glasses', 'aria-hidden': 'true' });
          const count = h('p', { class: 'note-count' });
          const paint = () => {
            const n = getCups();
            glasses.textContent = '';
            for (let i = 0; i < 8; i += 1) glasses.append(h('span', { class: i < n ? 'full' : '' }));
            count.textContent = n >= 8 ? `${n} cups today. Fully hydrated!` : `${n} of 8 cups today.`;
          };
          const drink = h('button', { type: 'button', class: 'b98' }, 'I drank a cup');
          drink.addEventListener('click', () => { setCups(getCups() + 1); paint(); Sound.play('click'); roomSay(count.textContent); });
          paint();
          return h('div', null, h('p', { class: 'note-big' }, 'drink water :)'), glasses, count, drink);
        },
      },
    };
    $$('.note-btn').forEach((noteEl) => {
      const n = NOTES[noteEl.dataset.note];
      if (!n) return;
      const open = () => {
        Sound.play('click');
        RoomWin.show('note-' + noteEl.dataset.note, {
          title: n.title, icon: NOTE_ICON, width: 260, className: 'rw-note rw-note-' + n.color,
          build: n.build,
        });
        if (n.onOpen) n.onOpen();
      };
      noteEl.addEventListener('click', open);
      noteEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  })();

  // =========================================================================
  // The PAIRPLAY floppy on the desk: click (or Enter / Space) to open the PairPlay live demo
  // =========================================================================
  (function () {
    const floppy = $('#resume-floppy');
    if (!floppy) return;
    const open = (e) => { e.preventDefault(); Sound.play('click'); setTimeout(() => { location.href = 'demos/pairplay/'; }, 120); };
    floppy.addEventListener('click', open);
    floppy.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(e); });
  })();

  // =========================================================================
  // The lava lamp: each click changes the wax color (pink, green, blue, purple), then off, then pink again
  // =========================================================================
  (function () {
    const lamp = $('#lava-lamp');
    if (!lamp) return;
    const MODES = [['', 'pink'], ['lava-c1', 'green'], ['lava-c2', 'blue'], ['lava-c3', 'purple'], ['lava-off', 'off']];
    let i = 0;
    const next = (e) => {
      e.preventDefault();
      if (MODES[i][0]) room.classList.remove(MODES[i][0]);
      i = (i + 1) % MODES.length;
      if (MODES[i][0]) room.classList.add(MODES[i][0]);
      Sound.play('click');
      lamp.setAttribute('aria-label', 'Lava lamp (' + MODES[i][1] + '): click to change its color or switch it off');
    };
    lamp.addEventListener('click', next);
    lamp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') next(e); });
  })();

  // =========================================================================
  // Potchi, the dog: peeks over the desk now and then; click (or Enter / Space) for pats and hearts
  // =========================================================================
  (function () {
    const dog = $('#dog');
    const hearts = $('#dog-hearts');
    if (!dog || !hearts) return;
    const NS = 'http://www.w3.org/2000/svg';
    let timer = null;
    // peek up every so often, stay a little while, then duck back down behind the desk
    let upUntil = 0, peekTimer = null;
    const setUp = (up) => {
      room.classList.toggle('potchi-up', up);
      room.classList.toggle('potchi-down', !up && room.classList.contains('potchi-seen'));
      if (up) room.classList.add('potchi-seen');
      dog.setAttribute('tabindex', up ? '0' : '-1');
      dog.setAttribute('aria-hidden', String(!up));
    };
    const scheduleNext = (ms) => { clearTimeout(peekTimer); peekTimer = setTimeout(peek, ms); };
    function duck() {
      if (Date.now() < upUntil) { scheduleNext(upUntil - Date.now()); return; }
      if (dog.contains(document.activeElement)) document.activeElement.blur();
      setUp(false);
      scheduleNext(25000 + Math.random() * 30000);
    }
    function peek() {
      // only when someone is looking at the room
      if (document.hidden || !osRoot.hidden) { scheduleNext(8000); return; }
      setUp(true);
      upUntil = Date.now() + 35000;
      clearTimeout(peekTimer);
      peekTimer = setTimeout(duck, 35000);
    }
    scheduleNext(6000 + Math.random() * 6000);
    const pat = (e) => {
      e.preventDefault();
      if (!room.classList.contains('potchi-up')) return;
      upUntil = Math.max(upUntil, Date.now() + 5000); // pats make Potchi stay a bit longer
      dog.classList.remove('patted'); void dog.getBoundingClientRect();
      dog.classList.add('patted');
      clearTimeout(timer);
      timer = setTimeout(() => dog.classList.remove('patted'), 1300);
      Sound.play('ding');
      for (let i = 0; i < 3; i++) {
        const heart = document.createElementNS(NS, 'path');
        const x = 300 + i * 20 + (Math.random() * 10 - 5), y = 590 - i * 6;
        heart.setAttribute('d', `M${x} ${y + 6} c-9 -6 -6 -13 0 -8 c6 -5 9 2 0 8z`);
        heart.setAttribute('fill', ['#ff5c9a', '#ff8ab5', '#ff3b6b'][i]);
        heart.setAttribute('class', 'dog-heart');
        heart.style.animationDelay = (i * 0.15) + 's';
        hearts.append(heart);
        setTimeout(() => heart.remove(), 1800 + i * 150);
      }
    };
    dog.addEventListener('click', pat);
    dog.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') pat(e); });
  })();

  // =========================================================================
  // The tower's power button
  // =========================================================================
  (function () {
    const btn = $('#pwr-btn');
    if (!btn) return;
    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const on = OS.pressPower();
      btn.setAttribute('aria-label', on ? 'Power button: turn the computer off' : 'Power button: turn the computer on');
    };
    btn.addEventListener('click', press);
    btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') press(e); });
  })();

  // =========================================================================
  // Fish tank: click (or Enter) to sprinkle food; the fish swim up and eat it
  // =========================================================================
  (function () {
    const tank = $('#aquarium');
    const food = $('#tank-food');
    if (!tank || !food) return;
    const water = food.parentNode;
    const NS = 'http://www.w3.org/2000/svg';
    const fishes = $$('.fish-feed', tank);
    let flakes = [];
    let raf = null;
    let last = 0;
    const toWater = (x, y) => {
      const m = water.getScreenCTM ? water.getScreenCTM() : null;
      return m ? new DOMPoint(x, y).matrixTransform(m.inverse()) : null;
    };
    function step() {
      flakes.forEach((f) => {
        if (f.eaten) return;
        if (f.y < f.floor) f.y = Math.min(f.floor, f.y + f.vy);
        else if (!f.settled) { f.settled = true; setTimeout(() => { f.el.style.opacity = '0'; setTimeout(() => f.el.remove(), 900); }, 7000); }
        f.sway += 0.04;
        f.cx = f.x + (f.settled ? 0 : Math.sin(f.sway) * 1.4);
        f.el.setAttribute('cx', f.cx.toFixed(1));
        f.el.setAttribute('cy', f.y.toFixed(1));
      });
      flakes = flakes.filter((f) => f.el.isConnected);
      raf = flakes.length ? requestAnimationFrame(step) : null;
    }
    function release(wrap) {
      const fish = wrap.firstElementChild;
      wrap.style.transition = 'transform 1.6s ease-in-out';
      wrap.style.transform = 'translate(0px, 0px)';
      wrap._off = { x: 0, y: 0 };
      wrap._busy = false;
      setTimeout(() => { if (!wrap._busy) fish.style.animationPlayState = ''; }, 1600);
    }
    function chase(wrap, bites) {
      const target = flakes.find((f) => !f.claimed && !f.eaten && f.el.isConnected);
      if (!target || bites >= 3) { release(wrap); return; }
      target.claimed = true;
      wrap._busy = true;
      const fish = wrap.firstElementChild;
      fish.style.animationPlayState = 'paused';
      const r = fish.getBoundingClientRect();
      const p = toWater(r.left + r.width / 2, r.top + r.height / 2);
      if (!p) { release(wrap); return; }
      const dur = isReduced() ? 300 : 1100;
      // aim where the flake will be when the fish gets there
      const aheadY = Math.min(target.floor, target.y + target.vy * (dur / 16.7));
      const off = wrap._off || { x: 0, y: 0 };
      off.x += target.x - p.x;
      off.y += aheadY - p.y;
      wrap._off = off;
      wrap.style.transition = `transform ${dur}ms ease-in-out`;
      wrap.style.transform = `translate(${off.x.toFixed(1)}px, ${off.y.toFixed(1)}px)`;
      setTimeout(() => {
        target.eaten = true;
        target.el.remove();
        pop('heart', target.x, aheadY - 4);
        setTimeout(() => chase(wrap, bites + 1), 250);
      }, dur);
    }
    // little effects in the water: a heart when a fish eats, bubbles, a speech line
    function pop(kind, x, y, text) {
      let el;
      if (kind === 'heart') {
        el = document.createElementNS(NS, 'path');
        el.setAttribute('d', 'M0 2.4C-4.8 -0.8 -3.2 -4.8 0 -2.4C3.2 -4.8 4.8 -0.8 0 2.4Z');
        el.setAttribute('fill', '#ff5c9a');
      } else if (kind === 'bubble') {
        el = document.createElementNS(NS, 'circle');
        el.setAttribute('r', (1 + Math.random() * 1.4).toFixed(1));
        el.setAttribute('fill', 'none'); el.setAttribute('stroke', '#dff6ff'); el.setAttribute('stroke-width', '0.7');
      } else {
        el = document.createElementNS(NS, 'text');
        el.setAttribute('text-anchor', 'middle'); el.setAttribute('font-size', '9');
        el.setAttribute('font-family', "'Comic Sans MS', 'Segoe Print', cursive");
        el.setAttribute('fill', '#fff'); el.setAttribute('stroke', '#0e2a4a'); el.setAttribute('stroke-width', '2'); el.setAttribute('paint-order', 'stroke');
        el.textContent = text;
      }
      el.setAttribute('class', 'tank-pop tp-' + kind);
      el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      food.append(el);
      setTimeout(() => el.remove(), kind === 'say' ? 2600 : 1800);
    }
    // overfeeding: after a few sprinkles in a short while the fish are stuffed
    let recent = [];
    let fullUntil = 0;
    const FULL_LINES = ['we\u2019re full!! \u{1F41F}', 'no more pls', '*burp*', 'ok we\u2019re good :)'];
    function feed(e) {
      const now = performance.now();
      if (now - last < 800) return;
      last = now;
      Sound.play('click');
      recent = recent.filter((t) => now - t < 30000).concat(now);
      const full = now < fullUntil || recent.length > 4;
      if (full && now >= fullUntil) fullUntil = now + 20000;
      // sprinkle where you clicked (keyboard: anywhere along the top)
      let cx = null;
      if (e && e.clientX) { const p = toWater(e.clientX, e.clientY); if (p) cx = Math.max(246, Math.min(334, p.x)); }
      const n = 5 + Math.floor(Math.random() * 3);
      for (let k = 0; k < 4; k += 1) setTimeout(() => pop('bubble', 250 + Math.random() * 80, 470 + Math.random() * 14), k * 180);
      for (let i = 0; i < n; i += 1) {
        const x = cx === null ? 238 + Math.random() * 104 : cx - 14 + Math.random() * 28;
        const el = document.createElementNS(NS, 'circle');
        el.setAttribute('r', (0.9 + Math.random() * 0.8).toFixed(2));
        el.setAttribute('class', 'flake');
        food.append(el);
        flakes.push({ el, x, cx: x, y: 425 - Math.random() * 6, vy: isReduced() ? 0.6 : 0.09 + Math.random() * 0.07, sway: Math.random() * 6.3, floor: 484 + Math.random() * 4 });
      }
      if (!raf) raf = requestAnimationFrame(step);
      if (full) {
        pop('say', 290, 444, FULL_LINES[Math.floor(Math.random() * FULL_LINES.length)]);
        roomSay('The fish are full. They ignore the food for now.');
        return;
      }
      fishes.forEach((wrap, i) => { if (!wrap._busy) setTimeout(() => chase(wrap, 0), 450 + i * 380); });
      roomSay('You sprinkled some food. The fish swim up to eat it.');
    }
    tank.addEventListener('click', feed);
    tank.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); feed(); } });
  })();

  // =========================================================================
  // The speaker on the desk: click it to mute, turn its VOL knob for volume
  // =========================================================================
  (function () {
    const speaker = $('#speaker');
    const knob = $('#spk-knob');
    if (!speaker || !knob) return;
    const pointer = $('.spk-pointer', knob);
    function paint() {
      const v = Math.round(Music.volume * 100);
      pointer.style.transform = `rotate(${(-135 + Music.volume * 270).toFixed(0)}deg)`;
      knob.setAttribute('aria-valuenow', String(v));
      knob.setAttribute('aria-valuetext', Music.muted ? `${v}%, muted` : `${v}%`);
      speaker.setAttribute('aria-pressed', String(Music.muted));
      room.classList.toggle('music-muted', Music.muted);
    }
    const nudge = (d) => { Music.setVolume(Math.round((Music.volume + d) * 20) / 20); };
    Music.on(paint);
    paint();

    const mute = () => { Sound.play('click'); Music.toggleMute(); };
    speaker.addEventListener('click', (e) => { if (!suppressClick) { e.preventDefault(); mute(); } });
    speaker.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mute(); } });

    // knob: drag up/down, scroll, arrow keys, or click to step up (wraps back to quiet)
    let drag = null;
    knob.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      drag = { y: e.clientY, v: Music.volume, moved: false };
      knob.setPointerCapture(e.pointerId);
    });
    knob.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = drag.y - e.clientY;
      if (Math.abs(dy) > 3) drag.moved = true;
      if (drag.moved) Music.setVolume(drag.v + dy / 120);
    });
    const endKnob = (e) => {
      if (drag && !drag.moved && e.type === 'pointerup') Music.setVolume(Music.volume >= 0.99 ? 0.2 : Math.min(1, Math.round((Music.volume + 0.2) * 5) / 5));
      drag = null;
    };
    knob.addEventListener('pointerup', endKnob);
    knob.addEventListener('pointercancel', endKnob);
    knob.addEventListener('click', (e) => e.stopPropagation());
    knob.addEventListener('wheel', (e) => { e.preventDefault(); nudge(e.deltaY < 0 ? 0.05 : -0.05); }, { passive: false });
    knob.addEventListener('keydown', (e) => {
      const step = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.2, PageDown: -0.2 }[e.key];
      if (step) { e.preventDefault(); nudge(step); }
      else if (e.key === 'Home') { e.preventDefault(); Music.setVolume(0); }
      else if (e.key === 'End') { e.preventDefault(); Music.setVolume(1); }
      else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); mute(); }
    });
  })();

  OS.hooks.cd = {
    current: CDDrive.current,
    discs: CDDrive.discs,
    insert: CDDrive.insert,
    eject: CDDrive.eject,
    playTrack: (i) => { Music.warm(); Player.show(); Music.track(i); },
    toggle: () => { Player.show(); Music.toggle(); },
    length: (t) => { const s = Math.round(Music.length(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
  };

  // =========================================================================
  // Phones: the room is just a backdrop, so open straight to the desktop.
  // (Not when someone followed a link to a section like #projects.)
  // =========================================================================
  if (window.matchMedia('(max-width: 700px)').matches && (!location.hash || location.hash === '#room')) {
    OS.openDesktopDirect();
  }

  // =========================================================================
  // Hash links: #recruiter (and other sections) always work, even from the OS
  // =========================================================================
  // collapsed sections (like #experience) start minimized; clicking a link to one opens it
  window.addEventListener('hashchange', () => {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const details = target && target.querySelector('details');
    if (details) details.open = true;
  });
  window.addEventListener('hashchange', () => {
    if (!osRoot.hidden && location.hash && location.hash !== '#room') OS.exitToRecruiter(location.hash);
  });
})();
