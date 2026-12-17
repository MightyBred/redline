(function () {
  'use strict';
  var K = window.Kit, P = window.Puzzle;
  var STRIKES = 3;

  var game = K.start({
    key: 'redline',
    name: 'Redline',
    help: '<p>You shook hands on a deal. Then the other side sent over the contract, and they <b>slipped in some changes</b>.</p>' +
      '<p>Compare their clauses with what you agreed. <b>Tap every clause that no longer matches.</b></p>' +
      '<p>Flag a clause that is fine and it costs a strike. Three strikes and you sign it as is.</p>' +
      '<p class="muted">Watch numbers, and small words like “may,” “only” and “or.” Tap a line in your notes to tick it off.</p>'
  });
  var state = game.state;
  var p = P.generate(game.day, K.rng, window.Contracts);
  if (!state.taps) state.taps = [];
  if (!state.ticks) state.ticks = [];

  var app = K.$('app');
  var countNode = K.el('span', { id: 'left' });
  var strikeNode = K.el('span', { id: 'strikes' });
  var timeNode = K.el('span');
  app.appendChild(K.el('h2', { class: 'title', text: p.title }));

  app.appendChild(K.el('h3', { text: 'What you agreed' }));
  var terms = K.el('ul', { id: 'terms' }, p.terms.map(function (t, i) {
    return K.el('li', {}, [K.el('button', { text: t, 'aria-pressed': state.ticks.indexOf(i) >= 0, onclick: function () {
      var at = state.ticks.indexOf(i);
      if (at < 0) state.ticks.push(i); else state.ticks.splice(at, 1);
      this.setAttribute('aria-pressed', at < 0);
      K.persist();
    } })]);
  }));
  app.appendChild(terms);

  app.appendChild(K.el('h3', { text: 'What they sent' }));
  app.appendChild(K.el('div', { class: 'meta', id: 'status' }, [countNode, strikeNode, timeNode]));
  var list = K.el('ol', { id: 'contract' });
  app.appendChild(list);
  var timer = K.timer(timeNode);

  function strikes() { return state.taps.filter(function (i) { return !p.clauses[i].changed; }).length; }
  function found() { return state.taps.length - strikes(); }

  function redline(c) {
    var out = [], last = 0;
    P.diff(c.text, c.good).forEach(function (part) {
      var text = part[1].replace(/^ /, '');
      if (text !== part[1] || (last < 0 && part[0] > 0)) out.push(' ');
      out.push(part[0] ? K.el(part[0] < 0 ? 'del' : 'ins', { text: text }) : text);
      last = part[0];
    });
    return out;
  }

  function tap(i) {
    if (state.done || state.taps.indexOf(i) >= 0) return;
    state.taps.push(i);
    timer.start();
    if (!p.clauses[i].changed) K.toast('That one matches. Strike ' + strikes() + ' of ' + STRIKES + '.');
    if (found() === p.changes) K.finish(true);
    else if (strikes() >= STRIKES) K.finish(false);
    K.persist();
    paint();
    var next = list.querySelector('button[data-i="' + i + '"]');
    if (next) next.focus({ preventScroll: true });
  }

  function paint() {
    list.textContent = '';
    p.clauses.forEach(function (c, i) {
      var tapped = state.taps.indexOf(i) >= 0;
      var cls = 'clause', body, tag = '';
      if (tapped && c.changed) { cls += ' caught'; body = redline(c); tag = 'Caught'; }
      else if (tapped) { cls += ' fine'; body = [c.text]; tag = 'Matches'; }
      else if (state.done && c.changed) { cls += ' missed'; body = redline(c); tag = 'Missed'; }
      else body = [c.text];
      var kids = [K.el('span', { class: 'body' }, body)];
      if (tag) kids.push(K.el('span', { class: 'tag', text: tag }));
      list.appendChild(K.el('li', {}, [K.el('button', { class: cls, 'data-i': i, 'aria-disabled': tapped || !!state.done, onclick: function () { tap(i); } }, kids)]));
    });
    countNode.textContent = found() + ' of ' + p.changes + ' changes caught';
    strikeNode.textContent = '✕'.repeat(strikes()) + '·'.repeat(STRIKES - strikes());
    strikeNode.setAttribute('aria-label', strikes() + ' of ' + STRIKES + ' strikes');
    if (state.done) showResult();
  }

  function showResult() {
    var won = found() === p.changes;
    var k = strikes();
    var line = found() + '/' + p.changes + ' caught · ' + k + (k === 1 ? ' strike' : ' strikes') + ' · ' + K.clock(state.seconds || 0);
    K.result({
      title: won ? (k ? 'Contract fixed' : 'Not a word got past you') : 'You signed it',
      detail: line,
      share: ['🖍️ ' + state.taps.map(function (i) { return p.clauses[i].changed ? '🟩' : '🟥'; }).join(''), line]
    });
  }

  if (!state.done) timer.start();
  paint();
})();
