/**
 * 통합 통계 — Sales Banner · Black Friday · Christmas · Trade In-Up · New Year · Lunar New Year 빌더의 다운로드 기록을 한곳에서.
 * 열쇠(HUB_STATS_KEY)를 한 번 넣으면 빌더를 골라 들어간다. 데이터는 허브 서버가 각 빌더에서 대신 받아 온다 (server.js).
 * 빌더마다 CSV 칸이 달라서(Sales 는 design·promotion…, BF·Christmas 는 item·detail) 아래 BUILDERS 에 화면 구성을 따로 둔다.
 */
import { REGIONS } from './regions.js';

const KEY_STORE = 'hub-stats-key';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

/* 블프 빌더가 이름을 바꾸기 전에 쌓인 에셋 id — 표시할 때만 새 이름으로 (블프 UsageStats 와 같다) */
const BF_RENAME = {
  'ad-teasing': 'dynamic', 'kv-main-motion': 'dynamic', 'kv-product-centric-1': 'hero-product',
  'kv-product-centric-2': 'hero-product-non-ac', 'kv-product-slot': 'product-slot', 'kv-product-slot-character': 'product-slot-joy-ryder',
};
const bfName = id => BF_RENAME[id] ?? id;

/**
 * 트레이드인업 초기 기록(11/23 오후)은 에셋 id 로 남았다 (in-b1-01-02-np, up-slot-v-dark-color-01 …).
 * 지금 빌더가 남기는 이름(Trade In · Horizontal Product 02 · Light · Color 01)과 같게 읽어 준다. 이미 이름이면 그대로.
 */
const TRADE_BASE = { 'b1-01-01': 'Horizontal Product 01', 'b1-01-02': 'Horizontal Product 02', 'b1-02-01': 'Vertical Product 01', 'b1-02-02': 'Vertical Product 02' };
const tradeName = id => {
  const m = /^(in|up)-(b1-0[12]-0[12]|slot-[vh])(.*)$/.exec(id ?? '');
  if (!m) return id;
  const [, v, base, rest] = m;
  const parts = [v === 'up' ? 'Trade Up' : 'Trade In'];
  if (base.startsWith('slot')) parts.push('Product Slot', base === 'slot-h' ? 'Horizontal' : 'Vertical');
  else parts.push(TRADE_BASE[base], /-dark/.test(rest) ? 'Dark' : 'Light');
  const c = /-color-(\d+)/.exec(rest);
  if (c) parts.push(`Color ${String(Number(c[1]) + 1).padStart(2, '0')}`);
  else if (/-eco/.test(rest)) parts.push('Eco');
  else parts.push('Color 01'); // 01 Standard — 변형 꼬리가 없는 컷
  return parts.join(' · ');
};

/** 뉴이어 · 루나 기록의 via 칸 — hub = 허브 카드 · direct = 빌더 주소로 바로 */
const viaName = v => (v === 'hub' ? 'Builder Hub' : v === 'direct' ? '빌더 주소로 바로' : v);

/**
 * 빌더별 화면 구성.
 *   files: 만들어진 파일 수 칸 · tabs: builder 칸으로 나누는 탭 (블프는 두 빌더가 한 CSV)
 *   bars(tab): [제목, 칸, 쪼갤 구분자?, 이름 바꾸기?] · cols(tab): [머리, r => 값]
 */
