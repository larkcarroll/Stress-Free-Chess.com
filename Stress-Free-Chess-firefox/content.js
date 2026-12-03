(() => {
  "use strict";
  const api = globalThis.browser ?? globalThis.chrome;
  const BOT_NAMES = [
    "Cliffe",
    "Wolf",
    "Brett",
    "Quade",
    "Quintin",
    "Zach",
    "Seth",
    "Chad",
    "Derek",
    "Eric",
    "Finn",
    "Rick",
    "Troy",
    "Wayne",
    "Xavier",
    "Adam",
    "Dennis",
    "Brad",
    "Connor",
    "Kevin",
    "John",
    "Tony",
    "Victor",
    "Zim",
    "Gunner",
    "Steel",
    "Arnold",
    "Vinny",
    "Chet",
    "Ivan",
    "Erik",
    "Reed",
    "Wade",
    "Xander",
    "Mike",
    "Dave",
    "Minh",
    "Gabe",
    "Zane",
    "Calvin",
    "Crusher",
    "Moe",
    "Hank",
    "Don",
    "Pheonix",
    "Kurt",
    "Jim",
    "Shark",
    "Stone",
    "Rip",
    "Joe",
    "Tyler",
    "Andy",
    "Rock",
    "Cory",
    "Vitaliy",
    "Kyle",
    "Quinn",
    "Vladimir",
    "Adrian",
    "Ian",
    "Ringo",
    "Dan",
    "Jeff",
    "Ted",
    "Chris",
    "Colin",
    "Doug",
    "Gary",
    "Grant",
    "Greg",
    "Jerry",
    "Jon",
    "Keith",
    "Mark",
    "Matt",
    "Nate",
    "Paul",
    "Scott",
    "Steve",
    "Tom",
    "Yahn",
    "Alfred",
    "Bill",
    "Brandon",
    "Dean",
    "Dustin",
    "Ethan",
    "Harold",
    "Henry",
    "Irving",
    "Jason",
    "Josh",
    "Martin",
    "Nick",
    "Norm",
    "Orin",
    "Pat",
    "Perry",
    "Ron",
    "Shawn",
    "Tim",
    "Will",
    "Wyatt",
    "Albert",
    "Allen",
    "Bert",
    "Bob",
    "Cecil",
    "Clarence",
    "Elliot",
    "Elmer",
    "Ernie",
    "Eugene",
    "Fergus",
    "Ferris",
    "Frank",
    "Frasier",
    "Fred",
    "George",
    "Graham",
    "Harvey",
    "Irwin",
    "Lester",
    "Marvin",
    "Neil",
    "Niles",
    "Oliver",
    "Opie",
    "Toby",
    "Ulric",
    "Ulysses",
    "Uri",
    "Waldo",
    "Wally",
    "Walt",
    "Wesley",
    "Yanni",
    "Yogi",
    "Yuri",
  ];
  const BOT_PREFIX = "BOT ";
  const HIDE_CLASS = "sfc-hide";
  const PENDING_CLASS = "sfc-pending";
  const MINE_CLASS = "sfc-mine";
  const NAME_SLOT = "sfc-name-slot";
  const RATING_SLOT = "sfc-rating-slot";
  const AVATAR_SLOT = "sfc-avatar-slot";
  const GENERIC_TITLE = "Chess.com";
  const PLAYER_BLOCKS = ".board-layout-player, .player-component";
  const SIDE_AREAS = "#board-layout-sidebar, [class*='chat']";
  const GAME_OVER = '[class*="game-over-modal"], [data-cy^="game-over"], [class*="game-over-review"]';
  const GAME_CONTROLS =
    '[data-cy*="resign" i], [data-cy*="abort" i], [aria-label="resign" i], [aria-label="abort" i], [title="resign" i], [title="abort" i]';
  const EVAL_BAR = '#evaluation, [class*="evaluation-bar"]';
  const CLOCK_TEXT = /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.(\d))?$/;
  const PENDING_MAX_MS = 1500;
  const SKIP =
    '[class*="clock"], [class*="captured"], [class*="material"], [class*="move-list"], wc-simple-move-list, ' +
    '[class*="vertical-move-list"], #board, .board, wc-chess-board, input, textarea, [contenteditable="true"], script, style, noscript';
  const RATING_EL = '[class*="rating"], [data-test-element*="rating"], [data-cy*="rating"]';
  const CHANGE_AREAS =
    '#board-layout-sidebar, [class*="game-over"], #user-popover, [class*="user-popover"], [class*="rating"]';
  const SIGNED = /(^|[\s(\[\/|:·•,])([+\-−–±])\s?(\d{1,3})(?=$|[\s)\]\/|,·•])/g;
  const NAME_WITH_RATING = /([\p{L}\d_\-])(\s*)\((\d{3,4})\)/gu;
  const JUST_A_NUMBER = /^[\s(]*[+\-−–±]?\s?\d{1,4}[\s)]*$/;
  const LONE_RATING = /^\(?(?:[+\-−–±]\s?\d{1,3}|\d{3,4})\)?$/;
  const RATING_IN_TEXT = /\b(rating|elo|rated at)(\s*:?\s*)\d{3,4}\b/gi;
  const RATING_LABEL =
    /\b(rating|ratings|elo|bullet|blitz|rapid|daily|classical|puzzles?|puzzle rush|tactics|chess ?960|bughouse|crazyhouse|king of the hill|3 check|three check|highest|lowest|peak|best|current|rated)\b/i;
  const NO_TOUCH = "#sidebar-main-menu, #mobile-toolbar, footer, #navigation-footer";
  let enabled = true;
  let hideRatings = false;
  let hiding = false;
  let dailyHiding = false;
  let pending = false;
  let pendingSince = 0;
  let myName = null;
  let opponentName = null;
  let opponentRating = null;
  let finishedKey = null;
  let savedTitle = null;
  const botFor = new Map();
  const botMap = new Map();
  const ratingMap = new Map();
  const clockState = new WeakMap();
  let lastSteadyTick = 0;
  api.storage.local.get(["enabled", "hideRatings"]).then((s) => {
    enabled = s.enabled !== false;
    setHideRatings(s.hideRatings === true);
    run();
  });
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if ("enabled" in changes) enabled = changes.enabled.newValue !== false;
    if ("hideRatings" in changes) setHideRatings(changes.hideRatings.newValue === true);
    run();
  });
  function setHideRatings(on) {
    if (on === hideRatings) return;
    hideRatings = on;
    updatePageClasses();
    if (on) {
      if (document.body) scanRatings(document.body);
    } else restore(ratingMap);
  }
  function updatePageClasses() {
    const root = document.documentElement;
    root.classList.toggle("sfc-ratings", hideRatings);
    root.classList.toggle("sfc-chartpage", hideRatings && isChartPage());
  }
  const path = () => location.pathname;
  const isLivePage = () => /^\/(game\/live\/|game\/\d|play\/online(\/|$)|variants\/)/.test(path());
  const isDailyPage = () => /^\/(game\/daily\/|daily\/game\/)/.test(path());
  const isChartPage = () =>
    !/^\/(game|analysis|play|variants|puzzles\/(rush|battle)|daily\/game)\b/.test(path());
  const reviewInUrl = () =>
    /^\/analysis/.test(path()) || /[?&]tab=(review|analysis|explore)\b/i.test(location.search);
  const visible = (el) => el.getClientRects().length > 0;
  const anyVisible = (sel) => Array.from(document.querySelectorAll(sel)).some(visible);
  const setClass = (el, cls, on = true) => el.classList.toggle(cls, on);
  function leafMost(root, sel, test) {
    return Array.from(root.querySelectorAll(sel)).filter(
      (el) => !el.querySelector(sel) && (!test || test(el)),
    );
  }
  function textNodes(root) {
    if (root.nodeType === 3) return [root];
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n);
    return out;
  }
  function origValue(n) {
    let v = n.nodeValue;
    for (const map of [botMap, ratingMap]) {
      const r = map.get(n);
      if (r && v === r.now) v = r.orig;
    }
    return v;
  }
  const realText = (el) => textNodes(el).map(origValue).join("").trim();
  function replaceText(map, node, fn) {
    const cur = node.nodeValue;
    const now = fn(cur);
    if (now === cur) return;
    const r = map.get(node);
    map.set(node, {
      orig: r && cur === r.now ? r.orig : cur,
      now: now,
    });
    node.nodeValue = now;
  }
  function restore(map) {
    for (const [n, { orig: orig, now: now }] of map)
      if (n.isConnected && n.nodeValue === now) n.nodeValue = orig;
    map.clear();
  }
  const maskSigned = (t) => t.replace(SIGNED, (_, pre, sign) => `${pre}${sign}?`);
  function findMyName() {
    const el = document.querySelector(
      'a[data-user-activity-key="profile"] h2, a[data-user-activity-key="profile"] .sidebar-link-text',
    );
    if (el && el.textContent.trim()) return el.textContent.trim().toLowerCase();
    try {
      const u = window.wrappedJSObject?.context?.user?.username;
      if (u) return String(u).toLowerCase();
    } catch (_) {}
    return null;
  }
  const botName = () => BOT_PREFIX + (botFor.get(opponentName) || "Bot");
  function scanRatings(root) {
    if (!hideRatings || !root) return;
    const el = root.nodeType === 3 ? root.parentElement : root;
    if (!el || el.nodeType !== 1 || el.closest(SKIP)) return;
    const cands = new Set(el.querySelectorAll(RATING_EL));
    const up = el.closest(RATING_EL);
    if (up) cands.add(up);
    for (const r of cands) {
      if (r.querySelector(RATING_EL) || r.closest(SKIP)) continue;
      const t = realText(r);
      if (!/\d/.test(t)) continue;
      if (JUST_A_NUMBER.test(t)) {
        const signed = /[+\-−–±]/.test(t);
        for (const n of textNodes(r))
          replaceText(ratingMap, n, (v) => v.replace(/\d{1,4}/g, signed ? "?" : "???"));
      } else if (t.length <= 30) {
        for (const n of textNodes(r)) {
          replaceText(ratingMap, n, (v) => maskSigned(v).replace(/(?<![\d,.])\d{3,4}(?![\d,.])/g, "???"));
        }
      }
    }
    for (const n of textNodes(root)) {
      const p = n.parentElement;
      if (!p || p.closest(SKIP) || p.closest(NO_TOUCH)) continue;
      replaceText(ratingMap, n, (v) => v.replace(NAME_WITH_RATING, (_, c, sp) => `${c}${sp}(???)`));
      replaceText(ratingMap, n, (v) => v.replace(RATING_IN_TEXT, (_, label, sep) => `${label}${sep}???`));
      if (p.closest(CHANGE_AREAS)) replaceText(ratingMap, n, maskSigned);
      const t = origValue(n).trim();
      if (LONE_RATING.test(t) && nextToRatingLabel(p)) {
        const signed = /[+\-−–±]/.test(t);
        replaceText(ratingMap, n, (v) => v.replace(/\d{1,4}/g, signed ? "?" : "???"));
      } else if (/^\(\d{3,4}\)$/.test(t) || (/^\d{3,4}$/.test(t) && followsUsername(n))) {
        replaceText(ratingMap, n, (v) => v.replace(/\d{3,4}/, "???"));
      }
    }
  }
  const USERNAME_EL = '[class*="username"], [data-test-element*="username"], a[href*="/member/"]';
  function followsUsername(textNode) {
    let node = textNode;
    for (let level = 0; level < 3 && node; level++, node = node.parentElement) {
      let prev = node.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.nodeValue.trim()) prev = prev.previousSibling;
      if (prev && prev.nodeType === 1 && (prev.matches(USERNAME_EL) || prev.querySelector(USERNAME_EL)))
        return true;
      if (prev) return false;
    }
    return false;
  }
  function nextToRatingLabel(el) {
    let node = el;
    for (let i = 0; i < 4 && node && node !== document.body; i++, node = node.parentElement) {
      const t = textNodes(node).map(origValue).join(" ").replace(/\s+/g, " ").trim();
      if (t.length > 60) return false;
      if (RATING_LABEL.test(t)) return true;
    }
    return false;
  }
  function markGraphs() {
    if (!hideRatings || !isChartPage()) return;
    for (const g of document.querySelectorAll("svg, canvas")) {
      if (g.classList.contains("sfc-graph")) continue;
      if (g.parentElement?.closest("svg")) continue;
      if (
        g.closest(SKIP) ||
        g.closest(NO_TOUCH) ||
        g.closest('[class*="board"], [class*="avatar"], [class*="flag"], [class*="icon"], button')
      )
        continue;
      const r = g.getBoundingClientRect();
      let isGraph = false;
      if (g.tagName.toLowerCase() === "svg") {
        const labels = Array.from(g.querySelectorAll("text, tspan")).filter(
          (t) => !t.querySelector("tspan") && /^\d{3,4}$/.test(t.textContent.trim().replace(/,/g, "")),
        );
        const lines = g.querySelectorAll("path, polyline, line, circle").length;
        const big = r.width >= 150 && r.height >= 60;
        const sparkline = r.width >= 60 && r.height >= 12 && r.width / r.height >= 2.2;
        isGraph = labels.length >= 2 || (lines >= 1 && (big || sparkline));
      } else {
        isGraph = r.width >= 150 && r.height >= 60;
      }
      if (isGraph) g.classList.add("sfc-graph");
    }
  }
  const CATEGORY = /^(daily|rapid|blitz|bullet)\b/i;
  const SECTION_STOP =
    "body, main, #profile-layout, #profile-main, #profile-sidebar, .layout-column-one, .layout-column-two, .base-container, .base-layout";
  function hideRatingSections() {
    if (!hideRatings || !isChartPage() || !document.body) return;
    const labelEls = [];
    for (const n of textNodes(document.body)) {
      const t = n.nodeValue.trim();
      if (t.length > 20 || !CATEGORY.test(t)) continue;
      const p = n.parentElement;
      if (!p || p.closest(NO_TOUCH) || p.closest(SKIP) || p.closest(".sfc-section")) continue;
      labelEls.push({
        el: p,
        cat: t.match(CATEGORY)[1].toLowerCase(),
      });
    }
    if (labelEls.length < 3) return;
    const done = new Set();
    for (const { el: el } of labelEls) {
      for (
        let a = el.parentElement, i = 0;
        a && i < 8 && !a.matches(SECTION_STOP);
        a = a.parentElement, i++
      ) {
        const cats = new Set(labelEls.filter((l) => a.contains(l.el)).map((l) => l.cat));
        if (cats.size < 3) continue;
        if (done.has(a)) break;
        done.add(a);
        const text = textNodes(a).map(origValue).join(" ");
        const ratings = (text.match(/(?<![\d,.:])\d{3,4}(?![\d,.:])/g) || []).length;
        if (ratings < 2 || a.querySelector('a[href*="/game/"]')) break;
        let section = a;
        while (
          section.parentElement &&
          !section.parentElement.matches(SECTION_STOP) &&
          section.parentElement.children.length <= 3 &&
          !section.parentElement.querySelector('a[href*="/game/"]')
        ) {
          section = section.parentElement;
        }
        section.classList.add("sfc-section");
        break;
      }
    }
  }
  function nameInBlock(block) {
    const els = leafMost(block, '[data-test-element="user-tagline-username"], [class*="username"]', (el) =>
      realText(el),
    );
    if (els.length)
      return {
        name: realText(els[0]),
        els: els,
      };
    const link = block.querySelector('a[href*="/member/"]');
    const m = link && link.getAttribute("href").match(/\/member\/([^/?#]+)/i);
    if (m)
      return {
        name: decodeURIComponent(m[1]),
        els: [],
      };
    const img = block.querySelector('img[alt^="Avatar of "]');
    if (img)
      return {
        name: img.alt.slice("Avatar of ".length).trim(),
        els: [],
      };
    return null;
  }
  function classifyBlocks() {
    if (!myName) myName = findMyName();
    const s = {
      iAmPlayer: false,
      known: false,
      opp: null,
      rating: null,
      oppBlocks: [],
      clocks: [],
    };
    for (const block of document.querySelectorAll(PLAYER_BLOCKS)) {
      const found = nameInBlock(block);
      let mine;
      if (myName && found) {
        s.known = true;
        mine = found.name.toLowerCase().split(/\s+/).includes(myName);
      } else if (!myName) {
        mine = !!block.closest("#board-layout-player-bottom, .player-bottom");
      } else {
        mine = false;
      }
      setClass(block, MINE_CLASS, mine);
      if (mine) s.iAmPlayer = true;
      else if (found) {
        s.opp = found.name.split(/\s+/).pop();
        for (const el of found.els) setClass(el, NAME_SLOT);
        for (const el of leafMost(block, '[class*="rating"]', (el) => /^\(?\d{2,4}\)?$/.test(realText(el)))) {
          setClass(el, RATING_SLOT);
          s.rating = realText(el).replace(/\D/g, "");
        }
        for (const el of leafMost(block, '[class*="avatar"], img[alt^="Avatar of"]'))
          setClass(el, AVATAR_SLOT);
        s.oppBlocks.push(block);
      }
    }
    s.clocks = Array.from(document.querySelectorAll('[class*="clock"]')).filter(
      (el) =>
        el.closest(PLAYER_BLOCKS + ", #board-layout-main") && !el.parentElement.closest('[class*="clock"]'),
    );
    return s;
  }
  function controlsVisible() {
    if (anyVisible(GAME_CONTROLS)) return true;
    for (const b of document.querySelectorAll("button")) {
      if (/^(resign|abort)$/i.test(b.textContent.trim()) && visible(b)) return true;
    }
    return false;
  }
  function clockSeconds(text) {
    const m = text.trim().match(CLOCK_TEXT);
    if (!m) return null;
    const [, a, b, c, tenth] = m;
    const secs = c !== undefined ? +a * 3600 + +b * 60 + +c : +a * 60 + +b;
    return secs + (tenth ? +tenth / 10 : 0);
  }
  const trackedClocks = new Set();
  function noteClockChange(el) {
    let clock = el.closest('[class*="clock"]');
    if (!clock) return;
    while (clock.parentElement && clock.parentElement.closest('[class*="clock"]')) {
      clock = clock.parentElement.closest('[class*="clock"]');
    }
    const secs = clockSeconds(clock.textContent);
    if (secs === null) return;
    const now = performance.now();
    const prev = clockState.get(clock);
    if (prev && secs === prev.secs) return;
    let streak = 0;
    if (prev && !prev.otherChanged) {
      const dt = (now - prev.t) / 1e3;
      const drop = prev.secs - secs;
      streak = drop > 0 && Math.abs(drop - dt) <= 0.4 ? prev.streak + 1 : 0;
    }
    clockState.set(clock, {
      secs: secs,
      t: now,
      streak: streak,
      otherChanged: false,
    });
    for (const other of trackedClocks) {
      if (!other.isConnected) {
        trackedClocks.delete(other);
        continue;
      }
      const st = other !== clock && clockState.get(other);
      if (st) st.otherChanged = true;
    }
    trackedClocks.add(clock);
    if (streak >= 3) lastSteadyTick = Date.now();
  }
  const clockRunning = () => Date.now() - lastSteadyTick < 2500;
  function pageSaysFinished() {
    const url = document.querySelector('meta[property="og:url"]')?.content;
    const desc = document.querySelector('meta[property="og:description"]')?.content || "";
    if (!url) return false;
    const strip = (u) => u.replace(/[?#].*$/, "").replace(/\/$/, "");
    return (
      strip(url) === strip(location.origin + location.pathname) &&
      /\b(won|drawn|draw|aborted|abandoned|stalemate)\b/i.test(desc)
    );
  }
  const evalBarShown = () =>
    Array.from(document.querySelectorAll(EVAL_BAR)).some((el) => visible(el) && el.children.length > 0);
  function decide(s) {
    if (!enabled || !isLivePage() || reviewInUrl()) return false;
    if (s.known && !s.iAmPlayer) return false;
    const clockTexts = s.clocks.map((c) => c.textContent.trim());
    if (clockTexts.some((t) => /\d\s*(d|h|days?|hours?|hrs?)\b/i.test(t))) return false;
    const key = `${s.opp}|${clockTexts.join("|")}`;
    if (anyVisible(GAME_OVER)) {
      finishedKey = key;
      return false;
    }
    if (evalBarShown()) return false;
    if (!s.opp) return null;
    if (controlsVisible() || clockRunning()) return true;
    if (pageSaysFinished()) return false;
    const fresh =
      clockTexts.length >= 2 && clockTexts.every((t) => t === clockTexts[0] && clockSeconds(t) !== null);
    if (fresh && key !== finishedKey) return true;
    return pending ? null : false;
  }
  function decideDaily(s) {
    if (!enabled || !isDailyPage() || reviewInUrl()) return false;
    if (!s.known || !s.iAmPlayer) return false;
    if (anyVisible(GAME_OVER) || evalBarShown() || pageSaysFinished()) return false;
    return true;
  }
  function maskDailyRatings() {
    const barRatings = new Set();
    for (const block of document.querySelectorAll(PLAYER_BLOCKS)) {
      for (const el of leafMost(block, '[class*="rating"]', (el) => /^\(?\d{2,4}\)?$/.test(realText(el)))) {
        barRatings.add(realText(el).replace(/\D/g, ""));
        for (const n of textNodes(el)) replaceText(botMap, n, (t) => t.replace(/\d{2,4}/, "???"));
      }
    }
    for (const area of document.querySelectorAll(SIDE_AREAS)) {
      for (const n of textNodes(area)) {
        const p = n.parentElement;
        if (!p || p.closest(SKIP)) continue;
        replaceText(botMap, n, (t) => t.replace(NAME_WITH_RATING, (_, c, sp) => `${c}${sp}(???)`));
        if (p.closest("[class*='chat']")) continue;
        replaceText(botMap, n, maskSigned);
        const t = n.nodeValue.trim().replace(/[()]/g, "");
        if (barRatings.has(t)) replaceText(botMap, n, (v) => v.replace(/\d{2,4}/, "???"));
      }
    }
  }
  function nameRegex(name) {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\w-])${esc}(?![\\w-])(\\s*\\((?:\\d+|\\?\\?\\?)\\))?`, "gi");
  }
  function swapPlayerBars(oppBlocks) {
    for (const block of oppBlocks) {
      for (const el of block.querySelectorAll("." + NAME_SLOT)) {
        let first = true;
        for (const n of textNodes(el)) {
          if (!origValue(n).trim()) continue;
          const isFirst = first;
          first = false;
          replaceText(botMap, n, (t) => (isFirst ? t.replace(/\S[\s\S]*\S|\S/, botName()) : ""));
        }
      }
      for (const el of block.querySelectorAll("." + RATING_SLOT)) {
        for (const n of textNodes(el)) replaceText(botMap, n, (t) => t.replace(/\d{2,4}/, "???"));
      }
    }
  }
  function swapSidebar() {
    const nameRe = opponentName && opponentName.length >= 3 ? nameRegex(opponentName) : null;
    const ratingRe = opponentRating ? new RegExp(`^\\(?${opponentRating}\\)?$`) : null;
    for (const area of document.querySelectorAll(SIDE_AREAS)) {
      for (const n of textNodes(area)) {
        const p = n.parentElement;
        if (!p || p.closest(SKIP)) continue;
        if (nameRe) {
          replaceText(botMap, n, (t) =>
            t.replace(nameRegex(opponentName), (_, r) => botName() + (r ? " (???)" : "")),
          );
        }
        if (!p.closest("[class*='chat']")) replaceText(botMap, n, maskSigned);
        if (ratingRe && ratingRe.test(n.nodeValue.trim()))
          replaceText(botMap, n, (t) => t.replace(/\d{2,4}/, "???"));
      }
      for (const img of area.querySelectorAll('img[alt^="Avatar of "]')) {
        const who = img.alt.slice("Avatar of ".length).trim();
        setClass(img, AVATAR_SLOT, !!opponentName && who.toLowerCase() === opponentName.toLowerCase());
      }
    }
  }
  function hideInTitle() {
    const t = document.title;
    if (t === GENERIC_TITLE) return;
    const mentions = opponentName && nameRegex(opponentName).test(t);
    if (mentions || /\svs\.?\s/i.test(t)) {
      savedTitle = t;
      document.title = GENERIC_TITLE;
    }
  }
  function restoreTitle() {
    if (savedTitle && document.title === GENERIC_TITLE) document.title = savedTitle;
    savedTitle = null;
  }
  function setPending(on) {
    pending = on;
    if (on) pendingSince = Date.now();
    document.documentElement.classList.toggle(PENDING_CLASS, on);
  }
  function run() {
    const s = classifyBlocks();
    if (s.opp && s.opp !== opponentName) {
      opponentName = s.opp;
      if (!botFor.has(opponentName))
        botFor.set(opponentName, BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)]);
    }
    if (s.rating) opponentRating = s.rating;
    let h = decide(s);
    if (h === null && pending && Date.now() - pendingSince > PENDING_MAX_MS) h = false;
    if (h !== null && pending) setPending(false);
    if (h === null) h = false;
    const d = !h && decideDaily(s);
    if (h !== hiding || d !== dailyHiding) {
      if (!h && hiding) restoreTitle();
      if (!h && !d) restore(botMap);
      hiding = h;
      dailyHiding = d;
      document.documentElement.classList.toggle(HIDE_CLASS, h);
    }
    if (hiding) {
      swapPlayerBars(s.oppBlocks);
      swapSidebar();
      hideInTitle();
    }
    if (dailyHiding) maskDailyRatings();
    updatePageClasses();
    markGraphs();
    hideRatingSections();
    for (const map of [botMap, ratingMap]) for (const n of map.keys()) if (!n.isConnected) map.delete(n);
  }
  if (isLivePage() && !reviewInUrl()) setPending(true);
  new MutationObserver((mutations) => {
    let other = false;
    for (const m of mutations) {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!el) continue;
      if (hideRatings) {
        if (m.type === "childList") m.addedNodes.forEach(scanRatings);
        else if (m.type === "characterData") scanRatings(m.target);
      }
      if (m.type === "attributes" && m.target === document.documentElement) {
        updatePageClasses();
        continue;
      }
      if (el.closest('[class*="clock"]')) {
        if (m.type !== "attributes") noteClockChange(el);
        continue;
      }
      if (m.type === "attributes" && !el.closest(PLAYER_BLOCKS)) continue;
      other = true;
    }
    if (other) run();
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class"],
  });
  setInterval(run, 500);
  document.addEventListener("DOMContentLoaded", () => {
    if (hideRatings) scanRatings(document.body);
    run();
  });
  window.addEventListener("popstate", run);
})();
