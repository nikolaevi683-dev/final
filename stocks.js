/* Ncap · stocks.js — вкладка «Акции» в «Анализе»: поиск, топ дивидендных компаний, экран бумаги. Данные: Мосбиржа. Не инвестиционная рекомендация. */
(() => {
  const $ = id => document.getElementById(id), page = $('analysisPage'), seg = page && page.querySelector('.an-mode');
  if (!seg) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const TAX = 0.13, DAY = 864e5, NTOP = 60, CK = 'ncapDivCache2';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rub = v => (Math.abs(v) < 100 ? v.toFixed(2).replace('.', ',') : Math.round(v).toLocaleString('ru-RU')) + ' ₽';
  const pct = v => (v * 100).toFixed(1).replace('.', ',') + '%';
  const n1 = v => v.toFixed(1).replace('.', ',');
  const dt = d => d.toLocaleDateString('ru-RU', {day: 'numeric', month: 'short', year: 'numeric'}).replace(' г.', '');
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const big = v => v >= 1e12 ? n1(v / 1e12) + ' трлн ₽' : v >= 1e9 ? Math.round(v / 1e9).toLocaleString('ru-RU') + ' млрд ₽' : v ? Math.round(v / 1e6).toLocaleString('ru-RU') + ' млн ₽' : '—';

  seg.insertAdjacentHTML('beforeend', '<button data-m="stocks">Акции</button>');
  const sv = document.createElement('div'); sv.id = 'anStocks'; sv.className = 'bd-view hidden'; page.append(sv);
  const st = document.createElement('style'); st.textContent = `.bd-view .sk-ch{font-size:12px;font-weight:600}.bd-view .bd-r .m .sk-ch{display:inline;margin:0}.bd-view .sk-up{color:var(--profit)}.bd-view .sk-dn{color:var(--loss)}.bd-view .sk-prog{margin:8px 4px 0;font-size:12px;color:var(--muted)}`; document.head.append(st);

  const S = { data: null, loading: false, divBusy: false, failed: {}, err: '', preset: 'div', q: '', sel: null, limit: 15, sum: 100000, divs: {}, nd: 0, dfail: 0, derr: '', at: null, cand: {} };
  const PRESETS = [['div', 'Дивидендные'], ['stable', 'Стабильные'], ['soon', 'Скоро отсечка']];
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
  const tbl = (j, k) => { const t = j[k] || {columns: [], data: []}; return t.data.map(r => { const o = {}; t.columns.forEach((c, i) => o[c] = r[i]); return o; }); };

  /* ---------- расчёт дивидендов ---------- */
  function calc(s) {
    const ds = S.divs[s.id]; if (!ds) return;
    const now = new Date(), y1 = new Date(+now - 365 * DAY), yr = now.getFullYear();
    s.ttm = ds.filter(x => x.d > y1 && x.d <= now).reduce((a, x) => a + x.v, 0);
    s.dy = s.ttm / s.px;
    const fut = ds.filter(x => x.d > now).sort((a, b) => a.d - b.d); s.next = fut[0] || null;
    const has = y => ds.some(x => x.d.getFullYear() === y);
    s.stab = [1, 2, 3, 4, 5].filter(k => has(yr - k) || (k === 1 && has(yr))).length;
    const liq = clamp((Math.log10(Math.max(s.cap, 1e9)) - 9) / 3, 0, 1);
    s.score = Math.round(50 * clamp(s.dy / 0.14, 0, 1) + 30 * s.stab / 5 + 20 * liq - (s.dy > 0.2 ? 15 : 0));
    s.risk = s.stab >= 4 && s.dy <= 0.2 ? 'low' : s.stab >= 3 ? 'mid' : 'high';
  }
  const fetchDivsDirect = async id => {
    if (S.divs[id]) return;
    for (let k = 0; k < 2; k++) {                   // одна повторная попытка: биржа иногда отвечает ошибкой при пачке запросов
      try {
        const j = await iss(`securities/${encodeURIComponent(id)}/dividends.json?iss.meta=off`);
        if (!j.dividends) throw new Error('no dividends block');
        S.divs[id] = tbl(j, 'dividends').filter(x => /^(SUR|RUB)$/.test(x.currencyid || 'SUR') && +x.value > 0 && x.registryclosedate)
          .map(x => ({d: new Date(x.registryclosedate), v: +x.value})).sort((a, b) => b.d - a.d);
        delete S.failed[id]; return;
      } catch (e) { S.derr = e.message; console.warn('dividends ' + id + ':', e); if (k === 0) await new Promise(r => setTimeout(r, 500)); }
    }
    S.dfail++; S.failed[id] = 1;
  };


  /* дивиденды через Edge Function moex-dividends: сервер Supabase сам ходит на биржу, браузерные ограничения (CORS) не мешают */
  const viaProxy = async ids => {
    const { data: { session } } = await db.auth.getSession();
    if (!session) throw new Error('нет активной сессии');
    const res = await fetch(functionsUrl('moex-dividends'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ ids })
    });
    if (!res.ok) throw new Error('функция moex-dividends: HTTP ' + res.status);
    return res.json();
  };
  const fetchDivsMany = async ids => {
    ids = ids.filter(id => !S.divs[id]);
    if (!ids.length) return;
    if (!S.proxyOff) {
      try {
        const r = await viaProxy(ids);
        ids.forEach(id => {
          const rows = r.data && r.data[id];
          if (rows) {
            S.divs[id] = rows.filter(x => /^(SUR|RUB)$/.test(x.c || 'SUR') && +x.v > 0 && x.d)
              .map(x => ({d: new Date(x.d), v: +x.v})).sort((a, b) => b.d - a.d);
            delete S.failed[id];
          } else { S.derr = (r.errors && r.errors[id]) || 'нет данных'; S.dfail++; S.failed[id] = 1; }
        });
        return;
      } catch (e) { S.proxyOff = true; S.derr = e.message; console.warn('moex-dividends не доступна, пробую напрямую:', e); }
    }
    for (let i = 0; i < ids.length; i += 5) await Promise.all(ids.slice(i, i + 5).map(fetchDivsDirect));
  };
  const fetchDivs = id => fetchDivsMany([id]);

  async function load(force) {
    if (S.loading || S.divBusy || (S.data && !force)) return;
    S.loading = true; S.err = ''; if (force) { S.dfail = 0; S.derr = ''; S.failed = {}; S.proxyOff = false; } render();
    try {
      const j = await iss('engines/stock/markets/shares/boards/TQBR/securities.json?iss.meta=off&iss.only=securities,marketdata');
      const md = new Map(tbl(j, 'marketdata').map(m => [m.SECID, m]));
      S.data = tbl(j, 'securities').map(s => { const m = md.get(s.SECID) || {}, px = +(m.LAST || s.PREVPRICE || 0);
        return { id: s.SECID, name: s.SHORTNAME || s.SECID, full: s.SECNAME || '', isin: s.ISIN || '', lot: +s.LOTSIZE || 1, px, chg: +m.LASTCHANGEPRCNT || 0,
                 val: +m.VALTODAY || 0, cap: +m.ISSUECAPITALIZATION || (+s.ISSUESIZE || 0) * px, level: +s.LISTLEVEL || 0 }; }).filter(s => s.px > 0);
      if (!S.data.length) throw new Error('empty');
      S.at = new Date(); S.loading = false; S.divBusy = true; render();
      let c = null; try { c = JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) {}
      if (c && Date.now() - c.t < 12 * 36e5) Object.entries(c.d).forEach(([k, v]) => { if (v.length) S.divs[k] = v.map(x => ({d: new Date(x[0]), v: x[1]})); });
      const top = [...S.data].sort((a, b) => b.cap - a.cap).slice(0, NTOP).filter(s => !S.divs[s.id]);
      for (let i = 0; i < top.length; i += 20) { await fetchDivsMany(top.slice(i, i + 20).map(s => s.id)); S.nd = Math.min(NTOP, i + 20); render(); }
      try { const d = {}; Object.entries(S.divs).forEach(([k, v]) => d[k] = v.map(x => [x.d.toISOString(), x.v])); localStorage.setItem(CK, JSON.stringify({t: Date.now(), d})); } catch (e) {}
    } catch (e) { console.error('stocks load:', e); S.err = 'Не удалось загрузить данные Мосбиржи. Проверьте интернет и попробуйте ещё раз. (' + e.message + ')'; }
    finally { S.loading = false; S.divBusy = false; S.nd = 0; render(); }
  }

  /* ---------- выборка ---------- */
  const withDiv = () => { S.data.forEach(calc); return S.data.filter(s => s.dy != null && s.cap > 0); };
  function pick() {
    const l = withDiv();
    if (S.preset === 'stable') return l.filter(s => s.stab >= 5 && s.dy > 0).sort((a, b) => b.dy - a.dy);
    if (S.preset === 'soon') return l.filter(s => s.next).sort((a, b) => a.next.d - b.next.d);
    return l.filter(s => s.stab >= 3 && s.dy > 0).sort((a, b) => b.score - a.score);
  }
  const find = () => { const q = S.q.trim().toLowerCase(); S.data.forEach(calc);
    return S.data.filter(s => (s.name + ' ' + s.id + ' ' + s.isin + ' ' + s.full).toLowerCase().includes(q))
      .sort((a, b) => (a.id.toLowerCase() === q ? -1 : 0) - (b.id.toLowerCase() === q ? -1 : 0) || b.val - a.val); };

  /* ---------- список ---------- */
  const chg = s => `<span class="sk-ch ${s.chg >= 0 ? 'sk-up' : 'sk-dn'}">${s.chg >= 0 ? '+' : ''}${n1(s.chg)}%</span>`;
  const row = s => `<button class="bd-r" data-sel="${esc(s.id)}"><i class="bd-dot ${s.risk || ''}"></i><div class="m"><b>${esc(s.name)}</b><span>${rub(s.px)} · ${chg(s)}${s.stab != null ? ' · выплат ' + s.stab + '/5 лет' : ''}</span></div><div class="y"><b>${s.dy != null ? pct(s.dy) : '—'}</b><small>${S.preset === 'soon' && s.next ? 'отсечка ' + dt(s.next.d) : 'дивиденд за год'}</small></div></button>`;
  const topCard = (s, i) => `<button class="bd-tc" data-sel="${esc(s.id)}"><i>№${i + 1}</i><b>${esc(s.name)}</b><strong>${pct(s.dy)}</strong><small>выплат ${s.stab}/5 лет · ${rub(s.px)}</small></button>`;

  function renderList() {
    const q = S.q.trim();
    let h = `<label class="bd-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="skQ" type="search" autocomplete="off" placeholder="Поиск: компания, тикер или ISIN" value="${esc(S.q)}">${q ? '<button type="button" data-clear="1" aria-label="Очистить">×</button>' : ''}</label>`;
    if (S.loading && !S.data) return h + '<div class="bd-empty">Загружаю акции Мосбиржи…</div>';
    if (S.err && !S.data) return h + `<div class="bd-empty">${esc(S.err)}</div><button class="bd-reload" data-reload="1">Повторить</button>`;
    if (!S.data) return h;
    if (q.length >= 1) { const r = find(); return h + (r.length ? `<div class="bd-h"><h3>Результаты</h3><span>${r.length}</span></div><div class="bd-list">${r.slice(0, 40).map(row).join('')}</div>` : '<div class="bd-empty">Ничего не нашлось.</div>'); }
    h += `<div class="bd-chips">${PRESETS.map(([k, t]) => `<button data-p="${k}" class="${S.preset === k ? 'active' : ''}">${t}</button>`).join('')}</div>`;
    const l = pick();
    if (!l.length) {
      const base = [...S.data].sort((a, b) => b.cap - a.cap).slice(0, S.limit);
      const note = S.divBusy ? 'Дивиденды подгружаются' + (S.nd ? ': ' + S.nd + ' из ' + NTOP : '') + '…'
        : S.dfail ? 'Не удалось загрузить дивиденды с Мосбиржи (' + esc(S.derr || 'нет ответа') + '). Нажмите «Обновить данные».'
        : 'Под выбранный фильтр ничего не нашлось. Показаны крупнейшие компании.';
      return h + `<div class="bd-h"><h3>Крупнейшие компании</h3><span>${base.length}</span></div><div class="bd-list">${base.map(row).join('')}</div><p class="sk-prog">${note}</p><button class="bd-reload" data-reload="1" style="margin-bottom:120px">Обновить данные</button>`;
    }
    if (S.preset !== 'soon') h += `<div class="bd-h"><h3>Топ дивидендных</h3><span>за последние 12 месяцев</span></div><div class="bd-top">${l.slice(0, 5).map(topCard).join('')}</div>`;
    h += `<div class="bd-h"><h3>${S.preset === 'soon' ? 'Ближайшие отсечки' : 'Все подходящие'}</h3><span>${l.length}</span></div><div class="bd-list">${l.slice(0, S.limit).map(row).join('')}</div>`;
    if (l.length > S.limit) h += `<button class="bd-more" data-more="1">Показать ещё (${l.length - S.limit})</button>`;
    if (S.nd && S.nd < NTOP) h += `<p class="sk-prog">Досчитываю дивиденды: ${S.nd} из ${NTOP}…</p>`;
    return h + `<p class="bd-note">Подборка по самым ликвидным акциям Мосбиржи. Данные обновлены ${S.at ? S.at.toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'}) : ''}. Прошлые дивиденды не гарантируют будущих. Список для изучения, не инвестиционная рекомендация.</p><button class="bd-reload" data-reload="1" style="margin-bottom:120px">Обновить данные</button>`;
  }

  /* ---------- экран акции ---------- */
  const calcOut = s => { const lots = Math.floor(S.sum / (s.px * s.lot)), n = lots * s.lot, inv = n * s.px, div = n * (s.ttm || 0) * (1 - TAX);
    return `<div class="bd-s"><span>Хватит на</span><b>${n} шт.${s.lot > 1 ? ' (' + lots + ' лот.)' : ''}</b></div><div class="bd-s"><span>Вложите</span><b>${rub(inv)}</b></div><div class="bd-s"><span>Дивиденды в год (после налога, по прошлому году)</span><b style="color:var(--profit)">${n && s.ttm ? '≈ ' + rub(div) : '—'}</b></div>`; };
  function spark(v) {
    if (v.length < 2) return 'Нет данных о ценах';
    const w = 320, h = 96, mn = Math.min(...v), mx = Math.max(...v), r = (mx - mn) || 1;
    const p = v.map((x, i) => (i / (v.length - 1) * w).toFixed(1) + ',' + (8 + (1 - (x - mn) / r) * (h - 16)).toFixed(1)).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="skg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".3"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs><polygon points="0,${h} ${p} ${w},${h}" fill="url(#skg)"/><polyline points="${p}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  async function loadCandles(s) {
    if (!S.cand[s.id]) {
      try {
        const j = await iss(`engines/stock/markets/shares/boards/TQBR/securities/${encodeURIComponent(s.id)}/candles.json?iss.meta=off&interval=24&from=${ymd(new Date(Date.now() - 183 * DAY))}`);
        const ci = j.candles.columns.indexOf('close'); S.cand[s.id] = j.candles.data.map(r => +r[ci]).filter(x => x > 0);
      } catch (e) { S.cand[s.id] = []; }
    }
    const e = S.sel === s.id ? $('skSvg') : null, v = S.cand[s.id]; if (!e) return;
    e.innerHTML = spark(v); const px = $('skPx'); if (px && v.length > 1) px.textContent = rub(Math.min(...v)) + ' — ' + rub(Math.max(...v));
  }
  function renderDetail(s) {
    calc(s);
    const g = (l, v, c) => `<div${c ? ` class="${c}"` : ''}><span>${l}</span><b>${v}</b></div>`, ds = S.divs[s.id];
    const hist = ds ? ds.slice(0, 8).map(x => `<div class="bd-s"><span>${dt(x.d)}${x.d > new Date() ? ' · ожидается' : ''}</span><b>${rub(x.v)}</b></div>`).join('') : '';
    const sd = s.dy != null, bad = !ds && S.failed[s.id], dash = bad ? 'н/д' : '…';
    return `<div class="bd-bar"><button data-back="1">‹ Назад</button><span></span></div>
      <h2 class="bd-title">${esc(s.name)}</h2><p class="bd-sub">${esc(s.full)}${s.isin ? ' · ' + esc(s.isin) : ''}</p>
      <section class="bd-yh"><div><small>Дивидендная доходность за год</small><strong>${sd ? pct(s.dy) : dash}</strong>${bad ? '<small>' + esc(S.derr || 'нет ответа') + '</small>' : ''}</div><div class="r">цена<b>${rub(s.px)}</b>за день<b>${chg(s)}</b></div></section>
      <section class="bd-card"><div class="bd-ch"><span>Цена за 6 месяцев</span><span id="skPx"></span></div><div id="skSvg" class="bd-svg">Загрузка…</div></section>
      <section class="bd-card"><h4>Параметры</h4><div class="bd-g">
        ${g('Дивиденд за 12 мес.', sd ? rub(s.ttm) + ' на акцию' : dash)}${g('Выплат за 5 лет', sd ? s.stab + ' из 5' : dash)}${g('Ближайшая отсечка', s.next ? dt(s.next.d) : '—')}${g('После налога 13%', sd ? pct(s.dy * (1 - TAX)) : dash, 'hl')}
        ${g('Лот', s.lot + ' шт.')}${g('Капитализация', big(s.cap))}${g('Оборот за день', big(s.val))}${g('Уровень листинга', s.level || '—')}</div></section>
      <section class="bd-card"><h4>Расчёт на вашу сумму</h4><label class="bd-sum"><span>Сумма, ₽</span><input id="skSum" type="text" inputmode="numeric" value="${S.sum.toLocaleString('ru-RU')}"></label><div id="skOut">${calcOut(s)}</div></section>
      <section class="bd-card"><h4>История дивидендов (по дате отсечки)</h4>${hist || (bad ? '<div class="bd-s"><span>Не удалось загрузить дивиденды: ' + esc(S.derr || 'нет ответа') + '</span><b></b></div><button class="bd-reload" data-retry="' + esc(s.id) + '">Повторить</button><a class="bd-link" href="https://iss.moex.com/iss/securities/' + encodeURIComponent(s.id) + '/dividends.json" target="_blank" rel="noopener">Открыть ответ биржи ↗</a>' : '<div class="bd-s"><span>' + (ds ? 'Выплат не найдено' : 'Загружаю…') + '</span><b></b></div>')}</section>
      <p class="bd-warn">Прошлые дивиденды не гарантируют будущих: компания может уменьшить или отменить выплату. Финансовые показатели компании здесь не учитываются, проверьте их отдельно.${sd && s.dy > 0.2 ? ' Доходность выше 20% часто связана с разовой выплатой.' : ''}</p>
      <a class="bd-link" href="https://www.moex.com/ru/issue.aspx?code=${encodeURIComponent(s.id)}" target="_blank" rel="noopener">Страница на Мосбирже ↗</a><p class="bd-note">Инструмент для расчёта, не инвестиционная рекомендация.</p>`;
  }

  function render() {
    const keep = document.activeElement && document.activeElement.id === 'skQ';
    const s = S.sel && S.data && S.data.find(x => x.id === S.sel);
    sv.innerHTML = s ? renderDetail(s) : renderList();
    if (s) { loadCandles(s); if (!S.divs[s.id] && !S.failed[s.id]) fetchDivs(s.id).then(() => S.sel === s.id && render()); }
    if (keep) { const i = $('skQ'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }

  document.addEventListener('ncap:mode', e => { sv.classList.toggle('hidden', e.detail !== 'stocks'); if (e.detail === 'stocks') { render(); load(false); } });
  sv.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sel) { S.sel = d.sel; render(); scrollTo(0, 0); return; }
    if (d.back) { S.sel = null; render(); return; }
    if (d.retry) { delete S.failed[d.retry]; render(); return; }
    if (d.clear) S.q = '';
    else if (d.p) { S.preset = d.p; S.limit = 15; }
    else if (d.more) S.limit += 15;
    else if (d.reload) { load(true); return; }
    else return;
    render();
  });
  sv.addEventListener('input', e => {
    if (e.target.id === 'skQ') { S.q = e.target.value; render(); return; }
    if (e.target.id === 'skSum') { const v = parseInt(e.target.value.replace(/\D/g, ''), 10); S.sum = v > 0 ? v : 0; const s = S.data.find(x => x.id === S.sel), o = $('skOut'); if (s && o) o.innerHTML = calcOut(s); }
  });
})();