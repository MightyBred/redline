/* Redline: pick today's contract, slip changes into a few clauses, and diff them for the reveal. */
(function (root) {
  'use strict';

  function shuffle(list, rnd) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = (rnd() * (i + 1)) | 0, t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }

  function changesFor(day) { return [4, 4, 5, 5, 3, 3, 4][(((day - 1) % 7) + 7) % 7]; }

  function generate(day, makeRng, contracts) {
    var rnd = makeRng(day * 2371 + 4040);
    var contract = contracts[(((day - 1) % contracts.length) + contracts.length) % contracts.length];
    var all = contract.clauses.map(function (_, i) { return i; });
    var changed = shuffle(all.slice(), rnd).slice(0, changesFor(day));
    var clauses = contract.clauses.map(function (c, i) {
      var bad = changed.indexOf(i) >= 0;
      return { term: c[0], good: c[1], text: bad ? c[2 + ((rnd() * 2) | 0)] : c[1], changed: bad };
    });
    var terms = shuffle(all.slice(), rnd).map(function (i) { return contract.clauses[i][0]; });
    return { title: contract.title, clauses: clauses, terms: terms, changes: changed.length };
  }

  // Words and trailing punctuation, each keeping the space in front of it.
  function tokens(text) {
    var out = [];
    text.split(' ').forEach(function (w, i) {
      var m = w.match(/^(.*?)([,.]*)$/);
      out.push((i ? ' ' : '') + m[1]);
      if (m[2]) out.push(m[2]);
    });
    return out;
  }

  // Word-by-word difference, as a list of [kind, text]: 0 kept, -1 struck out, 1 inserted.
  function diff(from, to) {
    var a = tokens(from), b = tokens(to), n = a.length, m = b.length, i, j;
    var len = [];
    for (i = n; i >= 0; i--) {
      len[i] = [];
      for (j = m; j >= 0; j--) {
        len[i][j] = i === n || j === m ? 0 : a[i].trim() === b[j].trim() ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
      }
    }
    var out = [], del = '', ins = '';
    function flush() {
      if (del) out.push([-1, del]);
      if (ins) out.push([1, ins]);
      del = '';
      ins = '';
    }
    function keep(w) {
      flush();
      if (out.length && out[out.length - 1][0] === 0) out[out.length - 1][1] += w;
      else out.push([0, w]);
    }
    i = 0;
    j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i].trim() === b[j].trim()) { keep(b[j]); i++; j++; }
      else if (j >= m || (i < n && len[i + 1][j] >= len[i][j + 1])) del += a[i++];
      else ins += b[j++];
    }
    flush();
    return out;
  }

  var api = { generate: generate, diff: diff, changesFor: changesFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Puzzle = api;
})(this);
