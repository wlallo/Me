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
  const s = Math.max(w / img.width, h / img.height);
  // Never ask for more than the picture has: rounding can give 900.0000000000001 of 900,
  // and Safari then draws nothing at all.
  const sw = Math.min(img.width, w / s), sh = Math.min(img.height, h / s);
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
  'المحبة إذا صدقت لم تطلب ثمناً',
  'قلبٌ يحبّ، دارٌ لا تُغلق أبوابها',
  'من أحبّ صفا، ومن صفا رأى',
  'نورُ الوجوه من صفاء السرائر',
  'الأحبة مرايا، فيهم نرى أجمل ما فينا',
  'في كل لقاءٍ صادق ولادةٌ جديدة',
  'المحبة سرٌّ يفضحه بريق العيون',
  'طهّر قلبك تسكنه الأنوار',
  'ما أضيق الدنيا لولا سعة المحبة',
  'الودّ القديم كالعطر، لا يزيده الزمن إلا طيباً',
  'إذا أحببتَ فكن ماءً يروي ولا يُغرق',
  'الأرواح تعرف أهلها قبل الأسماء',
  'جلسةُ صفاء تغسل تعب الأيام',
  'المحبّ يرى البعيد قريباً',
  'بين ذكرٍ وابتسامة تزهر الأرواح',
  'اللهم اجعل قلوبنا أوطاناً للرحمة',
  'من سقى قلبه بالمحبة أثمر نوراً',
  'لقاء الأحبة ربيعٌ في غير أوانه',
  'الصمت مع المحبّ حديثٌ طويل',
  'يا ربّ زدنا حبّاً يقرّبنا إليك',
  'خيرُ الزاد قلبٌ سليم ورفيقٌ أمين',
  'المحبة تجبر ما تكسره الأيام',
  'أنر قلبك، ينر دربُ من معك',
  'الوفاء زينة المحبين',
  'ما خاب قلبٌ علّق رجاءه بالله',
  'الأحبة نعمةٌ تُشكر ولا تُعدّ',
  'رقّة القلب من علامات الوصل',
  'من لزم الباب بأدبٍ نال القرب',
  'الأدب أول الطريق وآخره',
  'في التواضع رفعةٌ لا يعرفها المتكبرون',
  'كلما صغرت نفسك في عينك اتّسع قلبك',
  'سامِح، فالقلب الخفيف أسرع وصولاً',
  'لا يجتمع في القلب نورٌ وضغينة',
  'المحبة أن تدعو لأخيك وهو لا يسمع',
  'دعاءُ المحبّ هديةٌ لا تراها العين',
  'الذكر حياة القلوب وأنس الأرواح',
  'قلبٌ مع الله لا يضيع',
  'إذا ضاقت بك الدنيا فوسّعها بالذكر',
  'السكينة بيتٌ مفتاحه الرضا',
  'من رضي استراح وأراح',
  'الشكر يزيد القليل بركة',
  'توكّل بقلبك، واسعَ بيديك',
  'الصبر جسرٌ يعبره المحبّون',
  'بعد كل ليلٍ فجرٌ يعرف طريقه إليك',
  'لطف الله يسبق خوفك',
  'ما كان لله دام واتصل',
  'أجمل الوصل ما كان لوجه الله',
  'الطريق أحلى إذا مشيناه معاً',
  'يدٌ في يدٍ، وقلبٌ على قلب',
  'أخوّةٌ صادقة كنزٌ لا يصدأ',
  'رفيقك الصالح يذكّرك إن نسيت',
  'من جالس أهل الصفا أصابه من نورهم',
  'مجالس الذكر رياضٌ للقلوب',
  'حلقةٌ من الأحبة تسع الكون كله',
  'هنا تلتقي القلوب على نيّةٍ طيبة',
  'النيّة الصافية تسبق العمل',
  'ازرع جميلاً ولو لم ترَ حصاده',
  'الكلمة الطيبة بابٌ لا يُردّ طارقه',
  'ابتسامتك صدقةٌ وأثرها باقٍ',
  'جبر الخواطر من أرقّ العبادات',
  'كن للناس ظلاً في حرّ الأيام',
  'خدمة الأحباب شرفٌ لا تعب',
  'من خدم بمحبة لم يشعر بالمشقة',
  'العطاء لغة القلوب الغنية',
  'أكرم الناس قلباً أكثرهم عذراً لغيره',
  'الرحمة تفتح ما أغلقته القسوة',
  'عامل الناس بقلبك يحبّوك بقلوبهم',
  'الجمال أن يبقى قلبك طفلاً في صفائه',
  'إشراقةُ وجهك من سلام داخلك',
  'قليلٌ من الصفاء يكفي ليضيء ليلاً كاملاً',
  'كن قنديلاً ولو في زاوية',
  'الشمعة لا تخسر حين تشعل أختها',
  'النور يُقتبس من قلبٍ إلى قلب',
  'وردةُ المحبة لا يذبلها شتاء',
  'الشتاء بارد، وقلوب الأحبة مواقد',
  'تحت المطر دعوة، وفي الدار لمّة',
  'ليالي الشتاء تطول لتتّسع للحكايات',
  'دفء المجلس من دفء أهله',
  'عامٌ يمضي ومحبةٌ تبقى',
  'مع كل عامٍ جديد قلبٌ أنقى',
  'نستقبل العام بالشكر ونودّعه بالرضا',
  'اللهم اجعل القادم أجمل مما مضى',
  'في مطلع العام نجدّد العهد بالمحبة',
  'سنةٌ جديدة، والقلب على حبّه القديم',
  'ما أجمل أن نكبر معاً',
  'الذكرى الطيبة عمرٌ ثانٍ',
  'نحفظ الصورة، والقلب يحفظ الشعور',
  'لحظةُ صدقٍ تساوي أعواماً',
  'الأيام الحلوة تصنعها القلوب الحلوة',
  'من وجد الأحبة وجد وطنه',
  'حيثما اجتمعنا فذاك البيت',
  'الغائب عن العين حاضرٌ في الدعاء',
  'سلامٌ على من مرّوا وتركوا فينا نوراً',
  'المسافة لا تقدر على قلبين متحابّين',
  'أحبابنا في القلب ولو طال السفر',
  'الشوق دليلٌ أن المحبة حيّة',
  'ما أعذب اللقاء بعد طول انتظار',
  'وصلُ الأحبة دواءٌ للأرواح',
  'قربك من الناس بقلبك لا بخطاك',
  'المحبة طريقٌ كلما مشيته اتّسع',
  'لا تسأل عن الدليل، اسأل قلبك الصافي',
  'من فرّغ قلبه من الأنا امتلأ نوراً',
  'دع ما يثقلك، وخذ ما يرفعك',
  'القلب إناء، فاملأه بما يطيب',
  'اغسل قلبك كل مساء كما تغسل وجهك',
  'من عرف قدر اللحظة عاشها بامتنان',
  'أنت غنيٌّ ما دام لك من يدعو لك',
  'البركة في القليل إذا اجتمعنا عليه',
  'رغيفٌ مع الأحبة وليمة',
  'فنجان قهوة وقلوبٌ صافية، يا لها من نعمة',
  'الضحكة من القلب تسبيحةُ فرح',
  'الفرح يكبر حين نقتسمه',
  'الحزن يصغر في حضن الأحبة',
  'كتفٌ قريب خيرٌ من ألف وعد',
  'الصادق في وُدّه لا يتبدّل مع الفصول',
  'محبتكم في القلب غرسٌ لا يذبل',
  'أنتم دعوةٌ قديمة استُجيبت',
  'وجودكم لطفٌ من ألطاف الله',
  'سبحان من ألّف بين قلوبنا',
  'الحمد لله على قلوبٍ تشبهنا',
  'يا رب لا تنزع من بيننا الألفة',
  'بارك اللهم جمعنا واحفظ غائبنا',
  'اللهم قلوباً مطمئنة وأرواحاً راضية',
  'ربّنا اجمعنا دائماً على خير',
  'اجعل يا رب محبتنا سُلّماً إلى رضاك',
  'ارزقنا يا رب صفاءً لا يعكّره شيء',
  'اللهم أنساً بك وألفةً بأحبابك',
  'نسألك يا رب قلباً يحبّ الخير للجميع',
  'ألبِسنا يا رب ثوب الرضا',
  'افتح اللهم لقلوبنا أبواب النور',
  'اللهم اجعلنا ممن إذا رُئي ذُكرت الرحمة',
  'هبنا يا رب لساناً ذاكراً وقلباً شاكراً',
  'ثبّت يا رب أقدامنا على طريق المحبة',
  'املأ يا رب بيوتنا سكينةً وضياءً',
  'يا لطيف، الطف بمن نحبّ',
  'يا ودود، أدم الودّ بيننا',
  'يا نور، أنر بصائرنا',
  'يا سلام، أنزل على قلوبنا السلام',
  'يا جامع، لا تفرّق جمعنا',
];
let used = [];
try { used = JSON.parse(localStorage.getItem('used-love')) || []; } catch {}
function nextSentence(taken = new Set()) {
  if (used.length >= SENTENCES.length) used = used.slice(-1);      // all shown: start again
  let left = SENTENCES.map((_, i) => i).filter(i => !used.includes(i) && !taken.has(SENTENCES[i]));
  if (!left.length) left = SENTENCES.map((_, i) => i);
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
async function makeCard(img, date, frame, wish, challenge) {
  await Promise.all([document.fonts.load('700 60px "Aref Ruqaa"', 'لمة'), document.fonts.load('700 36px Tajawal', 'لمة')]).catch(() => {});
  // The card grows or shrinks to match the photo: portrait, square or landscape.
  const x = 120, y = 150, w = 840;
  const h = Math.round(w * Math.min(1.5, Math.max(0.5, img.height / img.width)));
  const H = y + h + 460, mid = W / 2, text = y + h + 230;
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
  if (challenge) {
    c.fillStyle = '#2e6b43'; c.font = '700 34px Tajawal, sans-serif';
    c.fillText('التحدي', mid, text - 85);
    c.fillStyle = '#9d2530'; c.font = '700 60px "Aref Ruqaa", serif';
  }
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

/* ---------- shared wall (Supabase), set up in config.js ---------- */
const online = Boolean(window.supabase && CONFIG.url && CONFIG.key);
const sb = online ? supabase.createClient(CONFIG.url, CONFIG.key) : null;
const PAGE = 12;
let limit = PAGE, isAdmin = false, kind = 'memory', filter = 'all', local = [];
const settings = { show_photos: true, allow_download: false, open_access: false, view_only: false };   // changed from Dev mode
const shown = new Map();                                   // id -> { sig, figure }
const check = ({ data, error }) => { if (error) throw error; return data; };
const toJpeg = (canvas, q) => new Promise(done => canvas.toBlob(done, 'image/jpeg', q));

// Open a picture with a normal <img>. Safari can silently draw nothing from createImageBitmap.
// It also turns the picture the right way up by itself.
function load(blob) {
  return new Promise((done, fail) => {
    const img = new Image(), url = URL.createObjectURL(blob);
    img.onload = () => { img.close = () => URL.revokeObjectURL(url); done(img); };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('bad picture')); };
    img.src = url;
  });
}

