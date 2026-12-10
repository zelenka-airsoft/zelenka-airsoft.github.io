/* ===== Додаткові функції сайту (окремо від script.js, де лежать налаштування бота) ===== */
const sel = document.getElementById('f-loc');

/* Обрати локацію у формі й підсвітити поле */
function pickLocation(name) {
  sel.value = name;
  sel.classList.remove('flash');
  void sel.offsetWidth;          // перезапуск анімації
  sel.classList.add('flash');
}

/* Кнопки «Обрати» на картках локацій */
document.querySelectorAll('.card .btn').forEach(btn => {
  btn.addEventListener('click', () => {
    pickLocation(btn.closest('.card').querySelector('h3').textContent);
  });
});

/* Інтерактивна карта полігону: фото, характеристики, кнопка запису */
const mi = id => document.getElementById(id);
let currentSector = null;
function showSector(s) {
  currentSector = s.dataset.loc;
  mi('mi-photo').className = 'mi-photo ph ' + s.dataset.ph;
  mi('mi-code').textContent = 'Сектор ' + s.querySelector('.code').textContent;
  mi('mi-name').textContent = s.dataset.loc;
  mi('mi-desc').textContent = s.dataset.desc;
  mi('mi-area').textContent = s.dataset.area;
  mi('mi-max').textContent = 'до ' + s.dataset.max;
  const pips = mi('mi-diff');
  pips.replaceChildren(...Array.from({ length: 5 }, (_, i) => {
    const p = document.createElement('i');
    if (i < +s.dataset.diff) p.className = 'on';
    return p;
  }));
  mi('mi-stats').hidden = false;
  mi('mi-btn').hidden = false;
  document.querySelectorAll('.sector.on').forEach(x => x.classList.remove('on'));
  s.classList.add('on');
}
document.querySelectorAll('.sector').forEach(s => {
  s.addEventListener('mouseenter', () => showSector(s));
  s.addEventListener('focus', () => showSector(s));
  s.addEventListener('click', e => { e.preventDefault(); showSector(s); });
});
mi('mi-btn').addEventListener('click', () => { if (currentSector) pickLocation(currentSector); });

/* Кнопка «Нагору» */
const toTop = document.getElementById('to-top');
addEventListener('scroll', () => toTop.classList.toggle('show', scrollY > 600), { passive: true });

/* Закрити фото в галереї клавішею Esc */
addEventListener('keydown', e => {
  if (e.key === 'Escape' && location.hash.startsWith('#g')) location.hash = 'gallery';
});

/* ===== Хронограф: стрілка, позначка ліміту і максимальна швидкість ===== */
const fpsIn = document.getElementById('fps');
const massIn = document.getElementById('mass');
const clsIn = document.getElementById('cls');
function gauge() {
  const m = massIn.value / 1000;
  const v = fpsIn.value * 0.3048;
  const e = m * v * v / 2;
  const limit = +clsIn.value;
  const angle = d => -90 + Math.min(d, 2.5) / 2.5 * 180;   // 0…2,5 Дж → -90°…90°
  document.getElementById('needle').style.setProperty('--a', angle(e) + 'deg');
  document.getElementById('g-limit').style.transform = `rotate(${angle(limit)}deg)`;
  const maxFps = Math.floor(Math.sqrt(2 * limit / m) / 0.3048);
  const diff = maxFps - fpsIn.value;
  const cls = clsIn.options[clsIn.selectedIndex].text.split(' —')[0];
  document.getElementById('maxfps').innerHTML =
    `Для кулі ${massIn.options[massIn.selectedIndex].text} у класі «${cls}» максимум <b>${maxFps} fps</b>. ` +
    (diff >= 0 ? `Запас: ${diff} fps.` : `Треба зменшити на ${-diff} fps.`);
}
[fpsIn, massIn, clsIn].forEach(el => el.addEventListener('input', gauge));
gauge();

/* ===== Надсилання в Telegram (токен і chat_id беруться зі script.js) ===== */
async function sendTG(text) {
  const res = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
    method: 'POST',
    body: new URLSearchParams({ chat_id: TG_CHAT_ID, text })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.description);
  store.touch();
}