const BUILDERS = {
  // 뉴이어 · 루나 — 배너 스튜디오가 기록한다(같은 칸 + via: 허브 카드로 왔는지 · 빌더 주소로 바로 왔는지). 결과 썸네일(보기)도 다른 빌더와 같은 길(/api/output)로 — 2026-12-17 이후 다운로드부터.
  newyear: {
    name: 'New Year Builder', thumb: 'thumbs/new-year.png', files: 'files', filesLabel: '만들어진 파일',
    bars: () => [['국가별', 'country'], ['박스 타입 (비주얼)', 'item'], ['채널', 'detail'], ['지역', 'region'], ['들어온 길', 'via', null, null, viaName]],
    cols: () => [['박스 타입', r => r.item], ['채널', r => r.detail], ['파일 수', r => r.files], ['들어온 길', r => viaName(r.via)]],
  },
  lunar: {
    name: 'Lunar New Year Builder', thumb: 'thumbs/lunar-new-year.png', files: 'files', filesLabel: '만들어진 파일',
    bars: () => [['국가별', 'country'], ['액자 그림 (비주얼)', 'item'], ['채널', 'detail'], ['지역', 'region'], ['들어온 길', 'via', null, null, viaName]],
    cols: () => [['액자 그림', r => r.item], ['채널', r => r.detail], ['파일 수', r => r.files], ['들어온 길', r => viaName(r.via)]],
  },
  sales: {
    name: 'Sales Banner Builder', thumb: 'thumbs/sales.png', files: 'banners', filesLabel: '만들어진 배너',
    bars: () => [['국가별', 'country'], ['시안 (A/B)', 'design'], ['프로모션', 'promotion'], ['매체', 'channels', '|'], ['제품 (모델)', 'product_models', '|']],
    cols: () => [['시안', r => r.design], ['프로모션', r => r.promotion], ['제품', r => `${r.products ?? ''}${r.product_models ? ` · ${r.product_models}` : ''}`],
      ['박스', r => r.boxes], ['매체', r => r.channels], ['장수', r => r.banners]],
    tail: [['의견', r => r.comment]],
  },
  bf: {
    name: 'Black Friday Builder', thumb: 'thumbs/black-friday.png', files: 'files', filesLabel: '만들어진 파일',
    tabs: [['content-banner', 'Content Banner Builder'], ['promotion-page', 'Promotion Page Builder']],
    bars: tab => (tab === 'promotion-page'
      ? [['국가별', 'country'], ['구성 (스태틱 / 스태틱+모션)', 'detail'], ['Hero KV', 'item', '|', 'hero'], ['Benefit Summary', 'item', '|', 'card'],
        ['Promotion Banner', 'item', '|', 'promo'], ['Deal Banner', 'item', '|', 'deal']]
      : [['국가별', 'country'], ['에셋 (키비주얼)', 'item', '|', null, bfName], ['채널 / 구성', 'detail']]),
    cols: tab => [...(tab === 'promotion-page' ? [] : [['에셋', r => r.item]]), ['채널/구성', r => r.detail], ['파일 수', r => r.files]],
  },
  christmas: {
    name: 'Christmas Builder', thumb: 'thumbs/christmas.png', files: 'files', filesLabel: '만들어진 파일',
    bars: () => [['국가별', 'country'], ['비주얼 (타입 · 톤)', 'item'], ['받은 것 (채널 / 원본)', 'detail', null, null, d => (d === 'visual' ? 'Visual PNG (3000²)' : d)], ['지역', 'region']],
    cols: () => [['비주얼', r => r.item], ['받은 것', r => (r.detail === 'visual' ? 'Visual PNG (3000²)' : r.detail)], ['파일 수', r => r.files]],
  },
  trade: {
    name: 'Trade In-Up Builder', thumb: 'thumbs/trade-in-up.png', files: 'files', filesLabel: '만들어진 파일',
    bars: () => [['국가별', 'country'], ['비주얼 (에셋)', 'item', null, null, tradeName], ['받은 것 (채널 / 원본)', 'detail', null, null, d => (d === 'visual' ? 'Visual PNG' : d)], ['지역', 'region']],
    cols: () => [['비주얼', r => tradeName(r.item)], ['받은 것', r => (r.detail === 'visual' ? 'Visual PNG' : r.detail)], ['파일 수', r => r.files]],
  },
};

let key = localStorage.getItem(KEY_STORE) || '';
let view = { builder: null, tab: null, period: { kind: 'all' } };
const cache = {}; // builder → rows

