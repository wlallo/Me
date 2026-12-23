const $ = s => document.querySelector(s);
const W = 1080, TAU = Math.PI * 2;

/* ---------- date & time ---------- */
// Read "date taken" from a JPEG's EXIF data; fall back to the file's own date.
async function takenAt(file) {
  try {
    const bytes = new Uint8Array(await file.slice(0, 131072).arrayBuffer());
    const text = new TextDecoder('latin1').decode(bytes);
    const m = text.match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
    if (m) return new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6]);
  } catch {}
  return new Date(file.lastModified || Date.now());
}

/* ---------- drawing helpers ---------- */
const circle = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); };

// Draw the photo to fill the rectangle (only very extreme shapes get cropped).
function photo(c, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function box(c, x, y, w, h, color, width) { c.strokeStyle = color; c.lineWidth = width; c.strokeRect(x, y, w, h); }
function bow(c, x, y, color) {
  c.fillStyle = color;
  for (const d of [-1, 1]) {
    c.beginPath(); c.moveTo(x, y);
    c.bezierCurveTo(x + d * 90, y - 80, x + d * 150, y + 30, x, y + 10); c.fill();
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + d * 70, y + 100); c.lineTo(x + d * 25, y + 85); c.lineTo(x, y + 10); c.fill();
  }
  circle(c, x, y + 4, 22, '#e8b84b');
}
// Evenly spaced points around the edge of a rectangle.
function edge(x, y, w, h, gap) {
  const pts = [], nx = Math.round(w / gap), ny = Math.round(h / gap);
  for (let i = 0; i < nx; i++) pts.push([x + i * w / nx, y], [x + w - i * w / nx, y + h]);
  for (let i = 0; i < ny; i++) pts.push([x + w, y + i * h / ny], [x, y + h - i * h / ny]);
  return pts;
}

/* ---------- the five frames (x, y, w, h = where the photo goes) ---------- */
const frames = {
  wreath(c, x, y, w, h) {
    box(c, x - 12, y - 12, w + 24, h + 24, '#1f5133', 30);
    c.lineCap = 'round';
    edge(x - 24, y - 24, w + 48, h + 48, 12).forEach(([px, py], i) => {   // fir needles
      for (let k = 0; k < 3; k++) {
        const t = i * 2.4 + k * 2.1;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(t) * 38, py + Math.sin(t) * 38);
        c.strokeStyle = ['#1f5133', '#2e6b43', '#3f8455'][(i + k) % 3]; c.lineWidth = 6; c.stroke();
      }
    });
    for (const [px, py] of edge(x - 24, y - 24, w + 48, h + 48, 190)) {   // berries
      circle(c, px, py, 16, '#c9302c'); circle(c, px + 20, py + 8, 13, '#e0483b'); circle(c, px - 5, py - 6, 5, '#ffd9d0');
    }
    bow(c, x + w / 2, y + h + 14, '#c9302c');
  },
  ribbon(c, x, y, w, h) {
    box(c, x - 22, y - 22, w + 44, h + 44, '#b52b2b', 44);
    box(c, x - 22, y - 22, w + 44, h + 44, '#e8b84b', 8);
    box(c, x - 3, y - 3, w + 6, h + 6, '#fff8ea', 6);
    bow(c, x + w / 2, y - 30, '#2e6b43');
  },
  snow(c, x, y, w, h) {
    box(c, x - 18, y - 18, w + 36, h + 36, '#7fb2dd', 36);
    box(c, x - 4, y - 4, w + 8, h + 8, '#fff', 8);
    for (let px = x - 30, i = 0; px <= x + w + 30; px += 34, i++) {       // snow and icicles
      circle(c, px, y - 30, 24 + (i * 7 % 15), '#fff');
      circle(c, px, y + h + 34, 22 + (i * 11 % 13), '#fff');
      if (i % 3 === 1 && px < x + w) {
        c.fillStyle = '#eaf6ff'; c.beginPath();
        c.moveTo(px - 10, y - 14); c.lineTo(px + 10, y - 14); c.lineTo(px, y + 20 + i % 4 * 6); c.fill();
      }
    }
  },
  lights(c, x, y, w, h) {
    box(c, x - 26, y - 26, w + 52, h + 52, '#7a4a2b', 52);
    box(c, x - 4, y - 4, w + 8, h + 8, '#e8b84b', 8);
    edge(x - 28, y - 28, w + 56, h + 56, 82).forEach(([px, py], i) => {
      const color = ['#ffd36b', '#ff6b5e', '#7ed9a0', '#8ec9ff'][i % 4];
      circle(c, px, py, 28, color + '55'); circle(c, px, py, 13, color);
    });
  },
  gingerbread(c, x, y, w, h) {
    c.lineJoin = 'round';
    box(c, x - 26, y - 26, w + 52, h + 52, '#a8652f', 58);
    for (const [px, py] of edge(x - 28, y - 28, w + 56, h + 56, 36)) circle(c, px, py, 9, '#fff8ea');
    for (const px of [x - 24, x + w + 24]) for (const py of [y - 24, y + h + 24]) {   // candies
      circle(c, px, py, 36, '#c9302c'); circle(c, px, py, 24, '#fff8ea'); circle(c, px, py, 12, '#c9302c');
    }
  }
};