/* ===== Форма «Підтримка» ===== */
document.getElementById('ask-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector('button'), st = document.getElementById('ask-status');
  const val = id => document.getElementById(id).value.trim();
  btn.disabled = true; btn.textContent = 'Надсилаю…';
  try {
    await sendTG(['❓ Питання в підтримку', '', 'Ім’я: ' + val('q-name'), 'Відповісти: ' + val('q-contact'),
      'Тема: ' + val('q-topic'), '', val('q-text')].join('\n'));
    st.textContent = 'Питання надіслано. Відповімо найближчим часом.'; st.className = 'form-status st-ok'; f.reset();
  } catch (err) {
    st.textContent = 'Помилка: ' + err.message; st.className = 'form-status st-err';
  } finally { btn.disabled = false; btn.textContent = 'Надіслати питання'; }
});

/* ===== Віджет підтримки: швидкі відповіді та чат ===== */
const log = document.getElementById('h-log');
function say(text, who) {
  const p = document.createElement('p');
  p.className = 'msg ' + who;
  p.textContent = text;
  log.append(p);
  log.scrollTop = log.scrollHeight;
}
document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
  say(c.textContent, 'me');
  setTimeout(() => say(c.dataset.a, 'bot'), 350);
}));
document.getElementById('h-form').addEventListener('submit', async e => {
  e.preventDefault();
  const text = document.getElementById('h-text'), contact = document.getElementById('h-contact');
  say(text.value, 'me');
  try {
    await sendTG(['💬 Повідомлення з віджета підтримки', '', 'Відповісти: ' + contact.value.trim(), '', text.value.trim()].join('\n'));
    say('Передав адміністратору. Відповімо на ' + contact.value.trim() + ' найближчим часом.', 'bot');
    text.value = '';
  } catch (err) {
    say('Не вдалося надіслати (' + err.message + '). Подзвони нам: +380 63 694 36 74.', 'bot');
  }
});