async function shrink(file) {
  const img = await load(file);
  const s = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: img.width * s, height: img.height * s });
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const blob = await toJpeg(canvas, .78);
  canvas.width = canvas.height = 0;                      // free memory (matters on iPhone)
  return blob;
}

// Sentences already on the wall (empty if the wall is hidden from this visitor).
async function onWall() {
  if (!online) return new Set(local.map(c => c.text));
  const { data } = await sb.from('cards').select('text').limit(1000);
  return new Set((data || []).map(c => c.text));
}

async function upload(blob) {
  const path = `${crypto.randomUUID()}.jpg`;
  check(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
  return path;
}

async function photoOf(card) {
  if (card.blob) return card.blob;
  return check(await sb.storage.from('photos').download(card.path));
}

async function loadSettings() {
  if (!online) return;
  const { data } = await sb.from('settings').select('*').maybeSingle();
  if (data) Object.assign(settings, data);
}

// Pictures taken on this phone since the page was opened. Without sign-in the database
// cannot tell who is who, so this is how a visitor still sees their own while hidden.
const taken = [];

async function list() {
  const hidden = !settings.show_photos && !isAdmin;
  $('#empty').textContent = hidden ? 'صوركم بتظهر هون، وصور الباقين مخفية حالياً 🤍' : 'أول صورة بتظهر هون ✨';
  $('#controls').hidden = !isAdmin;
  $('#showPhotos').checked = settings.show_photos;
  $('#allowDownload').checked = settings.allow_download;
  $('#openAccess').checked = settings.open_access;
  $('#viewOnly').checked = settings.view_only;
  $('#upload').hidden = settings.view_only;              // the database refuses new pictures too
  $('#viewNote').hidden = !settings.view_only;
  if (!online) {
    const mine = local.filter(c => filter === 'all' || c.kind === filter);
    showCount(mine.length);
    return mine;
  }
  let query = sb.from('cards').select('*', { count: 'exact' });   // count = all pictures, not just this page
  if (filter !== 'all') query = query.eq('kind', filter);
  const result = await query.order('created_at', { ascending: false }).limit(limit);
  const cards = check(result);
  const own = hidden ? taken.filter(c => (filter === 'all' || c.kind === filter) && !cards.some(d => d.path === c.path)) : [];
  showCount((result.count ?? cards.length) + own.length);
  return [...own, ...cards];
}

function showCount(n) {
  $('#count').hidden = false;
  $('#count').textContent = `📸 ${!settings.show_photos && !isAdmin ? 'عدد صوركم' : 'عدد الصور'}: ${n}`;
}

function button(text, onClick) {
  const b = Object.assign(document.createElement('button'), { className: 'btn', textContent: text, type: 'button' });
  b.onclick = onClick;
  return b;
}

async function draw(card) {
  const img = await load(await photoOf(card));
  const canvas = await makeCard(img, new Date(card.taken_at), card.frame, card.text, card.kind === 'challenge');
  img.close();
  const blob = await toJpeg(canvas, .9);
  canvas.width = canvas.height = 0;                      // free memory (matters on iPhone)
  const url = URL.createObjectURL(blob);
  const file = new File([blob], `lammatna-${card.id}.jpg`, { type: 'image/jpeg' });
  const figure = document.createElement('figure');
  const picture = Object.assign(new Image(), { src: url, alt: card.text });
  const bar = document.createElement('figcaption');
  const canSave = settings.allow_download || isAdmin;
  figure.classList.toggle('locked', !canSave);
  picture.draggable = canSave;
  if (canSave) {
    bar.append(button('⬇️ حفظ', () => Object.assign(document.createElement('a'), { href: url, download: file.name }).click()));
    if (navigator.canShare?.({ files: [file] }))
      bar.append(button('💌 مشاركة', () => navigator.share({ files: [file] }).catch(() => {})));
  }
  if (isAdmin) bar.append(button('✏️ تعديل', () => edit(card)), button('🗑️ حذف', () => remove(card)));
  figure.append(picture, bar);
  return figure;
}

// Make the page match the wall: add new cards, redraw edited ones, drop deleted ones.
let queue = Promise.resolve();
function refresh() {
  return queue = queue.then(async () => {
    if (!await gate()) return;
    const cards = await list();
    const ids = new Set(cards.map(c => c.id));
    for (const [id, item] of shown) if (!ids.has(id)) item.figure.remove();   // stays cached for the other filter
    let previous = null;
    for (const card of cards) {
      const sig = [card.text, card.path, isAdmin, settings.allow_download].join('|');
      let item = shown.get(card.id);
      if (!item || item.sig !== sig) {
        try {
          const figure = await draw(card);
          item?.figure.remove();
          item = { sig, figure };
          shown.set(card.id, item);
        } catch {
          $('#status').textContent = 'في صورة ما قدرنا نعرضها، رح نحاول مرة ثانية.';
          if (!item) continue;
        }
      }
      const spot = previous ? previous.nextSibling : $('#album').firstChild;
      if (item.figure !== spot) $('#album').insertBefore(item.figure, spot);
      previous = item.figure;
    }
    $('#more').hidden = cards.length < limit || !online;
  }).catch(() => { $('#status').textContent = 'تعذّر تحديث الصور، تأكدوا من الإنترنت.'; });
}
$('#more').onclick = () => { limit += PAGE; refresh(); };
if (online) setInterval(() => { if (!document.hidden) refresh(); }, 15000);

/* ---------- one box, two modes ---------- */
const MODES = {
  memory: ['اكتبوا جملة للذكرى', 'اتركوها فارغة ونختار لكم'],
  challenge: ['ما كان التحدي؟', 'اكتبوا التحدي اللي عملتوه']
};
function setMode(next) {
  kind = next;
  [$('#label').textContent, $('#wish').placeholder] = MODES[kind];
  $('#status').textContent = '';
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
}
function setFilter(next) {
  filter = next; limit = PAGE;
  document.querySelectorAll('.filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === filter));
  refresh();
}
document.querySelectorAll('.filter button').forEach(b => b.onclick = () => setFilter(b.dataset.show));
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { setMode(b.dataset.kind); setFilter(kind); });
setMode(location.hash === '#challenge' ? 'challenge' : 'memory');

// Ask for the challenge before the camera opens.
for (const input of [$('#camera'), $('#gallery')]) {
  input.onclick = e => {
    if (kind === 'challenge' && !$('#wish').value.trim()) {
      e.preventDefault();
      $('#status').textContent = 'اكتبوا التحدي أولاً ✍️';
      $('#wish').focus();
    }
  };
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    $('#status').textContent = 'عم نغلّف صورتكم… 🎁';
    try {
      const row = {
        kind, text: $('#wish').value.trim() || nextSentence(await onWall()), frame: $('input[name=frame]:checked').value,
        taken_at: (await takenAt(file)).toISOString()
      };
      const blob = await shrink(file);
      if (online) {
        const path = await upload(blob);
        check(await sb.from('cards').insert({ ...row, path }));
        taken.unshift({ ...row, path, id: `mine-${path}`, blob });
      }
      else local.unshift({ ...row, id: String(Date.now()), blob });
      $('#wish').value = '';
      if (filter !== 'all' && filter !== row.kind) setFilter(row.kind);
      await refresh();
      $('#status').textContent = online ? (settings.show_photos || isAdmin ? 'وصلت صورتكم ✨' : 'وصلت صورتكم ✨ صور الباقين بتظهر لما نفتح المعرض.') : 'الحائط المشترك غير موصول بعد، الصورة على جهازكم فقط.';
      $('#album').firstElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch {
      $('#status').textContent = 'ما قدرنا نرفع الصورة، جرّبوا مرة ثانية.';
    }
    input.value = '';
  };
}

/* ---------- who may come in ---------- */
function wipe() {                                          // remove every photo from the page
  $('#album').replaceChildren();
  shown.clear();
}
// Returns true only for the admin and approved people. The database enforces the same rule.
async function gate() {
  if (!online) return true;
  await loadSettings();
  const user = (await sb.auth.getSession()).data.session?.user;
  isAdmin = Boolean(user) && check(await sb.rpc('is_admin'));
  let approved = isAdmin || settings.open_access;     // open: no sign-in needed
  if (user && !approved) approved = check(await sb.rpc('request_access'));
  $('#app').hidden = !approved;
  $('#audience').textContent = settings.open_access
    ? 'الصفحة مفتوحة حالياً، وصورتكم يراها كل من معه الرابط.'
    : 'صورتكم تظهر فقط لمن تمت الموافقة عليهم.';
  $('#gate').hidden = approved;
  $('#admin').textContent = isAdmin ? 'خروج Dev' : 'Dev';
  $('#controls').hidden = $('#people').hidden = !isAdmin;
  if (!approved) {
    wipe();
    $('#google').hidden = Boolean(user);
    $('#signout').hidden = !user;
    $('#gateText').textContent = user
      ? `وصل طلبكم (${user.email}). انتظروا الموافقة، وبتفتح الصفحة لحالها.`
      : 'سجّلوا الدخول ليوصلنا طلبكم.';
  }
  if (isAdmin) await showMembers();
  return approved;
}
$('#google').onclick = () => sb.auth.signInWithOAuth({
  provider: 'google',
  options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } }
});
$('#signout').onclick = async () => { await sb.auth.signOut(); wipe(); refresh(); };

