/* ===== НАЛАШТУВАННЯ TELEGRAM-БОТА =====.
   Увага: токен видно в коді сторінки, тому для реального бізнесу
   його ховають на сервері. Для навчального проєкту так можна. */
const TG_TOKEN = '9265527467:AAFuyFTuLefBR2NqYDNkzVzamJYgXt3kQcQ';
const TG_CHAT_ID = '1294759944';

const $ = id => document.getElementById(id);

/* ===== Бургер-меню на телефоні ===== */
$('burger').addEventListener('click', () => {
  document.querySelector('.menu').classList.toggle('open');
});

/* ===== Калькулятор енергії: E = m·v² / 2 ===== */
function calc() {
  const v = $('fps').value * 0.3048;   // fps → м/с
  const m = $('mass').value / 1000;    // г → кг
  const e = m * v * v / 2;
  const ok = e <= +$('cls').value;
  $('fpsv').textContent = $('fps').value;
  $('joule').textContent = e.toFixed(2).replace('.', ',');
  $('mps').textContent = Math.round(v) + ' м/с';
  $('verdict').textContent = ok ? 'Допущено до гри' : 'Перевищення ліміту';
  $('verdict').className = 'verdict ' + (ok ? 'ok' : 'bad');
}
['fps', 'mass', 'cls'].forEach(id => $(id).addEventListener('input', calc));
calc();

/* ===== Таймер до найближчої гри ===== */
const start = new Date('2026-12-19T10:00:00');
function tick() {
  const s = Math.max(0, (start - new Date()) / 1000 | 0);
  $('cd').textContent = `${s / 86400 | 0} д ${s % 86400 / 3600 | 0} год ${s % 3600 / 60 | 0} хв`;
}
tick();
setInterval(tick, 30000);

/* ===== Форма запису → повідомлення в Telegram ===== */
$('join-form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button');
  const status = $('form-status');

  const text = [
    '🎯 Новий рапорт із сайту',
    '',
    'Ім’я: ' + $('f-name').value.trim(),
    'Позивний: ' + ($('f-call').value.trim() || '—'),
    'Телефон: ' + $('f-phone').value.trim(),
    'Локація: ' + $('f-loc').value,
    'Гравців: ' + $('f-count').value
  ].join('\n');

  btn.disabled = true;
  btn.textContent = 'Надсилаю…';
  try {
    // URLSearchParams — «простий» запит, браузер не робить зайвої перевірки CORS
    const res = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: 'POST',
      body: new URLSearchParams({ chat_id: TG_CHAT_ID, text })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description);
    status.textContent = 'Рапорт прийнято. Ми передзвонимо найближчим часом.';
    status.className = 'form-status st-ok';
    form.reset();
  } catch (err) {
    console.error(err);
    status.textContent = 'Помилка: ' + err.message;
    status.className = 'form-status st-err';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Відправити рапорт';
  }
});
