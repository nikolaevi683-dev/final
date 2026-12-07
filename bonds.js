/* Ncap · bonds.js — вкладка «Облигации» в «Анализе»: поиск, топ подборки, отдельный экран облигации. Данные: Мосбиржа. Не инвестиционная рекомендация. */
(() => {
  const $ = id => document.getElementById(id), page = $('analysisPage');
  if (!page) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const TAX = 0.13, KEY = 'ncapBondWatch', DAY = 864e5;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rub = v => Math.round(v).toLocaleString('ru-RU') + ' ₽';
  const pct = v => (v * 100).toFixed(1).replace('.', ',') + '%';
  const num1 = v => v.toFixed(1).replace('.', ',');
  const dt = d => d.toLocaleDateString('ru-RU', {day: 'numeric', month: 'short', year: 'numeric'}).replace(' г.', '');
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  const st = document.createElement('style'); st.textContent = `
#analysisPage>.an-mode{margin:6px 0 14px}
.bd-view button{font:inherit}
.bd-view .bd-search{display:flex;align-items:center;gap:10px;height:50px;padding:0 8px 0 16px;border-radius:18px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);margin-bottom:12px}
.bd-view .bd-search svg{flex:none;width:18px;height:18px;color:var(--muted)}
.bd-view .bd-search input{flex:1;min-width:0;height:100%;background:none;border:0;padding:0;font-size:15px;color:var(--text);outline:none;box-shadow:none}
.bd-view .bd-search button{flex:none;width:34px;height:34px;border-radius:50%;background:var(--surface-2);color:var(--muted);font-size:16px}
.bd-view .bd-chips{display:flex;gap:8px;overflow-x:auto;margin-bottom:8px;scrollbar-width:none}
.bd-view .bd-chips::-webkit-scrollbar{display:none}
.bd-view .bd-chips button{flex:none;height:34px;padding:0 15px;border-radius:999px;background:var(--surface);color:var(--muted);font-size:13px;font-weight:600}
.bd-view .bd-chips button.active{background:var(--accent);color:var(--on-accent)}
.bd-view .bd-h{display:flex;justify-content:space-between;align-items:baseline;margin:18px 4px 10px}
.bd-view .bd-h h3{font-size:15px;font-weight:700}
.bd-view .bd-h span{font-size:12px;color:var(--muted)}
.bd-view .bd-top{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px;scrollbar-width:none}
.bd-view .bd-top::-webkit-scrollbar{display:none}
.bd-view .bd-tc{flex:none;width:168px;scroll-snap-align:start;text-align:left;padding:14px;border-radius:20px;background:linear-gradient(160deg,color-mix(in srgb,var(--profit) 13%,var(--surface)),var(--surface) 72%);box-shadow:inset 0 0 0 1px var(--line);color:var(--text)}
.bd-view .bd-tc i{font-style:normal;font-size:11px;font-weight:700;color:var(--muted)}
.bd-view .bd-tc b{display:block;margin-top:8px;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-view .bd-tc strong{display:block;margin-top:6px;font-size:22px;font-weight:700;letter-spacing:-.02em;color:var(--profit)}
.bd-view .bd-tc small{display:block;margin-top:6px;font-size:11px;color:var(--muted)}
.bd-view .bd-list{background:var(--surface);border-radius:20px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--line)}
.bd-view .bd-r{display:flex;align-items:center;gap:12px;width:100%;padding:12px 14px;text-align:left;background:none;color:var(--text)}
.bd-view .bd-r+.bd-r{border-top:1px solid var(--line)}
.bd-view .bd-dot{flex:none;width:9px;height:9px;border-radius:50%;background:var(--muted)}
.bd-view .bd-dot.low{background:var(--profit)}.bd-view .bd-dot.mid{background:var(--warn)}.bd-view .bd-dot.high{background:var(--loss)}
.bd-view .bd-r .m{min-width:0;flex:1}
.bd-view .bd-r .m b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-view .bd-r .m span{display:block;margin-top:3px;font-size:12px;color:var(--muted)}
.bd-view .bd-r .y{flex:none;text-align:right}
.bd-view .bd-r .y b{display:block;font-size:15px;font-weight:700;color:var(--profit)}
.bd-view .bd-r .y small{display:block;margin-top:2px;font-size:11px;color:var(--muted)}
.bd-view .bd-r::after{content:"›";flex:none;color:var(--muted);font-size:20px;line-height:1}
.bd-view .bd-more,.bd-view .bd-reload{display:block;margin:14px auto 0;padding:11px 20px;border-radius:14px;background:var(--surface);color:var(--text);font-size:13px;font-weight:600}
.bd-view .bd-empty{padding:30px 20px;text-align:center;color:var(--muted);font-size:14px;line-height:1.5;background:var(--surface);border-radius:20px}
.bd-view .bd-note{margin:16px 4px 120px;font-size:12px;line-height:1.5;color:var(--muted);text-align:center}
.bd-view .bd-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
.bd-view .bd-bar button{height:40px;padding:0 14px;border-radius:14px;background:var(--surface);color:var(--text);font-size:14px;font-weight:600}
.bd-view .bd-bar .on{color:var(--warn)}
.bd-view .bd-title{margin:8px 2px 2px;font-size:24px;font-weight:700;letter-spacing:-.02em}
.bd-view .bd-sub{margin:0 2px 14px;font-size:12px;line-height:1.45;color:var(--muted)}
.bd-view .bd-yh{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding:18px;border-radius:24px;background:linear-gradient(150deg,color-mix(in srgb,var(--profit) 15%,var(--surface)),var(--surface) 72%);box-shadow:inset 0 0 0 1px var(--line)}
.bd-view .bd-yh small{display:block;font-size:12px;color:var(--muted)}
.bd-view .bd-yh strong{display:block;margin-top:4px;font-size:38px;font-weight:700;letter-spacing:-.03em;color:var(--profit)}
.bd-view .bd-yh .r{text-align:right;font-size:12px;color:var(--muted);line-height:1.6}
.bd-view .bd-yh .r b{display:block;font-size:14px;color:var(--text)}
.bd-view .bd-card{margin-top:12px;padding:16px;border-radius:22px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line)}
.bd-view .bd-card h4{margin:0 0 10px;font-size:14px;font-weight:700}
.bd-view .bd-ch{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:8px}
.bd-view .bd-svg{height:96px;color:var(--muted);font-size:12px;display:flex;align-items:center;justify-content:center}
.bd-view .bd-svg svg{width:100%;height:100%;display:block}
.bd-view .bd-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bd-view .bd-g div{background:var(--surface-2);border-radius:14px;padding:10px 12px;min-width:0}
.bd-view .bd-g span{display:block;font-size:11px;color:var(--muted)}
.bd-view .bd-g b{display:block;margin-top:3px;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-view .bd-g .hl{background:color-mix(in srgb,var(--profit) 14%,var(--surface-2))}
.bd-view .bd-g .hl b{color:var(--profit)}
.bd-view .bd-sum{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
.bd-view .bd-sum span{font-size:13px;color:var(--muted)}
.bd-view .bd-sum input{width:130px;height:42px;border-radius:12px;background:var(--surface-2);border:0;text-align:right;font-size:15px;font-weight:600;padding:0 12px;color:var(--text)}
.bd-view .bd-s{display:flex;justify-content:space-between;padding:9px 0;font-size:13px}
.bd-view .bd-s+.bd-s{border-top:1px solid var(--line)}
.bd-view .bd-s span{color:var(--muted)}
.bd-view .bd-warn{margin:12px 2px 0;font-size:12px;line-height:1.5;color:var(--muted)}
.bd-view .bd-link{display:block;margin:14px auto 0;text-align:center;font-size:13px;font-weight:600;color:var(--accent)}`;
  document.head.append(st);

  const wrap = document.createElement('div'); wrap.id = 'anTradeView';
  while (page.firstChild) wrap.append(page.firstChild);
  const seg = document.createElement('div'); seg.className = 'an-seg an-mode';
  seg.innerHTML = '<button data-m="trade" class="active">Сделка</button><button data-m="bonds">Облигации</button>';
  const bv = document.createElement('div'); bv.id = 'anBonds'; bv.className = 'bd-view hidden';
  page.append(seg, wrap, bv);

  const S = { data: null, loading: false, err: '', preset: 'balance', term: 'any', watchOnly: false, limit: 15, sel: null, q: '', sum: 100000, at: null, cand: {},
              watch: new Set((() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } })()) };
  const saveWatch = () => { try { localStorage.setItem(KEY, JSON.stringify([...S.watch])); } catch (e) {} };
  const PRESETS = [['balance', 'Баланс'], ['ofz', 'Надёжные'], ['high', 'Доходные']];
  const TERMS = [['any', 'Любой срок'], ['short', 'До года'], ['mid', '1–3 года'], ['long', 'Больше 3 лет']];
  const RISK = {low: 'низкий риск', mid: 'умеренный риск', high: 'повышенный риск'};

  /* ---------- данные Мосбиржи ---------- */
  const iss = async u => {                       // сначала обычный запрос, при сбое — запасной способ (JSONP)
    try { const r = await fetch('https://iss.moex.com/iss/' + u); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    catch (e1) {
      return new Promise((res, rej) => {
        const cb = 'ncIss' + Math.random().toString(36).slice(2), sc = document.createElement('script');
        const done = () => { clearTimeout(tm); delete window[cb]; sc.remove(); };
        const tm = setTimeout(() => { done(); rej(new Error('нет ответа (' + e1.message + ')')); }, 15000);
        window[cb] = j => { done(); res(j); };
        sc.onerror = () => { done(); rej(new Error('запрос заблокирован (' + e1.message + ')')); };
        sc.src = 'https://iss.moex.com/iss/' + u.replace(/\.json(?=\?|$)/, '.jsonp') + (u.includes('?') ? '&' : '?') + 'callback=' + cb;
        document.head.append(sc);
      });
    }
  };
  const url = b => `engines/stock/markets/bonds/boards/${b}/securities.json?iss.meta=off&iss.only=securities,marketdata`;
  const tbl = (j, k) => { const t = j[k] || {columns: [], data: []}; return t.data.map(r => { const o = {}; t.columns.forEach((c, i) => o[c] = r[i]); return o; }); };

  /* доходность к погашению (или к оферте): корень уравнения «приведённый денежный поток = цена покупки» */
  const solve = (fl, price) => {
    let lo = -0.5, hi = 3;
    for (let i = 0; i < 80; i++) {
      const m = (lo + hi) / 2, v = fl.reduce((s, x) => s + x.c / Math.pow(1 + m, x.t), 0);
      v > price ? lo = m : hi = m;
    }
    return (lo + hi) / 2;
  };

  function calc(sec, md, kind, now) {
    const face = +sec.FACEVALUE, cpn = +sec.COUPONVALUE, per = +sec.COUPONPERIOD, px = +(md.LAST || sec.PREVPRICE || 0);
    if (!(face > 0 && cpn > 0 && per >= 28 && per <= 370 && px > 0 && sec.NEXTCOUPON && sec.MATDATE)) return null;   // плавающий или нулевой купон не считаем
    if (sec.INITIALFACEVALUE && face < sec.INITIALFACEVALUE * 0.999) return null;                                    // амортизация: расчёт был бы неточным
    const offer = sec.BUYBACKDATE && new Date(sec.BUYBACKDATE) > now ? new Date(sec.BUYBACKDATE) : null;
    const end = offer || new Date(sec.MATDATE), years = (end - now) / DAY / 365;
    if (!(years > 0.05)) return null;
    const dirty = face * px / 100 + (+sec.ACCRUEDINT || 0), clean = face * px / 100;
    const cf = [], cfn = [], sch = [];
    for (let d = new Date(sec.NEXTCOUPON), n = 0; d <= end && n < 300; d = new Date(+d + per * DAY), n++) {
      const t = (d - now) / DAY / 365; sch.push({d: new Date(d), c: cpn}); cf.push({t, c: cpn}); cfn.push({t, c: cpn * (1 - TAX)});
    }
    if (!cf.length) return null;
    const t = years, net = face - TAX * Math.max(0, face - clean);
    cf.push({t, c: face}); cfn.push({t, c: net});
    const y = solve(cf, dirty), yn = solve(cfn, dirty);
    if (!(y > -0.2 && y < 0.6)) return null;
    return { id: sec.SECID, name: sec.SHORTNAME || sec.SECID, kind, px, face, cpn, per, years, end, offer: !!offer, y, yn, dirty,
             cpnPct: +sec.COUPONPERCENT || cpn * 365 / per / face * 100, val: +md.VALTODAY || 0,
             level: +sec.LISTLEVEL || (kind === 'ofz' ? 1 : 3), qual: +sec.ISQUALIFIEDINVESTORS === 1,
             isin: sec.ISIN || '', full: sec.SECNAME || '', lot: +sec.LOTSIZE || 1, accr: +sec.ACCRUEDINT || 0, board: kind === 'ofz' ? 'TQOB' : 'TQCB', mat: new Date(sec.MATDATE), sch,
             profit: cfn.reduce((s, x) => s + x.c, 0) - dirty, cpnYear: cpn * 365 / per };
  }

  function enrich(list) {
    const ofz = list.filter(b => b.kind === 'ofz');
    const med = ofz.length ? ofz.map(b => b.y).sort((a, b) => a - b)[ofz.length >> 1] : 0;
    list.forEach(b => {
      const near = ofz.reduce((m, o) => (!m || Math.abs(o.years - b.years) < Math.abs(m.years - b.years)) ? o : m, null);
      b.spread = b.kind === 'ofz' ? 0 : b.y - (near ? near.y : med);
      const sp = b.spread * 100;
      const lv = b.kind === 'ofz' ? 1 : b.level === 1 ? .9 : b.level === 2 ? .55 : .2;
      const liq = clamp((Math.log10(Math.max(b.val, 1e5)) - 5) / 2.5, 0, 1);
      const term = b.years >= .5 && b.years <= 3 ? 1 : b.years < .5 ? .3 : .6;
      b.score = Math.round(40 * clamp(sp / 6, 0, 1) + 25 * lv + 20 * liq + 15 * term - (b.px < 80 ? 15 : 0));
      b.risk = b.kind === 'ofz' ? 'low' : (b.level >= 3 || b.px < 80 || sp >= 7) ? 'high' : 'mid';
    });
  }

  async function load(force) {
    if (S.loading || (S.data && !force)) return;
    S.loading = true; S.err = ''; render();
    try {
      const [o, c] = await Promise.all([iss(url('TQOB')), iss(url('TQCB'))]);
      const now = new Date(), out = [];
      [[o, 'ofz'], [c, 'corp']].forEach(([j, kind]) => {
        const md = new Map(tbl(j, 'marketdata').map(m => [m.SECID, m]));
        tbl(j, 'securities').forEach(s => { const b = calc(s, md.get(s.SECID) || {}, kind, now); if (b) out.push(b); });
      });
      if (!out.length) throw new Error('empty');
      enrich(out); S.data = out; S.at = new Date();
    } catch (e) {
      console.error('bonds load:', e);
      S.err = 'Не удалось загрузить данные Мосбиржи. Проверьте интернет и попробуйте ещё раз. (' + e.message + ')';
    } finally { S.loading = false; render(); }
  }

  /* ---------- отбор и поиск ---------- */
  function pick() {
    const open = S.data.some(b => b.val > 0);   // до открытия торгов оборот везде 0: фильтр по ликвидности не применяем
    let l = S.data.filter(b => S.watch.has(b.id) || ((!open || b.val >= 3e5) && !b.qual));
    if (S.watchOnly) return l.filter(b => S.watch.has(b.id)).sort((a, b) => b.score - a.score);
    l = l.filter(b => S.preset === 'ofz' ? b.kind === 'ofz'
      : S.preset === 'high' ? b.kind === 'corp' && b.level <= 2 && b.px >= 70
      : (b.kind === 'ofz' || b.level <= 1) && b.risk !== 'high');
    l = l.filter(b => S.term === 'short' ? b.years <= 1 : S.term === 'mid' ? b.years > 1 && b.years <= 3 : S.term === 'long' ? b.years > 3 : true);
    return l.sort((a, b) => S.preset === 'balance' ? b.score - a.score : b.yn - a.yn);
  }
  function search() {
    const q = S.q.trim().toLowerCase();
    const rank = b => { const n = b.name.toLowerCase(); return b.id.toLowerCase() === q || b.isin.toLowerCase() === q ? 0 : n.startsWith(q) ? 1 : 2; };
    return S.data.filter(b => (b.name + ' ' + b.id + ' ' + b.isin + ' ' + b.full).toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b) || b.val - a.val);
  }

  /* ---------- список ---------- */
  const row = b => `<button class="bd-r" data-sel="${esc(b.id)}"><i class="bd-dot ${b.risk}"></i><div class="m"><b>${esc(b.name)}</b><span>до ${dt(b.end)}${b.offer ? ' · оферта' : ''} · ${num1(b.px)}%</span></div><div class="y"><b>${pct(b.yn)}</b><small>до налога ${pct(b.y)}</small></div></button>`;
  const topCard = (b, i) => `<button class="bd-tc" data-sel="${esc(b.id)}"><i>№${i + 1}</i><b>${esc(b.name)}</b><strong>${pct(b.yn)}</strong><small>до ${dt(b.end)} · ${RISK[b.risk]}</small></button>`;

  function renderList() {
    const q = S.q.trim();
    let h = `<label class="bd-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="bdQ" type="search" autocomplete="off" placeholder="Поиск: название, тикер или ISIN" value="${esc(S.q)}">${q ? '<button type="button" data-clear="1" aria-label="Очистить">×</button>' : ''}</label>`;
    if (S.loading && !S.data) return h + '<div class="bd-empty">Загружаю данные Мосбиржи…</div>';
    if (S.err && !S.data) return h + `<div class="bd-empty">${esc(S.err)}</div><button class="bd-reload" data-reload="1">Повторить</button>`;
    if (!S.data) return h;
    if (q.length >= 2) {
      const r = search();
      return h + (r.length ? `<div class="bd-h"><h3>Результаты</h3><span>${r.length}</span></div><div class="bd-list">${r.slice(0, 40).map(row).join('')}</div>`
        : '<div class="bd-empty">Ничего не нашлось. Облигации с плавающим купоном, амортизацией и без купона в расчёте не участвуют.</div>');
    }
    h += `<div class="bd-chips"><button data-p="balance" class="${S.preset === 'balance' && !S.watchOnly ? 'active' : ''}">Баланс</button><button data-p="ofz" class="${S.preset === 'ofz' && !S.watchOnly ? 'active' : ''}">Надёжные</button><button data-p="high" class="${S.preset === 'high' && !S.watchOnly ? 'active' : ''}">Доходные</button><button data-w="1" class="${S.watchOnly ? 'active' : ''}">★ Мои${S.watch.size ? ' · ' + S.watch.size : ''}</button></div>
      <div class="bd-chips">${TERMS.map(([k, t]) => `<button data-t="${k}" class="${S.term === k && !S.watchOnly ? 'active' : ''}">${t}</button>`).join('')}</div>`;
    const l = pick(), of = S.data.filter(b => b.kind === 'ofz').map(b => b.yn).sort((a, b) => a - b);
    if (!l.length) return h + `<div class="bd-empty">${S.watchOnly ? 'Откройте облигацию и нажмите ☆, чтобы следить за ней.' : 'Под выбранные условия ничего не нашлось. Попробуйте другой срок.'}</div>`;
    if (!S.watchOnly) h += `<div class="bd-h"><h3>Топ подборки</h3><span>после налога 13%</span></div><div class="bd-top">${l.slice(0, 5).map(topCard).join('')}</div>`;
    h += `<div class="bd-h"><h3>${S.watchOnly ? 'Отслеживаемые' : 'Все подходящие'}</h3><span>${l.length}${of.length ? ' · ОФЗ ≈ ' + pct(of[of.length >> 1]) : ''}</span></div><div class="bd-list">${l.slice(0, S.limit).map(row).join('')}</div>`;
    if (l.length > S.limit) h += `<button class="bd-more" data-more="1">Показать ещё (${l.length - S.limit})</button>`;
    return h + `<p class="bd-note">Данные Мосбиржи, обновлено ${S.at ? S.at.toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'}) : ''}. Доходность — по расписанию купонов, налог 13% учтён. Список кандидатов для изучения, не инвестиционная рекомендация.</p><button class="bd-reload" data-reload="1" style="margin-bottom:120px">Обновить данные</button>`;
  }

  /* ---------- экран облигации ---------- */
  const calcOut = b => { const n = Math.floor(S.sum / b.dirty);
    return `<div class="bd-s"><span>Хватит на</span><b>${n} шт.</b></div><div class="bd-s"><span>Купоны в год (после налога)</span><b>${rub(n * b.cpnYear * (1 - TAX))}</b></div><div class="bd-s"><span>Прибыль к погашению</span><b style="color:var(--profit)">${n ? '+' + rub(n * b.profit) : '—'}</b></div>`; };
  function spark(v) {
    if (v.length < 2) return 'Нет данных о ценах';
    const w = 320, h = 96, mn = Math.min(...v), mx = Math.max(...v), r = (mx - mn) || 1;
    const p = v.map((x, i) => (i / (v.length - 1) * w).toFixed(1) + ',' + (8 + (1 - (x - mn) / r) * (h - 16)).toFixed(1)).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="bdg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".3"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs><polygon points="0,${h} ${p} ${w},${h}" fill="url(#bdg)"/><polyline points="${p}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  async function loadCandles(b) {
    const el = () => (S.sel === b.id ? $('bdSvg') : null);
    if (!S.cand[b.id]) {
      try {
        const from = ymd(new Date(Date.now() - 183 * DAY));
        const j = await iss(`engines/stock/markets/bonds/boards/${b.board}/securities/${encodeURIComponent(b.id)}/candles.json?iss.meta=off&interval=24&from=${from}`);
        const ci = j.candles.columns.indexOf('close');
        S.cand[b.id] = j.candles.data.map(r => +r[ci]).filter(x => x > 0);
      } catch (e) { S.cand[b.id] = []; }
    }
    const e = el(), v = S.cand[b.id]; if (!e) return;
    e.innerHTML = spark(v);
    const px = $('bdPx'); if (px && v.length > 1) px.textContent = num1(Math.min(...v)) + '% — ' + num1(Math.max(...v)) + '%';
  }
  function renderDetail(b) {
    const on = S.watch.has(b.id), cur = b.cpnYear / b.dirty, k = Math.round(365 / b.per);
    const yrs = b.years < 1 ? Math.round(b.years * 12) + ' мес.' : num1(b.years) + ' г.';
    const g = (l, v, c) => `<div${c ? ` class="${c}"` : ''}><span>${l}</span><b>${v}</b></div>`;
    const sch = b.sch.slice(0, 6).map(x => `<div class="bd-s"><span>${dt(x.d)}</span><b>${rub(x.c)}</b></div>`).join('');
    const warn = [b.kind === 'corp' ? 'Рейтинга эмитента в данных биржи нет, проверьте компанию отдельно.' : '', b.px < 80 ? 'Цена сильно ниже номинала: рынок видит повышенный риск.' : '', b.offer ? 'Расчёт до даты оферты, цена выкупа принята равной номиналу.' : '', 'Ставка купона считается неизменной.'].filter(Boolean).join(' ');
    return `<div class="bd-bar"><button data-back="1">‹ Назад</button><button data-star="${esc(b.id)}" class="${on ? 'on' : ''}">${on ? '★ Отслеживается' : '☆ Отслеживать'}</button></div>
      <h2 class="bd-title">${esc(b.name)}</h2><p class="bd-sub">${esc(b.full)}${b.isin ? ' · ' + esc(b.isin) : ''}</p>
      <section class="bd-yh"><div><small>Доходность после налога</small><strong>${pct(b.yn)}</strong></div><div class="r">до налога<b>${pct(b.y)}</b>купон<b>${num1(b.cpnPct)}%</b></div></section>
      <section class="bd-card"><div class="bd-ch"><span>Цена за 6 месяцев</span><span id="bdPx"></span></div><div id="bdSvg" class="bd-svg">Загрузка…</div></section>
      <section class="bd-card"><h4>Параметры</h4><div class="bd-g">
        ${g('Цена', num1(b.px) + '% · ' + rub(b.face * b.px / 100))}${g('НКД', rub(b.accr))}${g('Номинал', rub(b.face))}${g('Купоны', k + ' раз(а) в год')}
        ${g('Погашение', dt(b.mat))}${g('Срок', yrs)}${g('Текущая доходность', pct(cur))}${g(b.kind === 'ofz' ? 'Тип' : 'Выше ОФЗ на', b.kind === 'ofz' ? 'ОФЗ' : num1(b.spread * 100) + ' п.п.')}
        ${g('Оборот за день', b.val ? rub(b.val) : '—')}${g('Оценка по правилам', b.score + ' из 100 · ' + RISK[b.risk])}</div></section>
      <section class="bd-card"><h4>Расчёт на вашу сумму</h4><label class="bd-sum"><span>Сумма, ₽</span><input id="bdSum" type="text" inputmode="numeric" value="${S.sum.toLocaleString('ru-RU')}"></label><div id="bdOut">${calcOut(b)}</div></section>
      <section class="bd-card"><h4>Ближайшие выплаты (на 1 облигацию)</h4>${sch}${b.sch.length > 6 ? `<div class="bd-s"><span>и ещё ${b.sch.length - 6}</span><b></b></div>` : ''}<div class="bd-s"><span>Погашение номинала, ${dt(b.end)}</span><b>${rub(b.face)}</b></div></section>
      <p class="bd-warn">${esc(warn)}</p><a class="bd-link" href="https://www.moex.com/ru/issue.aspx?code=${encodeURIComponent(b.id)}" target="_blank" rel="noopener">Страница на Мосбирже ↗</a><p class="bd-note">Инструмент для расчёта, не инвестиционная рекомендация.</p>`;
  }

  function render() {
    const keep = document.activeElement && document.activeElement.id === 'bdQ';
    const b = S.sel && S.data && S.data.find(x => x.id === S.sel);
    bv.innerHTML = b ? renderDetail(b) : renderList();
    if (b) loadCandles(b);
    if (keep) { const i = $('bdQ'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }

  /* ---------- события ---------- */
  seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const m = b.dataset.m;
    seg.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
    wrap.classList.toggle('hidden', m !== 'trade'); bv.classList.toggle('hidden', m !== 'bonds');
    if (m === 'bonds') { render(); load(false); }
    document.dispatchEvent(new CustomEvent('ncap:mode', {detail: m}));
  });
  bv.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.sel) { S.sel = d.sel; render(); scrollTo(0, 0); return; }
    if (d.back) { S.sel = null; render(); return; }
    if (d.star) { S.watch.has(d.star) ? S.watch.delete(d.star) : S.watch.add(d.star); saveWatch(); render(); return; }
    if (d.clear) { S.q = ''; }
    else if (d.p) { S.preset = d.p; S.watchOnly = false; S.limit = 15; }
    else if (d.t) { S.term = d.t; S.watchOnly = false; S.limit = 15; }
    else if (d.w) S.watchOnly = !S.watchOnly;
    else if (d.more) S.limit += 15;
    else if (d.reload) { load(true); return; }
    else return;
    render();
  });
  bv.addEventListener('input', e => {
    if (e.target.id === 'bdQ') { S.q = e.target.value; render(); return; }
    if (e.target.id === 'bdSum') {
      const v = parseInt(e.target.value.replace(/\D/g, ''), 10); S.sum = v > 0 ? v : 0;
      const b = S.data.find(x => x.id === S.sel), o = $('bdOut'); if (b && o) o.innerHTML = calcOut(b);
    }
  });
})();