/* ===== Бронювання тарифу: <dialog> + підрахунок суми + Telegram ===== */
const dlg = document.getElementById('book');
const bForm = document.getElementById('book-form');
const fmt = n => n.toLocaleString('uk-UA') + ' ₴';
function bookTotal() {
  const plan = bForm.querySelector('input[name=plan]:checked');
  const count = +mi('b-count').value || 0;
  if (!plan) { mi('b-sum').textContent = '—'; mi('b-hint').textContent = 'Обери тариф'; return ''; }
  const lo = window.loadout && window.loadout.plan === plan.value ? window.loadout : null;
  const price = lo ? lo.price : +plan.dataset.price;
  if (plan.dataset.unit === 'group') {
    mi('b-sum').textContent = 'від ' + fmt(price);
    mi('b-hint').textContent = `Ціна за всю групу, мінімум ${plan.dataset.min} гравців. Точну суму назве адміністратор.`;
    mi('b-count').min = plan.dataset.min;
    return 'від ' + fmt(price) + ' за групу';
  }
  mi('b-count').min = 1;
  const rank = +mi('b-disc').value, group = count >= 6 ? 10 : 0;
  const disc = Math.max(rank, group);
  const why = disc === 0 ? '' : disc === group && group >= rank ? 'команда від 6 гравців' : 'знижка за званням';
  const full = price * count, sum = Math.round(full * (100 - disc) / 100);
  mi('b-sum').textContent = fmt(sum);
  mi('b-hint').textContent = `${count} × ${fmt(price)}` + (lo ? ` · клас «${lo.name}»` : '') +
    (disc ? ` · було ${fmt(full)}, −${disc}% (${why})` : (count >= 4 ? ' · ще ' + (6 - count) + ' гравц. — і буде −10%' : ''));
  mi('b-sum').classList.toggle('disc', !!disc);
  return `${fmt(sum)} (${count} × ${fmt(price)}` + (disc ? `, −${disc}% ${why}` : '') + ')';
}
bForm.addEventListener('input', bookTotal);
document.querySelectorAll('.book-btn').forEach(b => b.addEventListener('click', () => {
  if (!b.dataset.keepLoadout) window.loadout = null;
  const lo = window.loadout;
  dlg.classList.toggle('with-lo', !!lo);
  mi('b-lo').hidden = !lo;
  mi('book-title').textContent = lo ? 'Бронювання спорядження' : 'Бронювання';
  if (lo) {
    mi('b-lo-name').textContent = `Клас «${lo.name}» · ${fmt(lo.price)} / гравець`;
    mi('b-lo-list').replaceChildren(...lo.items.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  }
  const r = bForm.querySelector(`input[name=plan][value=${b.dataset.plan}]`);
  r.checked = true;
  if (r.dataset.min && +mi('b-count').value < +r.dataset.min) mi('b-count').value = r.dataset.min;
  mi('b-step1').hidden = false; mi('b-step2').hidden = true; mi('b-status').textContent = '';
  bookTotal();
  dlg.showModal();
}));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });   // клік по фону закриває
bForm.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = bForm.querySelector('button[type=submit]');
  const plan = bForm.querySelector('input[name=plan]:checked');
  const game = mi('b-game').value === 'other' ? 'Своя дата: ' + (mi('b-date').value || 'не вказана') : mi('b-game').value;
  const total = bookTotal();
  btn.disabled = true; btn.textContent = 'Надсилаю…';
  try {
    const withLo = window.loadout && window.loadout.plan === plan.value;
    await sendTG([withLo ? '🎒 Бронювання спорядження' : '📋 Нове бронювання', '',
      'Тариф: ' + plan.nextElementSibling.querySelector('b').textContent,
      'Гра: ' + game,
      'Гравців: ' + mi('b-count').value,
      ...(withLo ? ['Клас: «' + window.loadout.name + '»', ...window.loadout.items.map(t => '  • ' + t), 'Відкласти комплект на кожного гравця'] : []),
      ...(+mi('b-disc').value ? ['Звання: ' + mi('b-disc').selectedOptions[0].text + ' (перевірити за журналом)'] : []),
      'Сума: ' + total,
      'Оплата: ' + bForm.querySelector('input[name=pay]:checked').value,
      '', 'Ім’я: ' + mi('b-name').value.trim(),
      'Телефон: ' + mi('b-phone').value.trim()].join('\n'));
    const prepaid = bForm.querySelector('input[name=pay]:checked').value === 'Передоплата';
    mi('b-done-text').textContent = prepaid
      ? 'Ми надішлемо реквізити для передоплати і підтвердимо місце телефоном.'
      : 'Ми зателефонуємо, щоб підтвердити місце. Оплата на місці перед грою.';
    store.add(formKey(bForm));
    mi('b-step1').hidden = true; mi('b-step2').hidden = false;
    bForm.reset();
  } catch (err) {
    mi('b-status').textContent = 'Помилка: ' + err.message;
    mi('b-status').className = 'form-status st-err';
  } finally { btn.disabled = false; btn.textContent = 'Підтвердити бронювання'; }
});

/* ===== Режим CSS ===== */
const cssBtn = document.getElementById('css-btn');
cssBtn.addEventListener('click', () => {
  const on = document.documentElement.classList.toggle('css-mode');
  cssBtn.setAttribute('aria-pressed', on);
});

/* ===== Денна / нічна тема (зберігається в браузері) ===== */
const themeBtn = document.getElementById('theme-btn');
function applyTheme(day) {
  document.documentElement.classList.toggle('day', day);
  themeBtn.setAttribute('aria-label', day ? 'Увімкнути нічну тему' : 'Увімкнути денну тему');
  try { localStorage.setItem('theme', day ? 'day' : 'night'); } catch (e) {}
}
try { if (localStorage.getItem('theme') === 'day') applyTheme(true); } catch (e) {}
themeBtn.addEventListener('click', e => {
  const day = !document.documentElement.classList.contains('day');
  const r = themeBtn.getBoundingClientRect();
  document.documentElement.style.setProperty('--vx', r.left + r.width / 2 + 'px');
  document.documentElement.style.setProperty('--vy', r.top + r.height / 2 + 'px');
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(() => applyTheme(day));
  } else applyTheme(day);
});