/* 서버는 UTC(ISO) — 화면에서는 보는 사람의 현지 시각으로 */
const p2 = n => String(n).padStart(2, '0');
const local = r => { const d = new Date(r.time ?? ''); return Number.isNaN(d.getTime()) ? null : d; };
const ym = r => { const d = local(r); return d ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}` : ''; };
const day = r => { const d = local(r); return d ? `${ym(r)}-${p2(d.getDate())}` : ''; };
const stamp = r => { const d = local(r); return d ? `${day(r)} ${p2(d.getHours())}:${p2(d.getMinutes())}` : ''; };
function inPeriod(r, p) {
  if (p.kind === 'all') return true;
  if (p.kind === 'month') return ym(r) === p.ym;
  if (p.kind === 'year') return ym(r).slice(0, 4) === p.y;
  const d = local(r);
  return !!d && d.getTime() >= Date.now() - p.n * 86400000;
}
function periodLabel(p) {
  if (p.kind === 'all') return '전체';
  if (p.kind === 'days') return `최근 ${p.n}일`;
  if (p.kind === 'year') return `${p.y}년`;
  const [y, m] = p.ym.split('-');
  return `${y}년 ${Number(m)}월`;
}
/** 값별 건수 — split 이면 한 칸을 쪼개 세고, prefix 면 'hero:…' 처럼 그 머리만 */
function tally(list, field, split, prefix, rename = v => v) {
  const m = new Map();
  for (const r of list) {
    const raw = (r[field] ?? '').trim();
    let vals = split ? raw.split(split).filter(Boolean) : [raw];
    if (prefix) vals = vals.filter(v => v.startsWith(`${prefix}:`)).map(v => v.slice(prefix.length + 1));
    else if (!vals.length) vals = [''];
    for (const v of vals) { const k = rename(v) || '(없음)'; m.set(k, (m.get(k) ?? 0) + 1); }
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

async function api(path) {
  const res = await fetch(`/api/stats/${path}${path.includes('?') ? '&' : '?'}key=${encodeURIComponent(key)}`);
  if (res.status === 403) { localStorage.removeItem(KEY_STORE); key = ''; throw new Error('열쇠가 맞지 않습니다.'); }
  if (res.status === 503) throw new Error((await res.json()).error || '서버 설정이 빠졌습니다.');
  if (!res.ok) throw new Error(`서버 오류 (${res.status})`);
  return res.json();
}
const rowsOf = async (b, fresh) => (cache[b] && !fresh ? cache[b] : (cache[b] = (await api(`${b}/usage.json`)).rows));

async function unlock(k) {
  key = k;
  $('#gateErr').hidden = true;
  $('#gateBtn').textContent = '확인 중…';
  try {
    await api('check');
    localStorage.setItem(KEY_STORE, k);
    $('#gate').hidden = true;
    $('#main').hidden = false;
    $('#actions').hidden = false;
    route();
  } catch (e) {
    $('#gate').hidden = false;
    $('#main').hidden = true;
    $('#gateErr').textContent = e.message;
    $('#gateErr').hidden = false;
  } finally {
    $('#gateBtn').textContent = '열기';
  }
}

/* 주소 #sales · #bf · #christmas 로 바로 들어간다 (뒤로 가기 됨) */
function route() {
  const b = location.hash.slice(1);
  if (BUILDERS[b]) {
    if (view.builder !== b) view = { builder: b, tab: BUILDERS[b].tabs?.[0][0] ?? null, period: { kind: 'all' }, page: 1 };
    void renderBuilder();
  } else { view.builder = null; void renderHome(); }
}

async function renderHome() {
  $('#csv').hidden = true;
  $('#main').innerHTML = `<p class="card-title" style="margin:0">빌더를 고르세요</p>
    <div class="picks">${Object.entries(BUILDERS).map(([b, c]) => `
      <a class="card pick" href="#${b}" data-pick="${b}" style="text-decoration:none">
        <div class="pick-thumb"><img src="${c.thumb}" alt="" loading="lazy" draggable="false" /></div><h3>${esc(c.name)}</h3>
        <span class="muted">다운로드</span><span class="num" data-num>…</span><dl data-dl></dl></a>`).join('')}
    </div>`;
  await Promise.all(Object.entries(BUILDERS).map(async ([b, c]) => {
    const el = $(`[data-pick="${b}"]`);
    try {
      const rows = await rowsOf(b);
      const last = rows.map(local).filter(Boolean).sort((x, y) => y - x)[0];
      const recent = rows.filter(r => inPeriod(r, { kind: 'days', n: 30 })).length;
      el.querySelector('[data-num]').textContent = rows.length;
      el.querySelector('[data-dl]').innerHTML = `<dt>최근 30일</dt><dd>${recent}</dd>
        <dt>${esc(c.filesLabel)}</dt><dd>${rows.reduce((a, r) => a + (Number(r[c.files]) || 0), 0)}</dd>
        <dt>마지막 사용</dt><dd>${last ? stamp({ time: last.toISOString() }) : '—'}</dd>`;
    } catch (e) {
      el.querySelector('[data-num]').textContent = '—';
      el.querySelector('[data-dl]').innerHTML = `<dt>오류</dt><dd class="err">${esc(e.message)}</dd>`;
    }
  }));
}

const bars = (title, data, total) => `
  <div class="card"><p class="card-title">${esc(title)}</p>
    ${data.length ? data.slice(0, 12).map(([k, n]) => `
      <div class="bar-row"><span title="${esc(k)}">${esc(k)}</span><div class="bar"><i style="width:${total ? (n / total) * 100 : 0}%"></i></div><span>${n}</span></div>`).join('')
    : '<p class="muted">기록 없음</p>'}
  </div>`;

async function renderBuilder(fresh = false) {
  const b = view.builder, c = BUILDERS[b];
  $('#csv').hidden = false;
  $('#csv').href = `/api/stats/${b}/usage.csv?key=${encodeURIComponent(key)}&tz=${encodeURIComponent(TZ)}`;
  if (!cache[b] || fresh) $('#main').innerHTML = `<a class="chip back" href="#">← 빌더 목록</a><p class="muted">불러오는 중… (빌더 서버가 잠들어 있으면 조금 걸립니다)</p>`;
  let all;
  try { all = await rowsOf(b, fresh); } catch (e) { $('#main').innerHTML = `<a class="chip back" href="#">← 빌더 목록</a><p class="err">${esc(e.message)}</p>`; return; }
  if (view.builder !== b) return;
  if (view.tab) all = all.filter(r => r.builder === view.tab);

  const mm = new Map();
  for (const r of all) { const k = ym(r); if (!k) continue; const v = mm.get(k) ?? { count: 0, files: 0 }; v.count++; v.files += Number(r[c.files]) || 0; mm.set(k, v); }
  const months = [...mm.entries()].sort((a, b2) => a[0].localeCompare(b2[0]));
  const years = [...new Set(months.map(([k]) => k.slice(0, 4)))].sort().reverse();
  const max = Math.max(1, ...months.map(([, v]) => v.count));
  const { period } = view;
  const shown = all.filter(r => inPeriod(r, period));
  const total = shown.length;
  const files = shown.reduce((a, r) => a + (Number(r[c.files]) || 0), 0);
  const days = new Set(shown.map(day)).size;
  const chips = [{ kind: 'all' }, { kind: 'days', n: 30 }, { kind: 'days', n: 90 }, ...years.map(y => ({ kind: 'year', y }))];
  const same = (a, b2) => JSON.stringify(a) === JSON.stringify(b2);
  const cols = [['시각', r => stamp(r)], ['지역', r => r.region], ['국가', r => r.country], ...c.cols(view.tab)];
  log = { all, shown, cols, tail: c.tail ?? [], regions: regionMap(cache[b]) };

  $('#main').innerHTML = `
    <a class="chip back" href="#">← 빌더 목록</a>
    <p class="card-title" style="margin:0;font-size:20px">${esc(c.name)}</p>
    ${c.tabs ? `<div class="tabs">${c.tabs.map(([k, l]) => `<button type="button" class="tab${view.tab === k ? ' on' : ''}" data-tab="${k}">${esc(l)}</button>`).join('')}</div>` : ''}
    <div class="chips">
      ${chips.map(p => `<button type="button" class="chip${same(p, period) ? ' on' : ''}" data-period='${JSON.stringify(p)}'>${periodLabel(p)}</button>`).join('')}
      ${period.kind === 'month' ? `<span class="chip on">${periodLabel(period)}</span>` : ''}
    </div>
    <div class="kpis">
      ${[['다운로드 횟수', total], [c.filesLabel, files], ['사용한 날', days]].map(([k, v]) => `
        <div class="card kpi"><span class="muted">${k} · ${periodLabel(period)}</span><b>${v}</b></div>`).join('')}
    </div>
    <div class="card">
      <p class="card-title" style="display:flex;justify-content:space-between">월별 다운로드 <span class="muted">막대를 누르면 그 달만 봅니다 · 이 표는 항상 전체 기간</span></p>
      ${months.length ? `<div class="months">${months.map(([k, v]) => `
        <button type="button" class="month${period.kind === 'month' && period.ym === k ? ' on' : ''}" data-month="${k}" title="${k} · 다운로드 ${v.count}회 · ${esc(c.filesLabel)} ${v.files}">
          <em>${v.count}</em><i style="height:${(v.count / max) * 100}%"></i><em>${Number(k.slice(5))}월</em>
        </button>`).join('')}</div>` : '<p class="muted">기록 없음</p>'}
    </div>
    <div class="grid2">${c.bars(view.tab).map(([t, f, sp, pre, rn]) => bars(t, tally(shown, f, sp, pre, rn), total)).join('')}</div>
    <div class="card">
      <p class="card-title" id="log">최근 기록 <span class="muted" id="logMeta"></span></p>
      <div class="filters">${FILTERS.map(filterBox).join('')}</div>
      <div id="logBody"></div>
    </div>`;
  renderLog();
}

const PER = 50;
let log = null; // 지금 화면의 최근 기록 재료 { all, shown, cols, tail, regions } — renderBuilder 가 채운다

/* 최근 기록 필터 — 지역 · 국가 · 채널 (여러 개 체크). 최근 기록 표에만 걸리고 위쪽 집계는 그대로다 */
const NONE = '(없음)';
const one = v => [String(v ?? '').trim() || NONE];
/** 채널 칸은 빌더마다 다르다 — Sales 는 channels('|' 로 여러 개), 나머지는 detail. 이름은 표에 보이는 대로 */
function channelsOf(r) {
  if (view.builder === 'sales') { const v = (r.channels ?? '').split('|').map(x => x.trim()).filter(Boolean); return v.length ? v : [NONE]; }
  if (r.detail === 'visual' && view.builder === 'christmas') return ['Visual PNG (3000²)'];
  if (r.detail === 'visual' && view.builder === 'trade') return ['Visual PNG'];
  return one(r.detail);
}

/*
  지역 필터 값은 지역 코드(ASIA · EUROPE …)만 — 옛 기록은 region 칸에 IP 위치(Seoul · Hesse …)나 DIRECT 가 남아 있어 국가 코드로 정한다.
  국가 → 지역은 ① 이 빌더에서 지역 코드가 제대로 찍힌 기록 ② 허브 국가 목록(regions.js) ③ 아래 목록 순서로 찾는다. 표의 지역 열은 기록 그대로 보여 준다.
*/
const REGION_CODES = new Set(REGIONS.map(g => g.code));
const MORE_COUNTRIES = {
  ASIA: 'BD BN BT FJ KH LA LK MM MN MO MV NP NZ PG',
  EUROPE: 'AD AL BA BG CY EE FI GR HR IE IS LI LT LU LV MC MD ME MK MT NO RO RS SI SK UA XK',
  MEA: 'AF AO BH BW CD CI CM DJ DZ ET GA GH IL IQ IR JO KE KW LB LY MG ML MR MU MZ NA NG OM PK PS QA RW SD SN SO SY TN TZ UG YE ZM ZW',
  'N.AMERICA': 'BM GL',
  CAC: 'AG AW BB BS BZ CR CU CW DM DO GD GT HN HT JM KN KY LC NI PR SV TT VC VI',
  'S.AMERICA': 'AR BO EC GF GY PY SR UY VE',
  CIS: 'AM AZ BY GE KG TJ TM UZ',
};
const KNOWN_REGIONS = new Map([
  ...Object.entries(MORE_COUNTRIES).flatMap(([g, list]) => list.split(' ').map(c => [c, g])),
  ...REGIONS.flatMap(g => g.countries.map(([, c]) => [c, g.code])),
]);
const code = v => String(v ?? '').trim().toUpperCase();
/** 국가 → 지역 — 기록에 지역 코드가 둘 이상으로 찍힌 국가는 많은 쪽으로 */
function regionMap(rows) {
  const seen = new Map();
  for (const r of rows) {
    const g = code(r.region), c = code(r.country);
    if (!c || !REGION_CODES.has(g)) continue;
    const n = seen.get(c) ?? seen.set(c, new Map()).get(c);
    n.set(g, (n.get(g) ?? 0) + 1);
  }
  return new Map([...KNOWN_REGIONS, ...[...seen].map(([c, n]) => [c, [...n].sort((a, b) => b[1] - a[1])[0][0]])]);
}
const regionOf = r => (REGION_CODES.has(code(r.region)) ? code(r.region) : log.regions.get(code(r.country)) ?? NONE);
const FILTERS = [['region', '지역', r => [regionOf(r)]], ['country', '국가', r => one(r.country)], ['channel', '채널', channelsOf]];
const picked = id => ((view.filter ??= {})[id] ??= new Set());
const passes = (r, [id, , values]) => !picked(id).size || values(r).some(v => picked(id).has(v));

/** 고를 수 있는 값 — 이 빌더(탭)의 전체 기간 기록에서. 국가는 고른 지역 안의 것만 */
function optionsOf([id, , values]) {
  const src = id === 'country' ? log.all.filter(r => passes(r, FILTERS[0])) : log.all;
  return [...new Set(src.flatMap(values))].sort((a, b) => (a === NONE) - (b === NONE) || a.localeCompare(b));
}
const filterLabel = ([id, name]) => {
  const v = [...picked(id)];
  return !v.length ? name : `${name} · ${v[0]}${v.length > 1 ? ` 외 ${v.length - 1}` : ''}`;
};
const filterList = f => optionsOf(f).map(v => `
  <label title="${esc(v)}"><input type="checkbox" value="${esc(v)}"${picked(f[0]).has(v) ? ' checked' : ''} /><span>${esc(v)}</span></label>`).join('')
  || '<p class="muted">기록 없음</p>';
const filterBox = f => `
  <div class="filter" data-filter="${f[0]}">
    <button type="button" class="chip${picked(f[0]).size ? ' on' : ''}" data-filter-btn aria-expanded="false"><span>${esc(filterLabel(f))}</span></button>
    <div class="filter-panel" role="group" aria-label="${f[1]}" hidden>
      <div class="filter-list">${filterList(f)}</div>
      <button type="button" class="filter-clear" data-filter-clear>선택 해제</button>
    </div>
  </div>`;

/** 체크가 바뀌면 — 펼친 목록은 그대로 두고 버튼 글자와 표만 다시 그린다 (1페이지부터) */
function filterChanged(id) {
  if (id === 'region') {
    const ok = new Set(optionsOf(FILTERS[1]));
    for (const v of picked('country')) if (!ok.has(v)) picked('country').delete(v); // 고른 지역 밖의 국가는 풀린다
    $('[data-filter="country"] .filter-list').innerHTML = filterList(FILTERS[1]);
  }
  for (const f of FILTERS) {
    const btn = $(`[data-filter="${f[0]}"] [data-filter-btn]`);
    btn.classList.toggle('on', picked(f[0]).size > 0);
    btn.firstElementChild.textContent = filterLabel(f);
  }
  view.page = 1;
  renderLog();
}
/** keep 만 펼치고 나머지는 접는다 */
function openFilter(keep) {
  document.querySelectorAll('.filter').forEach(el => {
    el.querySelector('.filter-panel').hidden = el !== keep;
    el.querySelector('[data-filter-btn]').setAttribute('aria-expanded', String(el === keep));
  });
}

/** 최근 기록 표 — 한 페이지 PER 건, 아래 페이지 버튼으로 넘긴다 (기간·탭·필터를 바꾸면 1페이지로) */
function renderLog() {
  const { shown, cols, tail } = log;
  const list = shown.filter(r => FILTERS.every(f => passes(r, f)));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const page = Math.min(Math.max(1, view.page || 1), pages);
  const rows = [...list].reverse().slice((page - 1) * PER, page * PER);
  $('#logMeta').textContent = `· ${periodLabel(view.period)} ${list.length}건${pages > 1 ? ` · ${(page - 1) * PER + 1}–${Math.min(page * PER, list.length)}번째` : ''} · 시각은 ${TZ} 기준`;
  $('#logBody').innerHTML = `
      <div style="overflow-x:auto"><table>
        <thead><tr>${[...cols, ['결과'], ...tail].map(([h]) => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr>
          ${cols.map(([, f]) => `<td title="${esc(f(r))}">${esc(f(r))}</td>`).join('')}
          <td>${r.output ? `<button type="button" data-view="${esc(r.output)}">보기</button>` : '<span class="muted">—</span>'}</td>
          ${tail.map(([, f]) => `<td title="${esc(f(r))}">${esc(f(r))}</td>`).join('')}
        </tr>`).join('')}</tbody>
      </table></div>
      ${pager(page, pages)}`;
}

/** ‹ 1 … 4 5 [6] 7 8 … 20 › — 처음·끝과 지금 페이지 앞뒤 2개만 보이고 나머지는 … */
function pager(page, pages) {
  if (pages <= 1) return '';
  const nums = [...new Set([1, pages, ...Array.from({ length: 5 }, (_, i) => page - 2 + i)])]
    .filter(n => n >= 1 && n <= pages).sort((a, b2) => a - b2);
  const btn = (n, label, extra = '') => `<button type="button" class="pg${n === page && !extra ? ' on' : ''}" data-page="${n}"${extra}>${label}</button>`;
  let out = btn(page - 1, '‹', page === 1 ? ' disabled aria-label="Previous"' : ' aria-label="Previous"');
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out += '<span class="pg-gap">…</span>'; out += btn(n, n); });
  out += btn(page + 1, '›', page === pages ? ' disabled aria-label="Next"' : ' aria-label="Next"');
  return `<nav class="pager" aria-label="최근 기록 페이지">${out}</nav>`;
}