async function showMembers() {
  const people = check(await sb.from('members').select('*').order('approved').order('created_at', { ascending: false }));
  $('#members').replaceChildren(...people.map(p => {
    const row = document.createElement('li'), who = document.createElement('div');
    who.append(Object.assign(document.createElement('strong'), { textContent: p.name || '—' }),
      Object.assign(document.createElement('span'), { textContent: p.email, dir: 'ltr' }));
    const change = async (query) => {
      try { if (!check(await query.select()).length) throw new Error(); } catch { alert('ما قدرنا نحفظ'); }
      refresh();
    };
    const table = () => sb.from('members');
    if (p.approved) who.append(button('✉️ أرسل إيميل', () => { location.href = welcomeMail(p); }));
    row.append(who, p.approved
      ? button('إلغاء الموافقة', () => confirm(`منع ${p.email} من الدخول؟`) && change(table().update({ approved: false }).eq('user_id', p.user_id)))
      : button('✅ موافقة', () => confirm(`السماح لـ ${p.email} برؤية كل الصور؟`) && change(table().update({ approved: true }).eq('user_id', p.user_id))));
    return row;
  }));
  if (!people.length) $('#members').textContent = 'لا يوجد طلبات بعد.';
}

// Opens a ready-written email in the admin's own mail app; the admin presses send.
function welcomeMail(p) {
  const body = [
    `أهلاً ${p.name || 'فيكم'} 🤍`,
    '',
    'تمت الموافقة على دخولكم إلى صفحة لمّتنا، صفحة نجمع فيها ذكرياتنا وتحدياتنا.',
    'شاركونا صورة من ذكرى حلوة أو من تحدي البطاقة.',
    '',
    `رابط الصفحة: ${location.origin + location.pathname}`,
    'ادخلوا بنفس حساب Google هذا.',
    '',
    'الصور خاصة بأهل اللمّة، فرجاءً لا تنشروها خارجها.',
    '',
    'بمحبة،',
    'لجنة شباب عمّان'
  ].join('\r\n');
  return `mailto:${encodeURIComponent(p.email).replace('%40', '@')}?subject=${encodeURIComponent('أهلاً فيكم في لمّتنا 🤍')}&body=${encodeURIComponent(body)}`;
}