/* ===== Завдання місії: друк, стирання, наступне завдання ===== */
const missions = [
  ['УТРИМАТИ ФОРТЕЦЮ НА ВИСОТІ 37', 'Фортеця', 'С-3'],
  ['ЗАЧИСТИТИ ЦЕХИ ЗАВОДУ', 'Завод', 'С-2'],
  ['ПРОРВАТИСЯ ЧЕРЕЗ ЛІС ДО БАЗИ Б-1', 'Лісовий сектор', 'С-1'],
  ['ЗНАЙТИ ВИХІД ІЗ БУНКЕРА', 'Бункер', 'С-6'],
  ['ЗАХОПИТИ ПЕРЕХРЕСТЯ В МІСТІ', 'Мертве місто', 'С-4'],
  ['ЕВАКУЮВАТИ РАДИСТА ЗІ СЕЛА', 'Село', 'С-5']
];
const mText = document.getElementById('m-text'), mSector = document.getElementById('m-sector');
let mi_ = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function missionLoop() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  await sleep(2600);
  while (true) {
    for (let t = mText.textContent; t.length; t = t.slice(0, -1)) { mText.textContent = t.slice(0, -1); await sleep(22); }
    mSector.classList.add('hide');
    mi_ = (mi_ + 1) % missions.length;
    const [txt, loc, code] = missions[mi_];
    await sleep(300);
    mSector.textContent = `Сектор ${code} · ${loc}`;
    mSector.classList.remove('hide');
    for (let i = 1; i <= txt.length; i++) { mText.textContent = txt.slice(0, i); await sleep(45); }
    await sleep(3200);
  }
}
missionLoop();
mText.addEventListener('click', e => {
  e.preventDefault();
  const loc = missions[mi_][1];
  document.getElementById('map').scrollIntoView({ behavior: 'smooth' });
  const s = document.querySelector(`.sector[data-loc="${loc}"]`);
  if (s) showSector(s);
});

/* ===== Екран брифінгу (один раз за сесію) ===== */
const intro = document.getElementById('intro');
(function () {
  let seen = false;
  try { seen = sessionStorage.getItem('intro') === '1'; sessionStorage.setItem('intro', '1'); } catch (e) {}
  if (seen) { intro.classList.add('gone'); return; }
  const d = new Date();
  document.getElementById('i-date').textContent =
    d.toLocaleDateString('uk-UA') + ' · ' + d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' }) + ' · Початок брифінгу';
  const close = () => intro.classList.add('gone');
  intro.addEventListener('animationend', e => { if (e.animationName === 'intro-out') close(); });
  addEventListener('pointerdown', close, { once: true });
  addEventListener('keydown', close, { once: true });
})();