/* ---------- warm sentences: each card gets one not used before ---------- */
const SENTENCES = [
  'المحبة نورٌ إذا سكن القلب أضاء الوجوه',
  'اجتمعنا على المحبة، فطاب اللقاء',
  'القلب العامر بالمحبة لا يعرف الوحشة',
  'أرواحٌ تآلفت، فصار البعد قرباً',
  'بالمحبة تصفو القلوب وتحلو الحياة',
  'اللهم اجعل محبتنا فيك ولك',
  'من ذاق المحبة عرف، ومن عرف لزم',
  'مجلسٌ فيه الأحبة، تحفّه السكينة',
  'المحبة زادُ الطريق ورفيقُ السالكين',
  'صفاء القلب أجمل ما نهديه لمن نحب',
  'حيث تكون المحبة، يكون الأنس',
  'في وجه المحبّ يلوح نور الرضا',
  'ما اجتمعت القلوب على ذكرٍ إلا اطمأنت',
  'المحبة بحرٌ، وكل لقاءٍ منه قطرة',
  'سلامٌ على قلوبٍ لا تحمل إلا الود',
  'أحبّوا تصفوا، واصفوا تشرقوا',
  'الصحبة الطيبة طريقٌ إلى النور',
  'يا رب املأ قلوبنا بحبك وحب من يحبك',
  'المحبة لغةٌ تفهمها الأرواح قبل الكلام',
  'كل قلبٍ أحبّ بصدق، صار بيتاً للنور',
  'جمعنا الحب في الله، فلا فرّقنا الزمان',
  'الأنس بالأحبة نفحةٌ من رحمة الله',
  'إذا صفا الود، أغنى الصمت عن الكلام',
  'المحبة أن ترى الخير في كل من حولك',
  'قلبٌ ذاكر، ووجهٌ باسم، وأحبةٌ حولك',
  'من زرع المحبة حصد السكينة',
  'دامت قلوبنا عامرةً بالذكر والمحبة',
  'في حضرة المحبة، كلنا قلبٌ واحد',
  'الرفيق قبل الطريق، والمحبة قبل الرفيق',
  'اللهم أدم علينا نعمة الأحبة',
];
let used = [];
try { used = JSON.parse(localStorage.getItem('used-love')) || []; } catch {}
function nextSentence() {
  if (used.length >= SENTENCES.length) used = used.slice(-1);      // all shown: start again
  const left = SENTENCES.map((_, i) => i).filter(i => !used.includes(i));
  const pick = left[Math.floor(Math.random() * left.length)];
  used.push(pick);
  try { localStorage.setItem('used-love', JSON.stringify(used)); } catch {}
  return SENTENCES[pick];
}

// Split a long sentence over two lines.
function wrap(c, text, max) {
  const out = [''];
  for (const word of text.split(' ')) {
    const t = (out.at(-1) + ' ' + word).trim();
    if (c.measureText(t).width > max && out.at(-1)) out.push(word); else out[out.length - 1] = t;
  }
  return out;
}