/* ---------- admin ---------- */
for (const [id, column] of [['#showPhotos', 'show_photos'], ['#allowDownload', 'allow_download'], ['#openAccess', 'open_access'], ['#viewOnly', 'view_only']]) {
  $(id).onchange = async e => {
    if (column === 'open_access' && e.target.checked &&
        !confirm('فتح الصفحة للجميع؟ أي شخص معه الرابط بيقدر يشوف كل الصور (إذا كانت ظاهرة) ويرفع صور.')) {
      e.target.checked = false;
      return;
    }
    try {
      const rows = check(await sb.from('settings').update({ [column]: e.target.checked }).eq('id', 1).select());
      if (!rows.length) throw new Error('not admin');
    } catch { alert('ما قدرنا نحفظ الإعداد'); }
    await refresh();
  };
}
document.addEventListener('contextmenu', e => { if (e.target.closest('.locked')) e.preventDefault(); });
function ask(dialog) {
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(done => dialog.addEventListener('close', () => done(dialog.returnValue === 'ok'), { once: true }));
}
$('#admin').onclick = async () => {
  if (!online) return alert('Dev يعمل بعد ربط الحائط المشترك');
  if (isAdmin) { await sb.auth.signOut(); wipe(); return refresh(); }
  $('#pass').value = '';
  if (!await ask($('#login'))) return;
  const { error } = await sb.auth.signInWithPassword({ email: CONFIG.adminEmail, password: $('#pass').value });
  $('#pass').value = '';
  if (error) return alert('كلمة السر غير صحيحة');
  refresh();
};
async function edit(card) {
  $('#editText').value = card.text; $('#editPhoto').value = '';
  if (!await ask($('#editor'))) return;
  try {
    const changes = { text: $('#editText').value.trim() };
    const file = $('#editPhoto').files[0];
    if (file) Object.assign(changes, { path: await upload(await shrink(file)), taken_at: (await takenAt(file)).toISOString() });
    const rows = check(await sb.from('cards').update(changes).eq('id', card.id).select());
    if (!rows.length) throw new Error('not admin');
    if (file) await sb.storage.from('photos').remove([card.path]);
    await refresh();
  } catch { alert('ما قدرنا نحفظ التعديل'); }
}
async function remove(card) {
  if (!confirm('حذف هذه الصورة نهائياً؟')) return;
  try {
    const rows = check(await sb.from('cards').delete().eq('id', card.id).select());
    if (!rows.length) throw new Error('not admin');
    check(await sb.storage.from('photos').remove([card.path]));
    await refresh();
  } catch { alert('ما قدرنا نحذف الصورة'); }
}

refresh();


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