/* ===== Створи свій клас ===== */
const GUN = {"rifle": "https://upload.wikimedia.org/wikipedia/commons/d/d9/AK-47_silhouette.svg", "carbine": "https://upload.wikimedia.org/wikipedia/commons/f/fa/Colt_M4A1_silhouette.svg", "smg": "https://upload.wikimedia.org/wikipedia/commons/f/fb/H%26K_MP5_silhouette.svg", "lmg": "https://upload.wikimedia.org/wikipedia/commons/2/2f/H%26K_MG5_silhouette.svg", "dmr": "https://upload.wikimedia.org/wikipedia/commons/3/3b/Dragunov_silhouette.svg", "sniper": "https://upload.wikimedia.org/wikipedia/commons/6/64/Sako_TRG_silhouette.svg"};
const LO = {
  primary: [
    { id: 'ak', n: 'Штурмова гвинтівка', s: 'АК-платформа', gun: 'rifle', cls: 'Автомат', c: '#5b7a3a', st: [60, 70, 55, 55], add: 0, role: 'Штурмовик' },
    { id: 'm4', n: 'Карабін', s: 'M4-платформа', gun: 'carbine', cls: 'Автомат', c: '#5b7a3a', st: [55, 75, 62, 68], add: 0, role: 'Розвідник' },
    { id: 'smg', n: 'Пістолет-кулемет', s: 'для CQB', gun: 'smg', cls: 'Автомат', c: '#5b7a3a', st: [35, 90, 45, 90], add: 0, role: 'Штурм будівель' },
    { id: 'lmg', n: 'Кулемет', s: 'вогонь на придушення', gun: 'lmg', cls: 'Автомат', c: '#5b7a3a', st: [65, 95, 40, 25], add: 200, role: 'Підтримка' },
    { id: 'dmr', n: 'Марксманська гвинтівка', s: 'DMR з оптикою', gun: 'dmr', cls: 'DMR', c: '#9a8f3c', st: [80, 30, 85, 45], add: 200, role: 'Марксман' },
    { id: 'sn', n: 'Снайперська гвинтівка', s: 'болтова', gun: 'sniper', cls: 'Снайперка', c: '#c8a032', st: [95, 10, 95, 35], add: 250, role: 'Снайпер' }
  ],
  secondary: [
    { id: 'none2', n: 'Без додаткової', s: '+0 ₴', add: 0 },
    { id: 'pistol', n: 'Пістолет', s: '+100 ₴', add: 100, mob: -3 }
  ],
  tactical: [
    { id: 'none3', n: 'Без гранат', s: '+0 ₴', add: 0 },
    { id: 'smoke', n: 'Димова граната', s: '+80 ₴', add: 80 },
    { id: 'flash', n: 'Звукова граната', s: '+100 ₴', add: 100 }
  ],
  gear: [
    { id: 'base', n: 'Маска й окуляри', s: 'базовий прокат · 650 ₴', base: 650, plan: 'base', mob: 0 },
    { id: 'full', n: 'Повний комплект', s: 'шолом, розвантаження, камуфляж · 950 ₴', base: 950, plan: 'full', mob: -8 }
  ]
};
const statNames = ['Дальність', 'Скорострільність', 'Точність', 'Мобільність'];
for (const slot in LO) {
  const box = document.getElementById('lo-' + slot);
  LO[slot].forEach((o, i) => {
    const l = document.createElement('label'); l.className = 'lo-opt';
    const inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'lo-' + slot; inp.value = o.id; if (i === 0) inp.checked = true;
    const sp = document.createElement('span'); const b = document.createElement('b'); b.textContent = o.n;
    const em = document.createElement('em'); em.textContent = o.s; sp.append(b, em); l.append(inp, sp); box.append(l);
  });
}
mi('lo-stats').innerHTML = statNames.map(n => `<div class="st"><span>${n}</span><div class="st-bar"><i></i></div><b>0</b></div>`).join('');
const pick = slot => LO[slot].find(o => o.id === document.querySelector(`input[name=lo-${slot}]:checked`).value);
let lastGun = '';
function updateLoadout() {
  const p = pick('primary'), s = pick('secondary'), t = pick('tactical'), g = pick('gear');
  const total = g.base + p.add + s.add + t.add;
  const st = [...p.st]; st[3] = Math.max(5, st[3] + (s.mob || 0) + (g.mob || 0));
  document.querySelector('.lo').style.setProperty('--c', p.c);
  mi('lo-cls').textContent = p.cls;
  mi('lo-name').textContent = p.role;
  mi('lo-weapon').textContent = p.n;
  if (lastGun !== p.gun) { const g = mi('lo-gun'); g.style.setProperty('--g', `url('${GUN[p.gun]}')`); g.style.animation = 'none'; void g.offsetWidth; g.style.animation = ''; lastGun = p.gun; }
  mi('lo-pistol').hidden = s.id !== 'pistol';
  document.querySelectorAll('.st').forEach((row, i) => { row.querySelector('i').style.setProperty('--v', st[i]); row.querySelector('b').textContent = st[i]; });
  const rows = [[g.n, fmt(g.base)], [p.n, p.add ? '+' + fmt(p.add) : 'входить'], [s.n, s.add ? '+' + fmt(s.add) : '—'], [t.n, t.add ? '+' + fmt(t.add) : '—']];
  mi('lo-sum').replaceChildren(...rows.map(([a, b]) => { const li = document.createElement('li'); const x = document.createElement('span'); x.textContent = a; const y = document.createElement('span'); y.textContent = b; li.append(x, y); return li; }));
  mi('lo-total').textContent = fmt(total) + ' / гравець';
  return { p, s, t, g, total };
}
document.querySelector('.lo-slots').addEventListener('change', updateLoadout);
updateLoadout();
mi('lo-book').addEventListener('click', () => {
  const { p, s, t, g, total } = updateLoadout();
  const btn = document.querySelector(`.book-btn[data-plan=${g.plan}]`);
  btn.dataset.keepLoadout = '1';
  window.loadout = { plan: g.plan, price: total, name: p.role, items: [p.n, s.n, t.n, g.n].filter(x => !/^Без /.test(x)) };
  btn.click();
  delete btn.dataset.keepLoadout;
});