/* 결과 보기 — 파일별 썸네일(긴 변 600px). 파일 이름 앞부분(채널·기기)으로 묶는다 */
async function showOutput(id) {
  const b = view.builder;
  const r = cache[b].find(x => x.output === id);
  const src = n => `/api/stats/${b}/output/file?id=${encodeURIComponent(id)}&name=${encodeURIComponent(n)}&key=${encodeURIComponent(key)}`;
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div class="modal-box">
    <div class="modal-head"><div><p class="card-title" style="margin:0">결과 보기</p>
      <p class="muted" style="margin:4px 0 0">${esc(BUILDERS[b].name)} · ${esc(stamp(r))} · ${esc(r.country)} · 썸네일(긴 변 600px, 영상 제외)</p></div>
      <button type="button" class="chip" data-close>닫기</button></div>
    <div data-body><p class="muted">불러오는 중…</p></div></div>`;
  document.body.append(modal);
  const close = () => { modal.remove(); window.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') { const z = document.querySelector('.zoom'); z ? z.remove() : close(); } };
  window.addEventListener('keydown', onKey);
  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('[data-close]')) return close();
    const t = e.target.closest('[data-zoom]');
    if (!t) return;
    const z = document.createElement('div');
    z.className = 'zoom';
    z.innerHTML = `<img src="${src(t.dataset.zoom)}" alt="" /><span>${esc(t.dataset.zoom)}</span>`;
    z.addEventListener('click', () => z.remove());
    document.body.append(z);
  });
  try {
    const { files } = await api(`${b}/output?id=${encodeURIComponent(id)}`);
    const groups = new Map();
    for (const f of files) { const g = f.split('-')[0]; groups.set(g, [...(groups.get(g) ?? []), f]); }
    modal.querySelector('[data-body]').innerHTML = files.length
      ? [...groups].map(([g, names]) => `<p style="margin:0;font-weight:600">${esc(g.toUpperCase())} <span class="muted">· ${names.length}장</span></p>
          <div class="thumbs">${names.map(n => `<button type="button" data-zoom="${esc(n)}"><img src="${src(n)}" alt="" loading="lazy" /><small>${esc(n)}</small></button>`).join('')}</div>`).join('')
      : '<p class="muted">저장된 썸네일이 없습니다.</p>';
  } catch (e) {
    modal.querySelector('[data-body]').innerHTML = `<p class="err">${esc(e.message)}</p>`;
  }
}

$('#gateForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#keyInput').value.trim(); if (v) void unlock(v); });
$('#reload').addEventListener('click', () => { if (view.builder) void renderBuilder(true); else { Object.keys(cache).forEach(k => delete cache[k]); void renderHome(); } });
$('#logout').addEventListener('click', () => { localStorage.removeItem(KEY_STORE); location.hash = ''; location.reload(); });
window.addEventListener('hashchange', () => { if (key && $('#gate').hidden) route(); });
$('#main').addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) { view.tab = t.dataset.tab; view.period = { kind: 'all' }; view.page = 1; view.filter = null; return void renderBuilder(); }
  const c = e.target.closest('[data-period]');
  if (c) { view.period = JSON.parse(c.dataset.period); view.page = 1; return void renderBuilder(); }
  const m = e.target.closest('[data-month]');
  if (m) { view.period = view.period.kind === 'month' && view.period.ym === m.dataset.month ? { kind: 'all' } : { kind: 'month', ym: m.dataset.month }; view.page = 1; return void renderBuilder(); }
  const pg = e.target.closest('[data-page]');
  if (pg && !pg.disabled) { view.page = Number(pg.dataset.page); return void renderBuilder().then(() => $('#log')?.scrollIntoView({ block: 'start' })); }
  const v = e.target.closest('[data-view]');
  if (v) void showOutput(v.dataset.view);
});
$('#main').addEventListener('change', e => {
  const box = e.target.closest('.filter');
  if (!box) return;
  const set = picked(box.dataset.filter);
  if (e.target.checked) set.add(e.target.value); else set.delete(e.target.value);
  filterChanged(box.dataset.filter);
});
document.addEventListener('click', e => {
  const box = e.target.closest('.filter');
  if (!box) return openFilter(null);
  if (e.target.closest('[data-filter-btn]')) return openFilter(box.querySelector('.filter-panel').hidden ? box : null);
  if (e.target.closest('[data-filter-clear]')) {
    picked(box.dataset.filter).clear();
    box.querySelectorAll('input').forEach(i => { i.checked = false; });
    filterChanged(box.dataset.filter);
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') openFilter(null); });

if (key) void unlock(key);
