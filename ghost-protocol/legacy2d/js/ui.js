/* Ghost Protocol - terminal panel + map glue */
(function () {
  'use strict';

  const SAVE_KEY = 'gp_save_v1';
  const app = document.getElementById('app');
  const term = document.getElementById('term');
  const form = document.getElementById('form');
  const input = document.getElementById('input');
  const promptEl = document.getElementById('prompt');
  const chipsEl = document.getElementById('chips');
  const closeBtn = document.getElementById('closeterm');
  const CHIPS = ['scan', 'status', 'ls', 'bruteforce', 'disconnect', 'help', 'clear'];

  let state = load() || GP.newState();
  let busy = false;
  let view = null;
  const history = [];
  let hIdx = 0;

  function load() {
    try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function esc(t) {
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function decorate(t) {
    return esc(t).replace(/(\b\d{1,3}(?:\.\d{1,3}){3}\b)|(\b[\w-]+\.(?:txt|log|db|cfg)\b)/g, function (m, ip, file) {
      const cmd = ip ? 'connect ' + ip : 'cat ' + file;
      return '<span class="tap" data-cmd="' + cmd + '">' + m + '</span>';
    });
  }

  function addLine(text, cls, isHtml) {
    const el = document.createElement('div');
    el.className = 'ln ' + (cls || 'out');
    if (isHtml) el.innerHTML = text; else el.textContent = text;
    term.appendChild(el);
    term.scrollTop = term.scrollHeight;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function setPrompt() { promptEl.textContent = GP.prompt(state); }
  function setBusy(b) {
    busy = b;
    input.disabled = b;
    if (!b) setPrompt();
  }

  async function printLines(lines) {
    for (const l of lines) {
      if (l.d) await sleep(l.d);
      addLine(decorate(l.t), l.c, true);
    }
  }

  function isOpen() { return app.classList.contains('termopen'); }
  function openPanel() {
    app.classList.add('termopen');
    term.scrollTop = term.scrollHeight;
    if (window.matchMedia('(pointer:fine)').matches) input.focus();
  }
  function closePanel() {
    app.classList.remove('termopen');
    input.blur();
  }

  async function exec(cmd) {
    cmd = cmd.trim();
    if (busy || !cmd) return;
    setBusy(true);
    addLine(promptEl.textContent + ' ' + cmd, 'cmd');
    history.push(cmd);
    hIdx = history.length;

    // signal guard: device ke zone me hi connect hoga
    const w = cmd.split(/\s+/);
    if (w[0].toLowerCase() === 'connect' && view) {
      const msg = GPMap.guardConnect(state, view.getZone(), w[1]);
      if (msg) {
        addLine(msg, 'err');
        setBusy(false);
        return;
      }
    }

    const res = GP.run(state, cmd);
    if (res.clear) term.innerHTML = '';
    if (res.reset) {
      term.innerHTML = '';
      if (view) view.resetPos();
      await printLines(GP.bootLines());
    }
    await printLines(res.lines);
    save();
    setBusy(false);
    if (isOpen() && window.matchMedia('(pointer:fine)').matches) input.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const v = input.value;
    input.value = '';
    exec(v);
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' && history.length) {
      hIdx = Math.max(0, hIdx - 1); input.value = history[hIdx] || ''; e.preventDefault();
    } else if (e.key === 'ArrowDown' && history.length) {
      hIdx = Math.min(history.length, hIdx + 1); input.value = history[hIdx] || ''; e.preventDefault();
    }
  });

  term.addEventListener('click', function (e) {
    const t = e.target.closest('.tap');
    if (t) exec(t.getAttribute('data-cmd'));
  });

  closeBtn.addEventListener('click', closePanel);

  CHIPS.forEach(function (c) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = c;
    b.addEventListener('click', function () { exec(c); });
    chipsEl.appendChild(b);
  });

  view = GPView.init({
    state: state,
    isOpen: isOpen,
    onClose: closePanel,
    onHack: function (hs) {
      openPanel();
      exec('connect ' + hs.id);
    },
  });
  window.GP_VIEW = view;

  (async function start() {
    setBusy(true);
    await printLines(GP.bootLines());
    if (state.tick > 0) addLine('[+] Pichla game load hua. Naya shuru karna ho to: reset', 'sys');
    setBusy(false);
  })();
})();