/* ===== Хітмаркер на кліках ===== */
addEventListener('pointerdown', e => {
  if (!e.target.closest('.btn, .chip, .sector, .tool, .lo-opt, .plan, .link-btn, .filter label, .tile')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const h = document.createElement('div');
  h.className = 'hit';
  h.style.left = e.clientX + 'px'; h.style.top = e.clientY + 'px';
  if (e.target.closest('.btn-main')) h.style.setProperty('--hc', '#c8a032');
  document.body.append(h);
  h.addEventListener('animationend', () => h.remove());
});

mi('b-lo-edit').addEventListener('click', () => { dlg.close(); document.getElementById('loadout').scrollIntoView({ behavior: 'smooth' }); });


/* ===== Звання: смужка досвіду і знижка ===== */
const RANKS = [...document.querySelectorAll('.rank')].map(r => ({ el: r, min: +r.dataset.min, name: r.querySelector('b').textContent, disc: parseInt(r.querySelector('strong').textContent.replace('−', '')) || 0 }));
const xp = mi('xp-games');
function updateXP(save) {
  const g = +xp.value;
  let cur = 0;
  RANKS.forEach((r, i) => { if (g >= r.min) cur = i; });
  const next = RANKS[cur + 1];
  RANKS.forEach((r, i) => { r.el.classList.toggle('got', i < cur); r.el.classList.toggle('now', i === cur); });
  mi('xp-val').textContent = g >= 60 ? '60+' : g;
  mi('xp-rank').textContent = RANKS[cur].name;
  const p = next ? (g - RANKS[cur].min) / (next.min - RANKS[cur].min) * 100 : 100;
  mi('xp-fill').style.setProperty('--p', p + '%');
  const left = next ? next.min - g : 0;
  mi('xp-next').textContent = next ? `ще ${left} ${left === 1 ? 'гра' : left < 5 ? 'гри' : 'ігор'} до «${next.name}»` : 'Максимальне звання';
  mi('xp-out').innerHTML = `Твоя знижка зараз: <b>${RANKS[cur].disc}%</b>` + (RANKS[cur].disc ? '. Вона підставиться в бронювання автоматично.' : '');
  mi('b-disc').value = String(RANKS[cur].disc);
  if (save) try { localStorage.setItem('games', g); } catch (e) {}
}
try { const g = localStorage.getItem('games'); if (g !== null) xp.value = g; } catch (e) {}
xp.addEventListener('input', () => updateXP(true));
updateXP(false);

/* ===== Перевірка українського номера: маска +380 (XX) XXX XX XX і код оператора ===== */
const OPERATORS = ['39', '50', '63', '66', '67', '68', '73', '89', '91', '92', '93', '94', '95', '96', '97', '98', '99'];
function phoneDigits(v) {
  let d = v.replace(/\D/g, '');
  while (d.startsWith('380')) d = d.slice(3);   // префікс +380 (і повторно вставлений теж)
  if (d.startsWith('80')) d = d.slice(1);        // 8067… → 067…
  if (d.startsWith('0')) d = d.slice(1);         // 067… → 67…
  return d.slice(0, 9);
}
function phoneFormat(d) {
  if (!d) return '';
  let s = '+380 (' + d.slice(0, 2);
  if (d.length >= 2) s += ')';
  if (d.length > 2) s += ' ' + d.slice(2, 5);
  if (d.length > 5) s += ' ' + d.slice(5, 7);
  if (d.length > 7) s += ' ' + d.slice(7, 9);
  return s;
}
function phoneError(d) {
  if (d.length < 9) return 'Введи номер повністю: 9 цифр після +380.';
  if (!OPERATORS.includes(d.slice(0, 2))) return `Код 0${d.slice(0, 2)} не належить жодному українському оператору.`;
  return '';
}
function showMsg(el, text) {
  const m = el.parentElement.querySelector('.ph-msg');
  if (m) m.textContent = text;
}
function bindPhone(el, allowNick) {
  let prev = '';
  el.addEventListener('input', e => {
    const raw = el.value.trim();
    if (allowNick && /^@/.test(raw)) {
      const ok = /^@[A-Za-z0-9_]{5,32}$/.test(raw);
      el.setCustomValidity(ok ? '' : 'Нік у Telegram: @ і від 5 до 32 латинських літер, цифр або _.');
      showMsg(el, ok || raw.length < 3 ? '' : el.validationMessage);
      return;
    }
    let d = phoneDigits(raw);
    // стерли пробіл чи дужку — прибираємо ще й цифру перед ними
    if (e.inputType === 'deleteContentBackward' && d === prev) d = d.slice(0, -1);
    prev = d;
    el.value = phoneFormat(d);
    const err = d.length ? phoneError(d) : 'Введи номер телефону.';
    el.setCustomValidity(err);
    showMsg(el, d.length >= 2 && !OPERATORS.includes(d.slice(0, 2)) ? err : '');
  });
  el.addEventListener('blur', () => { if (!allowNick && !phoneDigits(el.value)) { el.value = ''; showMsg(el, ''); return; } if (el.value) showMsg(el, el.validationMessage); });
  el.addEventListener('focus', () => { if (!el.value && !allowNick) { el.value = '+380 ('; } });
  el.setCustomValidity(el.required ? 'Введи номер телефону.' : '');
}
document.querySelectorAll('input.phone').forEach(el => bindPhone(el, false));
document.querySelectorAll('input.contact-in').forEach(el => bindPhone(el, true));

/* ===== Захист від спаму: один номер — одна заявка, пауза між заявками, пастка для ботів ===== */
const store = {
  get() { try { return JSON.parse(localStorage.getItem('sent') || '{}'); } catch (e) { return {}; } },
  add(key) { const s = this.get(); s[key] = Date.now(); s.last = Date.now(); try { localStorage.setItem('sent', JSON.stringify(s)); } catch (e) {} },
  touch() { const s = this.get(); s.last = Date.now(); try { localStorage.setItem('sent', JSON.stringify(s)); } catch (e) {} }
};
const COOLDOWN = 30;
function formKey(f) {
  if (f.id === 'join-form') return 'join:' + phoneDigits(mi('f-phone').value);
  if (f.id === 'book-form') return 'book:' + phoneDigits(mi('b-phone').value) + ':' + (mi('b-game').value === 'other' ? mi('b-date').value : mi('b-game').value);
  return null;
}
function formStatus(f, text) {
  const st = { 'join-form': 'form-status', 'book-form': 'b-status', 'ask-form': 'ask-status' }[f.id];
  if (st) { mi(st).textContent = text; mi(st).className = 'form-status st-err'; }
  else say(text, 'bot');
}
document.addEventListener('submit', e => {
  const f = e.target;
  if (!['join-form', 'book-form', 'ask-form', 'h-form'].includes(f.id)) return;
  const stop = msg => { e.preventDefault(); e.stopImmediatePropagation(); if (msg) formStatus(f, msg); };
  if (f.querySelector('.hp')?.value) return stop('');                      // бот заповнив приховане поле
  const s = store.get(), key = formKey(f);
  if (key && s[key]) {
    return stop(f.id === 'book-form'
      ? 'На цей номер уже є бронювання на цю гру. Щоб змінити бронь, зателефонуй: +380 63 694 36 74.'
      : 'З цього номера заявку вже надіслано. Ми зателефонуємо, а змінити її можна за номером +380 63 694 36 74.');
  }
  const wait = COOLDOWN - Math.floor((Date.now() - (s.last || 0)) / 1000);
  if (wait > 0) return stop(`Зачекай ${wait} с перед наступною заявкою.`);
}, true);
// запам'ятовуємо успішні заявки
new MutationObserver(() => {
  if (mi('form-status').classList.contains('st-ok')) store.add('join:' + (window._lastJoin || ''));
}).observe(mi('form-status'), { attributes: true, attributeFilter: ['class'] });
mi('join-form').addEventListener('submit', () => { window._lastJoin = phoneDigits(mi('f-phone').value); });

/* Запасний варіант для браузерів без animation-timeline: рахуємо прокрутку в JS */
if (!CSS.supports('animation-timeline: scroll()')) {
  const setSP = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    document.documentElement.style.setProperty('--sp', max > 0 ? (scrollY / max).toFixed(4) : 0);
  };
  addEventListener('scroll', setSP, { passive: true }); setSP();
}