/* ---------- compose the whole card ---------- */
async function makeCard(img, date, frame, wish) {
  await Promise.all([document.fonts.load('700 60px "Aref Ruqaa"', 'لمة'), document.fonts.load('700 36px Tajawal', 'لمة')]).catch(() => {});
  // The card grows or shrinks to match the photo: portrait, square or landscape.
  const x = 120, y = 150, w = 840;
  const h = Math.round(w * Math.min(1.5, Math.max(0.5, img.height / img.width)));
  const H = y + h + 410, mid = W / 2, text = y + h + 180;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  const bg = c.createRadialGradient(mid, H / 2, 100, mid, H / 2, H * .7);
  bg.addColorStop(0, '#fffaf0'); bg.addColorStop(1, '#f1d7ae');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) circle(c, i * 397 % W, i * 631 % H, 2 + i % 4, '#c9952f44');
  box(c, 22, 22, W - 44, H - 44, '#b52b2b', 14);
  box(c, 44, 44, W - 88, H - 88, '#c9952f', 4);

  photo(c, img, x, y, w, h);
  frames[frame](c, x, y, w, h);

  // New Year being celebrated: from July on, it is next year's.
  const year = date.getFullYear() + (date.getMonth() >= 6 ? 1 : 0);
  c.textAlign = 'center'; c.direction = 'rtl';
  c.fillStyle = '#9d2530'; c.font = '700 60px "Aref Ruqaa", serif';
  const parts = wrap(c, wish, 900);
  parts.forEach((line, i) => c.fillText(line, mid, text - (parts.length - 1) * 25 + i * 80, 920));
  c.fillStyle = '#2e6b43'; c.font = '700 40px Tajawal, sans-serif';
  c.fillText(`كل عام وقلوبكم عامرة بالمحبة  •  ${year.toLocaleString('ar-JO', { useGrouping: false })}`, mid, text + 115);
  c.fillStyle = '#6b3a22'; c.font = '700 32px Tajawal, sans-serif';
  const day = date.toLocaleDateString('ar-JO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = date.toLocaleTimeString('ar-JO', { hour: 'numeric', minute: '2-digit' });
  c.fillText(`${day}  •  ${time}`, mid, text + 185, 940);
  return canvas;
}

/* ---------- page behaviour ---------- */
function button(text, onClick) {
  const b = Object.assign(document.createElement('button'), { className: 'btn', textContent: text, type: 'button' });
  b.onclick = onClick;
  return b;
}

function addToAlbum(blob) {
  const url = URL.createObjectURL(blob);
  const file = new File([blob], `holiday-memory-${Date.now()}.jpg`, { type: 'image/jpeg' });
  const figure = document.createElement('figure');
  const img = Object.assign(new Image(), { src: url, alt: 'صورتكم في إطار دافئ مع التاريخ والوقت' });
  const bar = document.createElement('figcaption');
  bar.append(button('⬇️ حفظ', () => Object.assign(document.createElement('a'), { href: url, download: file.name }).click()));
  if (navigator.canShare?.({ files: [file] }))
    bar.append(button('💌 مشاركة', () => navigator.share({ files: [file] }).catch(() => {})));
  bar.append(button('🗑️ حذف', () => { figure.remove(); URL.revokeObjectURL(url); }));
  figure.append(img, bar);
  $('#album').prepend(figure);
  figure.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function handle(event) {
  const input = event.target;
  for (const file of [...input.files]) {
    $('#status').textContent = 'عم نغلّف ذكراكم… 🎁';
    try {
      const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const frame = $('input[name=frame]:checked').value;
      const canvas = await makeCard(img, await takenAt(file), frame, $('#wish').value.trim() || nextSentence());
      img.close();
      addToAlbum(await new Promise(done => canvas.toBlob(done, 'image/jpeg', .92)));
      $('#status').textContent = '';
    } catch {
      $('#status').textContent = 'ما قدرنا نفتح الصورة. جرّبوا صورة JPG أو PNG.';
    }
  }
  input.value = '';
}
$('#camera').onchange = handle;
$('#gallery').onchange = handle;

/* ---------- falling snow ---------- */
const snow = $('#snow'), sc = snow.getContext('2d');
const flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 3 }));
function resize() { snow.width = innerWidth; snow.height = innerHeight; }
addEventListener('resize', resize); resize();
(function fall(t) {
  sc.clearRect(0, 0, snow.width, snow.height);
  for (const f of flakes) {
    f.y = (f.y + f.r * .0003) % 1;
    circle(sc, f.x * snow.width + Math.sin(t / 1500 + f.r * 9) * 15, f.y * snow.height, f.r, '#ffffffaa');
  }
  requestAnimationFrame(fall);
})(0);

/* ---------- sections appear while scrolling ---------- */
const watcher = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.remove('hidden'); watcher.unobserve(e.target); }
}), { threshold: .15 });
document.querySelectorAll('.reveal').forEach(el => { el.classList.add('hidden'); watcher.observe(el); });

/* ---------- countdown to the new year ---------- */
const newYear = new Date(2027, 0, 1);
const ar = n => n.toLocaleString('ar-JO');
function tick() {
  let s = Math.floor((newYear - Date.now()) / 1000);
  if (s <= 0) { $('#countdown').textContent = 'كل عام وأنتم بمحبة ✨'; return; }
  const parts = [['يوم', Math.floor(s / 86400)], ['ساعة', Math.floor(s / 3600) % 24], ['دقيقة', Math.floor(s / 60) % 60], ['ثانية', s % 60]];
  $('#countdown').innerHTML = parts.map(([name, n]) => `<div><b>${ar(n)}</b>${name}</div>`).join('');
}
tick(); setInterval(tick, 1000);
