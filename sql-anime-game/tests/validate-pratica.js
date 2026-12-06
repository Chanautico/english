// Confere todos os exercícios do Dojo de Prática nos dois idiomas:
// a resposta roda, devolve algo, PT e EN dão o mesmo formato e, para comandos
// que mudam o banco, "não fazer nada" não passa.
const path = require('path');
const initSqlJs = require(path.join(__dirname, '..', 'src', 'vendor', 'sql-asm.js'));
global.window = {};
require('../src/js/data.bundle.js');
const P = window.GAME_DATA.pratica;
const verbose = process.argv.includes('-v');

initSqlJs().then((SQL) => {
  let fails = 0;
  const err = (...a) => { console.error('✗', ...a); fails++; };
  const ids = new Set();
  const run = (lang, ex, sql) => {
    const db = new SQL.Database(); db.exec(P.setup[lang]);
    try {
      if (ex.preparo) db.exec(ex.preparo[lang]);
      const r = db.exec(sql);
      const last = r.length ? r[r.length - 1] : { columns: [], values: [] };
      const checks = (ex.verificar || []).map((v) => { try { const x = db.exec(v[lang]); return x.length ? x[x.length - 1].values : []; } catch (e) { return ['ERRO: ' + e.message]; } });
      return { last, checks };
    } finally { db.close(); }
  };
  for (const ex of P.exercicios) {
    if (ids.has(ex.id)) err('id duplicado', ex.id); ids.add(ex.id);
    if (!P.topicos.find((t) => t.id === ex.topico)) err(ex.id, 'tema inexistente');
    const shape = {};
    for (const l of ['pt', 'en']) {
      if (!ex.enunciado[l]) err(ex.id, 'enunciado sem', l);
      try {
        const { last, checks } = run(l, ex, ex.gabarito[l]);
        if (ex.verificar) {
          if (checks.some((c) => String(c[0]).startsWith('ERRO'))) err(ex.id, l, 'verificação falhou', JSON.stringify(checks));
          const idle = run(l, ex, 'SELECT 1').checks;
          if (JSON.stringify(idle) === JSON.stringify(checks) && !(ex.exige || []).length) err(ex.id, l, 'não fazer nada passaria');
          shape[l] = checks.map((c) => c.length).join('|');
          if (verbose && l === 'pt') console.log(ex.id.padEnd(16), 'estado', JSON.stringify(checks[0]).slice(0, 110));
        } else {
          if (!last.values.length) err(ex.id, l, 'resposta sem linhas');
          shape[l] = last.columns.length + 'x' + last.values.length;
          if (verbose && l === 'pt') console.log(ex.id.padEnd(16), shape[l].padEnd(6), JSON.stringify(last.values.slice(0, 3)).slice(0, 110));
        }
      } catch (e) { err(ex.id, l, e.message); }
    }
    if (shape.pt !== shape.en) err(ex.id, 'PT e EN diferentes', shape.pt, shape.en);
  }
  const comandos = window.GAME_DATA.comandos.comandos;
  for (const t of P.topicos) for (const tg of t.tags) if (!comandos.some((c) => c.tags.includes(tg))) err('tema', t.id, 'sem cartão do Pip para', tg);
  console.log(`Dojo: ${P.topicos.length} temas, ${P.exercicios.length} exercícios, ${fails} problema(s)`);
  process.exit(fails ? 1 : 0);
});
