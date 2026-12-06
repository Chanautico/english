// Dojo de Prática: centenas de exercícios por tema e nível (básico → profissional).
// Dados em window.GAME_DATA.pratica (gerado de data/pratica/ por tools/build-data.js).
(function () {
  const C = () => window.Core;
  const P = () => window.GAME_DATA.pratica;
  const lang = () => I18N.lang;
  const L = (o) => I18N.L(o);
  const pt = () => lang() === 'pt';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LV = ['b', 'i', 'a', 'p'];
  const GEMS = { b: 2, i: 3, a: 5, p: 8 };
  const S = {
    dojo: { pt: 'Dojo de Prática', en: 'Practice Dojo' },
    all: { pt: 'Todos', en: 'All' },
    random: { pt: 'Desafio aleatório', en: 'Random challenge' },
    start: { pt: 'Continuar treino', en: 'Continue training' },
    exercise: { pt: 'Exercício', en: 'Exercise' },
    skip: { pt: 'Pular', en: 'Skip' },
    explain: { pt: 'Explicação', en: 'Explanation' },
    tables: { pt: 'Tabelas', en: 'Tables' },
    next: { pt: 'Próximo exercício', en: 'Next exercise' },
    topicDone: { pt: 'Tema concluído!', en: 'Topic complete!' },
    structure: { pt: 'Estrutura da resposta', en: 'Answer structure' },
    solved: { pt: 'resolvidos', en: 'solved' },
    intro: { pt: 'Treine cada comando do SQL com exercícios de 4 níveis. Todos rodam num banco de verdade de uma loja online.', en: 'Train every SQL command with exercises at 4 levels. They all run on a real online-store database.' },
    back: { pt: 'Voltar ao Dojo', en: 'Back to the Dojo' },
    noneLeft: { pt: 'Você resolveu todos deste filtro! Escolha outro nível.', en: 'You solved everything in this filter! Pick another level.' },
  };
  const s = (k) => L(S[k]);

  function st() {
    const sv = C().save;
    if (!sv.pratica) sv.pratica = { done: {}, hints: {} };
    return sv.pratica;
  }
  const exs = () => P().exercicios;
  const topics = () => P().topicos;
  const topicById = (id) => topics().find((t) => t.id === id);
  const byTopic = (id) => exs().filter((e) => e.topico === id).sort((a, b) => LV.indexOf(a.nivel) - LV.indexOf(b.nivel) || a.id.localeCompare(b.id, undefined, { numeric: true }));
  const done = (e) => !!st().done[e.id];
  const progress = () => ({ done: exs().filter(done).length, total: exs().length });
  const lvName = (l) => L(P().niveis[l]);

  const dbCache = {};
  function db() { const k = lang(); if (!dbCache[k]) dbCache[k] = C().makeDb(P().setup[k]); return dbCache[k]; }

  function schemaHtml() {
    return `<div class="schema">${P().tabelas.map((tb) => `
      <div class="tbl-card">
        <div class="tbl-top"><span class="tbl-name">▦ ${esc(L(tb.nome))}</span><button class="link" data-sample="${esc(L(tb.nome))}">${C().t('sampleRows')}</button></div>
        <p class="tbl-desc">${esc(L(tb.descricao))}</p>
        <table class="cols">${tb.colunas.map((c) => `<tr><td class="cn">${esc(L(c.nome))}</td><td class="ct">${c.tipo}</td><td class="cd">${c.nota ? esc(L(c.nota)) : ''}</td></tr>`).join('')}</table>
        <div class="sample-body"></div>
      </div>`).join('')}</div>`;
  }
  function bindSamples(root) {
    root.querySelectorAll('[data-sample]').forEach((b) => b.onclick = () => {
      const body = b.closest('.tbl-card').querySelector('.sample-body');
      body.innerHTML = body.innerHTML ? '' : C().resultTable(C().runOn(db(), `SELECT * FROM ${b.dataset.sample} LIMIT 6`));
    });
  }

  // ─────────────────────────── Painel do Dojo ───────────────────────────
  let filter = 'all';
  function showDojo(f) {
    if (f) filter = f;
    const core = C(), app = document.getElementById('app');
    core.setCurrent(() => showDojo());
    const pr = progress();
    app.innerHTML = `
      <section class="screen dojo paper-bg">
        ${core.header(`<span>🥋 ${s('dojo')}</span>`, pr)}
        <div class="dojo-body">
          <div class="dojo-top">
            <div>
              <h1>🥋 ${s('dojo')}</h1>
              <p class="muted">${s('intro')}</p>
            </div>
            <div class="dojo-actions">
              <div class="seg lv-seg">${['all', ...LV].map((l) => `<button class="${filter === l ? 'on' : ''}" data-lv="${l}">${l === 'all' ? s('all') : lvName(l)}</button>`).join('')}</div>
              <button class="btn primary" data-random>🎲 ${s('random')}</button>
            </div>
          </div>
          <div class="dojo-stats">${LV.map((l) => { const all = exs().filter((e) => e.nivel === l), d = all.filter(done).length; return `<div class="lv-stat lv-${l}"><b>${d}/${all.length}</b><small>${lvName(l)}</small><i style="--p:${(d / all.length) * 100}"></i></div>`; }).join('')}</div>
          <div class="topic-grid">
            ${topics().map((t) => {
              const list = byTopic(t.id).filter((e) => filter === 'all' || e.nivel === filter);
              const d = list.filter(done).length;
              return `<button class="topic-card ${d === list.length && list.length ? 'full' : ''}" data-topic="${t.id}">
                <span class="tc-ico">${esc(t.icone)}</span>
                <span class="tc-txt"><b>${esc(L(t.titulo))}</b><small>${esc(L(t.descricao))}</small></span>
                <span class="tc-lv">${LV.map((l) => { const le = byTopic(t.id).filter((e) => e.nivel === l); const ld = le.filter(done).length; return `<i class="lv-${l} ${ld === le.length && le.length ? 'ok' : ''}" title="${esc(lvName(l))}">${ld}/${le.length}</i>`; }).join('')}</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      </section>`;
    core.bindHeader(app, () => core.showTitle());
    app.querySelectorAll('[data-lv]').forEach((b) => b.onclick = () => { GameAudio.play('click'); showDojo(b.dataset.lv); });
    app.querySelectorAll('[data-topic]').forEach((b) => b.onclick = () => { GameAudio.play('click'); showTopic(b.dataset.topic); });
    app.querySelector('[data-random]').onclick = () => { GameAudio.play('click'); playRandom(); };
  }

  function playRandom() {
    const pool = exs().filter((e) => !done(e) && (filter === 'all' || e.nivel === filter));
    if (!pool.length) { C().toast(`<span class="ach-icon">✓</span><div><b>${esc(s('noneLeft'))}</b></div>`); return; }
    const e = pool[Math.floor(Math.random() * pool.length)];
    play(e, { random: true });
  }

  // ─────────────────────────── Tela do tema ───────────────────────────
  function showTopic(id) {
    const core = C(), app = document.getElementById('app'), t = topicById(id), list = byTopic(id);
    core.setCurrent(() => showTopic(id));
    const next = list.find((e) => !done(e)) || list[0];
    app.innerHTML = `
      <section class="screen dojo paper-bg">
        ${core.header(`<button class="crumb-link" data-dojo>🥋 ${s('dojo')}</button> › <span>${esc(L(t.titulo))}</span>`, progress())}
        <div class="dojo-body">
          <div class="dojo-top">
            <div>
              <h1><span class="tc-ico big">${esc(t.icone)}</span> ${esc(L(t.titulo))}</h1>
              <p class="muted">${esc(L(t.descricao))}</p>
              <p class="topic-tip">💡 ${esc(L(t.dica))}</p>
            </div>
            <div class="dojo-actions">
              <button class="btn primary" data-go>${s('start')} →</button>
              <button class="btn soft" data-explain>📘 ${s('explain')}</button>
            </div>
          </div>
          <div class="lv-columns">
            ${LV.map((l) => `<div class="lv-col lv-${l}">
              <h3>${esc(lvName(l))}</h3>
              ${list.filter((e) => e.nivel === l).map((e) => `<button class="ex-tile ${done(e) ? 'done' : ''}" data-ex="${e.id}">
                <span class="ex-n">${done(e) ? '✓' : list.indexOf(e) + 1}</span><span class="ex-t">${short(L(e.enunciado))}</span>
              </button>`).join('')}
            </div>`).join('')}
          </div>
        </div>
      </section>`;
    core.bindHeader(app, () => showDojo());
    app.querySelector('[data-dojo]').onclick = () => { GameAudio.play('click'); showDojo(); };
    app.querySelector('[data-go]').onclick = () => { GameAudio.play('click'); play(next); };
    app.querySelector('[data-explain]').onclick = () => { GameAudio.play('click'); explain(t); };
    app.querySelectorAll('[data-ex]').forEach((b) => b.onclick = () => { GameAudio.play('click'); play(exs().find((e) => e.id === b.dataset.ex)); });
  }

  // Enunciado curto para os blocos do tema (sem markdown).
  function short(txt) { const t = txt.replace(/\*\*|`/g, ''); return esc(t.length > 96 ? t.slice(0, 94).trimEnd() + '…' : t); }

  function explain(t) {
    const cmds = window.GAME_DATA.comandos.comandos;
    const seen = new Set();
    const list = t.tags.map((tg) => cmds.find((c) => c.tags.includes(tg))).filter((c) => c && !seen.has(c.id) && seen.add(c.id));
    PipGuide.showIntro(list, null, { review: true });
  }

  // Estrutura da resposta: só as palavras-chave, na ordem (dica 2).
  const KEYS = /\b(SELECT|DISTINCT|FROM|LEFT JOIN|RIGHT JOIN|INNER JOIN|JOIN|ON|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|OFFSET|UNION ALL|UNION|INTERSECT|EXCEPT|WITH RECURSIVE|WITH|CASE|WHEN|THEN|ELSE|END|OVER|PARTITION BY|IN|NOT IN|EXISTS|NOT EXISTS|BETWEEN|LIKE|IS NULL|IS NOT NULL|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|BEGIN TRANSACTION|BEGIN|COMMIT|ROLLBACK TO|ROLLBACK|SAVEPOINT|CREATE TABLE|CREATE UNIQUE INDEX|CREATE INDEX|CREATE VIEW|ALTER TABLE|ADD COLUMN|RENAME TO|RENAME COLUMN|DROP COLUMN|DROP TABLE|DROP VIEW|DROP INDEX|PRIMARY KEY|REFERENCES|AS)\b/gi;
  function skeleton(sql) {
    const clean = sql.replace(/'(?:[^']|'')*'/g, "'…'");
    const words = clean.match(KEYS) || [];
    return words.map((w) => w.toUpperCase()).join(' … ') + ' …';
  }

  // ─────────────────────────── Exercício ───────────────────────────
  function play(ex, opts) {
    opts = opts || {};
    const core = C(), app = document.getElementById('app'), t = topicById(ex.topico), lg = lang();
    const list = byTopic(ex.topico), idx = list.indexOf(ex);
    core.setCurrent(() => play(ex, opts));
    let hintsShown = 0, editorText = done(ex) && st().done[ex.id].sql ? st().done[ex.id].sql : '';
    app.innerHTML = `
      <section class="screen quest paper-bg dojo-quest">
        ${core.header(`<button class="crumb-link" data-dojo>🥋 ${s('dojo')}</button> › <button class="crumb-link" data-topic>${esc(L(t.titulo))}</button> › <span>${s('exercise')} ${idx + 1}/${list.length}</span>`, progress())}
        <div class="quest-body">
          <aside class="chat pip-chat dojo-side" style="--c:#d9a521;--soft:#fff5d9">
            <div class="chat-head">
              <span class="lv-badge lv-${ex.nivel}">${esc(lvName(ex.nivel))}</span>
              <div><b>${esc(L(t.titulo))}</b><small>${s('exercise')} ${idx + 1} ${core.t('of')} ${list.length}${opts.random ? ' · 🎲' : ''}${done(ex) ? ' · ✓' : ''}</small></div>
            </div>
            <div class="chat-log">
              <div class="msg her"><span class="pip-mini">;</span><div class="bubble ex-text">${core.md(L(ex.enunciado))}${ex.ordenado ? `<small class="why">${pt() ? 'A ordem das linhas importa.' : 'Row order matters.'}</small>` : ''}</div></div>
            </div>
            <div class="chat-actions">
              <button class="chip-btn" data-hint>💡 ${core.t('hint')} <small>3</small></button>
              <button class="chip-btn" data-explain>📘 ${s('explain')}</button>
              <button class="chip-btn" data-tables>▦ ${s('tables')}</button>
              <button class="chip-btn" data-skip>${s('skip')} ⏭</button>
            </div>
          </aside>
          <main class="work">
            <div class="card editor-card">
              <div class="card-tabs"><span class="file-tab">● dojo.sql</span><span class="spacer"></span><span class="muted small">${core.t('shortcuts')}</span></div>
              <div class="query-box">${core.editorHtml(editorText)}</div>
            </div>
            <div class="row gap actions">
              <button class="btn run" data-run>▶ ${core.t('run')}</button>
              <button class="btn primary" data-submit>✓ ${core.t('submit')}</button>
              <span class="feedback"></span>
            </div>
            <div class="card results">
              <div class="card-tabs">
                <button class="tab on" data-rtab="mine">${core.t('results')}</button>
                <button class="tab" data-rtab="exp" hidden>${core.t('expected')}</button>
                <button class="tab" data-rtab="schema">${s('tables')}</button>
              </div>
              <div class="res-pane" data-rpane="mine"><p class="muted center pad">${core.t('runToSee')}</p></div>
              <div class="res-pane" data-rpane="exp" hidden></div>
              <div class="res-pane" data-rpane="schema" hidden>${schemaHtml()}</div>
            </div>
          </main>
        </div>
      </section>`;
    const q = (sel) => app.querySelector(sel);
    core.bindHeader(app, () => showTopic(t.id));
    q('[data-dojo]').onclick = () => { GameAudio.play('click'); showDojo(); };
    q('[data-topic]').onclick = () => { GameAudio.play('click'); showTopic(t.id); };
    bindSamples(app);
    const chatLog = q('.chat-log'), feedback = q('.feedback');
    const ta = core.bindEditor(q('.query-box'), doRun, doSubmit);
    setTimeout(() => ta.focus(), 30);

    const say = (html, me) => {
      const d = document.createElement('div'); d.className = 'msg ' + (me ? 'me' : 'her');
      d.innerHTML = me ? `<div class="bubble">${html}</div>` : `<span class="pip-mini">;</span><div class="bubble">${html}</div>`;
      chatLog.appendChild(d); chatLog.scrollTop = chatLog.scrollHeight; return d;
    };
    const openTab = (name) => {
      app.querySelectorAll('[data-rtab]').forEach((x) => x.classList.toggle('on', x.dataset.rtab === name));
      app.querySelectorAll('[data-rpane]').forEach((p) => p.hidden = p.dataset.rpane !== name);
    };
    app.querySelectorAll('[data-rtab]').forEach((b) => b.onclick = () => openTab(b.dataset.rtab));

    const verifs = () => (ex.verificar || []).map((v) => v[lg]);
    const exec = (sql) => core.runCheck(db(), ex.preparo ? ex.preparo[lg] : '', sql, verifs());
    function show(r, pane) {
      const el = q(`[data-rpane="${pane}"]`);
      if (!r.ok) { el.innerHTML = `<div class="sql-error"><b>⚠ ${core.t('sqlError')}</b><pre>${esc(r.error)}</pre></div>`; return; }
      let h = r.columns.length ? core.resultTable(r) : `<p class="state-ok">✓ ${pt() ? 'Comando executado.' : 'Command executed.'}</p>`;
      if (ex.verificar && r.checks && r.checks[0]) {
        const c0 = r.checks[0];
        h += `<div class="state-after"><b>${pt() ? 'Como o banco ficou depois:' : 'How the database looks afterwards:'}</b>${c0.ok ? core.resultTable(c0) : `<pre>${esc(c0.error)}</pre>`}</div>`;
      }
      el.innerHTML = h;
    }
    function judge(r, v) {
      for (const kw of ex.exige || []) {
        if (!new RegExp('\\b' + kw.replace(/\s+/g, '\\s+') + '\\b', 'i').test(v)) return { ok: false, msg: (pt() ? 'Este exercício pede que você use ' : 'This exercise asks you to use ') + kw + '.' };
      }
      const want = exec(ex.gabarito[lg]);
      if (!ex.verificar) return core.compare(r, want, ex.ordenado);
      for (let i = 0; i < want.checks.length; i++) {
        const mine = r.checks[i];
        if (!mine.ok) return { ok: false, msg: (pt() ? 'A verificação falhou: ' : 'The check failed: ') + mine.error };
        const c = core.compare(mine, want.checks[i], true);
        if (!c.ok) return { ok: false, msg: (pt() ? 'O banco não ficou como deveria. ' : 'The database did not end up as expected. ') + c.msg };
      }
      return { ok: true };
    }
    const getQuery = () => { const v = ta.value; if (!v.trim()) { feedback.className = 'feedback warn'; feedback.textContent = core.t('emptyQuery'); return null; } return v; };
    function doRun() {
      const v = getQuery(); if (!v) return;
      const r = exec(v); openTab('mine'); show(r, 'mine');
      feedback.textContent = ''; feedback.className = 'feedback';
      if (!r.ok) GameAudio.play('error'); else { GameAudio.play('click'); PipGuide.afterRun(v, r, { count: (x) => core.runOn(db(), x) }); }
    }
    function doSubmit() {
      const v = getQuery(); if (!v) return;
      const r = exec(v); openTab('mine'); show(r, 'mine');
      if (!r.ok) { GameAudio.play('error'); feedback.className = 'feedback bad'; feedback.textContent = core.t('sqlError'); return; }
      PipGuide.afterRun(v, r, { count: (x) => core.runOn(db(), x) });
      const res = judge(r, v);
      if (!res.ok) {
        GameAudio.play('error'); feedback.className = 'feedback bad'; feedback.textContent = '✗ ' + res.msg;
        const w = q('.work'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake');
        return;
      }
      win(v);
    }
    function win(v) {
      const first = !done(ex);
      if (first) {
        const g = GEMS[ex.nivel] + (hintsShown ? 0 : 1);
        core.save.gems += g;
        st().done[ex.id] = { ts: Date.now(), sql: v, hints: hintsShown };
        core.persist();
        const gem = app.querySelector('.pill.gem b'); if (gem) gem.textContent = core.save.gems;
        core.unlock('dojo_first');
        if (list.every(done)) core.unlock('dojo_topic');
        if (exs().filter((e) => e.nivel === 'p' && done(e)).length >= 10) core.unlock('dojo_pro');
        if (exs().every(done)) core.unlock('dojo_all');
      }
      GameAudio.play('success'); core.confetti();
      feedback.className = 'feedback good'; feedback.textContent = '✓ ' + core.t('correct') + (first ? `  +◆ ${GEMS[ex.nivel] + (hintsShown ? 0 : 1)}` : '');
      q('[data-submit]').disabled = true;
      // Próximo: aleatório, ou o próximo não resolvido do tema; no fim do tema, volta ao tema.
      const nextEx = opts.random ? null : (list.slice(idx + 1).find((e) => !done(e)) || list.slice(idx + 1)[0]);
      const actions = q('.actions');
      const nb = document.createElement('button'); nb.className = 'btn next glow';
      actions.insertBefore(nb, feedback);
      let left = 4, gone = false;
      const label = () => { nb.innerHTML = `${nextEx || opts.random ? s('next') : s('topicDone')} → <span class="count">${left}</span>`; };
      const go = () => {
        if (gone) return; gone = true; clearInterval(timer);
        if (opts.random) return playRandom();
        if (nextEx) return play(nextEx);
        core.toast(`<span class="ach-icon">${esc(t.icone)}</span><div><small>${esc(s('topicDone'))}</small><b>${esc(L(t.titulo))}</b></div>`, 'ach');
        showTopic(t.id);
      };
      label();
      const timer = setInterval(() => {
        if (!document.body.contains(nb)) { gone = true; return clearInterval(timer); }
        if (document.querySelector('.pg-wrap, .modal-wrap')) return;
        left--; label(); if (left <= 0) go();
      }, 1000);
      nb.onclick = () => { GameAudio.play('click'); go(); };
    }

    q('[data-run]').onclick = doRun;
    q('[data-submit]').onclick = doSubmit;
    q('[data-tables]').onclick = () => { GameAudio.play('click'); openTab('schema'); };
    q('[data-explain]').onclick = () => { GameAudio.play('click'); explain(t); };
    q('[data-skip]').onclick = () => {
      GameAudio.play('click');
      if (opts.random) return playRandom();
      const nx = list.slice(idx + 1)[0]; nx ? play(nx) : showTopic(t.id);
    };
    q('[data-hint]').onclick = () => {
      GameAudio.play('hint');
      hintsShown++;
      q('[data-hint] small').textContent = Math.max(0, 3 - hintsShown);
      st().hints[ex.id] = hintsShown; core.persist();
      if (hintsShown === 1) say(`<small class="hint-tag">💡 ${core.t('hintN', { n: 1, total: 3 })}</small>${esc(L(t.dica))}`);
      else if (hintsShown === 2) say(`<small class="hint-tag">💡 ${core.t('hintN', { n: 2, total: 3 })} · ${s('structure')}</small><code class="skel">${esc(skeleton(ex.gabarito[lg]))}</code>`);
      else {
        const d = say(`<small class="hint-tag">💡 ${core.t('hintN', { n: 3, total: 3 })}</small><pre class="mini-sql">${core.highlight(ex.gabarito[lg]).replace(/\n$/, '')}</pre><button class="btn soft sm" data-use>${pt() ? 'Colar no editor' : 'Paste into editor'}</button>`);
        d.querySelector('[data-use]').onclick = () => { ta.value = ex.gabarito[lg]; ta.dispatchEvent(new Event('input')); ta.focus(); };
        const want = exec(ex.gabarito[lg]);
        q('[data-rtab="exp"]').hidden = false;
        show(want, 'exp'); openTab('exp');
      }
    };

    // Primeiro contato com os comandos do tema: o Pip explica.
    setTimeout(() => PipGuide.introFor(t.tags, () => ta.focus()), 400);
  }

  window.Dojo = { showDojo, showTopic, play };
})();
