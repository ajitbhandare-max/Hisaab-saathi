import {
  runExtract, runDraft, computeDues, normalizeFacts, missingFacts, fmtINR,
  buildIcs, DISCLAIMERS, LIMITS, DEFAULT_MODEL, HisaabError,
} from './lib/core.mjs';

const $ = (id) => document.getElementById(id);

// ---------- UI text (en / hi / mr) ----------
const I = {
  en: {
    tagline: 'Say what happened. Show your diary page. Get a checked wage total, a polite message and a complaint letter.',
    exampleNote: 'Example: 17 days at ₹700, ₹3,000 already received.',
    demoNote: 'Demo: use made-up names and numbers only. Your text and photos are sent to Google Gemini to be read. This site does not store them.',
    st1: 'Tell', st2: 'Check', st3: 'Papers',
    storyLabel: 'What happened? Speak or type, in any language.',
    storyPh: 'Who you worked for, where, which dates, daily wage, what you were paid, what they said.',
    micBtn: 'Speak', micStop: 'Stop',
    micHint: 'Voice typing works best in Chrome.',
    micNone: 'Voice typing is not available in this browser. Use the microphone on your keyboard.',
    photoLabel: 'Photo of your diary, ledger or slip (optional)',
    photoBtn: 'Add photo', photoHint: 'Up to 3 photos',
    readBtn: 'Read my hisaab', sampleBtn: 'Try with sample data',
    busyRead: 'Reading your hisaab…',
    keyText: 'This site has no AI key yet. Paste a free Gemini key to try it. It stays in this browser tab only.',
    keyLabel: 'Gemini API key (from aistudio.google.com/apikey)', keySave: 'Save key', keyChange: 'Change API key',
    reviewLede: 'Check what the AI found. Fix anything wrong. These facts are yours, and so is the decision.',
    confHigh: 'AI confidence: high', confMedium: 'AI confidence: medium', confLow: 'AI confidence: low. Check every number.',
    f_worker: 'Your name', f_employer: 'Contractor or company (who owes you)', f_place: 'Work place (area, city)',
    f_work: 'Kind of work', f_from: 'From (date)', f_to: 'To (date)', f_days: 'Days you worked',
    f_rate: 'Daily wage agreed (₹)', f_paid: 'Total already received, advances included (₹). Write 0 if nothing.',
    notesTitle: 'How the AI read it',
    calcWords: 'days × daily wage − received = still unpaid',
    calcNeed: 'Fill days, daily wage and amount received to see the total.',
    calcNothing: 'By these numbers nothing is unpaid. Check the days and the amount received.',
    draftBtn: 'Prepare my papers', backBtn: 'Back', busyDraft: 'Writing your papers…',
    verdict: 'Still unpaid: ',
    h_msg: 'Message to the contractor', h_letter: 'Complaint letter to the Labour Officer',
    h_check: 'Proof to carry', h_steps: 'What to do next',
    copy: 'Copy', copied: 'Copied', wa: 'Send on WhatsApp', print: 'Print or save as PDF',
    ics: 'Add reminders to my calendar', restart: 'Start a new claim',
    timer: 'AI time: {s} seconds in total (reading + drafting).',
    foot: 'Hisaab Saathi drafts and suggests. It never decides. Built for the Be10X Build for Good hackathon.',
    tabLocal: 'English',
    notWage: 'This does not look like an unpaid-wages problem. Tell us about work you did and money you did not receive.',
    unreadable: 'The AI could not read this. Try a clearer, closer photo or type the details.',
    e_EMPTY: 'Write or speak what happened, or add a photo of your diary.',
    e_QUOTA: 'The free AI limit for today is used up. Try again later.',
    e_NETWORK: 'No connection to the AI service. Check the internet and try again.',
    e_generic: 'Something went wrong. Please try again.',
    sampleLoadFail: 'Could not load the sample photo. The sample text was added.',
    photoFail: 'This photo could not be opened. Try a JPG or PNG.',
  },
  hi: {
    tagline: 'बताइए क्या हुआ। डायरी का पन्ना दिखाइए। जाँचा हुआ हिसाब, ठेकेदार को संदेश और शिकायत का पत्र तैयार मिलेगा।',
    exampleNote: 'उदाहरण: 17 दिन, रोज़ ₹700, ₹3,000 पहले मिले।',
    demoNote: 'डेमो: सिर्फ़ नकली नाम और नंबर डालें। आपका लिखा और फ़ोटो पढ़ने के लिए Google Gemini को भेजे जाते हैं। यह साइट उन्हें सेव नहीं करती।',
    st1: 'बताइए', st2: 'जाँचिए', st3: 'कागज़',
    storyLabel: 'क्या हुआ? बोलिए या लिखिए, किसी भी भाषा में।',
    storyPh: 'किसके लिए काम किया, कहाँ, कौन सी तारीख़ें, रोज़ की मज़दूरी, कितना मिला, उन्होंने क्या कहा।',
    micBtn: 'बोलकर लिखें', micStop: 'रोकें',
    micHint: 'बोलकर लिखना Chrome में सबसे अच्छा चलता है।',
    micNone: 'इस ब्राउज़र में बोलकर लिखना उपलब्ध नहीं है। कीबोर्ड का माइक इस्तेमाल करें।',
    photoLabel: 'डायरी, खाते या पर्ची की फ़ोटो (ज़रूरी नहीं)',
    photoBtn: 'फ़ोटो जोड़ें', photoHint: 'ज़्यादा से ज़्यादा 3 फ़ोटो',
    readBtn: 'मेरा हिसाब पढ़ें', sampleBtn: 'नमूना डेटा से देखें',
    busyRead: 'आपका हिसाब पढ़ रहे हैं…',
    keyText: 'इस साइट पर अभी AI की key नहीं है। आज़माने के लिए मुफ़्त Gemini key डालें। यह सिर्फ़ इसी टैब में रहती है।',
    keyLabel: 'Gemini API key (aistudio.google.com/apikey से)', keySave: 'key सेव करें', keyChange: 'API key बदलें',
    reviewLede: 'AI ने जो पढ़ा उसे जाँचिए। कुछ गलत हो तो सुधारिए। ये जानकारी आपकी है, फ़ैसला भी आपका।',
    confHigh: 'AI का भरोसा: ज़्यादा', confMedium: 'AI का भरोसा: मध्यम', confLow: 'AI का भरोसा: कम। हर संख्या जाँचिए।',
    f_worker: 'आपका नाम', f_employer: 'ठेकेदार या कंपनी (जिसे पैसे देने हैं)', f_place: 'काम की जगह (इलाका, शहर)',
    f_work: 'काम का प्रकार', f_from: 'कब से (तारीख़)', f_to: 'कब तक (तारीख़)', f_days: 'काम के दिन',
    f_rate: 'रोज़ की तय मज़दूरी (₹)', f_paid: 'अब तक कुल मिला, एडवांस सहित (₹)। कुछ नहीं मिला तो 0 लिखें।',
    notesTitle: 'AI ने कैसे पढ़ा',
    calcWords: 'दिन × रोज़ की मज़दूरी − मिला हुआ = बाकी',
    calcNeed: 'कुल देखने के लिए दिन, रोज़ की मज़दूरी और मिली रकम भरें।',
    calcNothing: 'इन आँकड़ों से कुछ बाकी नहीं बनता। दिन और मिली रकम जाँचिए।',
    draftBtn: 'मेरे कागज़ तैयार करें', backBtn: 'वापस', busyDraft: 'आपके कागज़ लिख रहे हैं…',
    verdict: 'बाकी मज़दूरी: ',
    h_msg: 'ठेकेदार को संदेश', h_letter: 'श्रम अधिकारी को शिकायत पत्र',
    h_check: 'साथ ले जाने के सबूत', h_steps: 'आगे क्या करें',
    copy: 'कॉपी करें', copied: 'कॉपी हो गया', wa: 'WhatsApp पर भेजें', print: 'प्रिंट करें या PDF सेव करें',
    ics: 'कैलेंडर में याद दिलाने वाले जोड़ें', restart: 'नया हिसाब शुरू करें',
    timer: 'AI का कुल समय: {s} सेकंड (पढ़ना + लिखना)।',
    foot: 'हिसाब साथी मसौदा बनाता है और सुझाव देता है। फ़ैसला कभी नहीं करता। Be10X Build for Good हैकथॉन के लिए बनाया गया।',
    tabLocal: 'हिन्दी',
    notWage: 'यह बकाया मज़दूरी का मामला नहीं लगता। जो काम किया और जो पैसे नहीं मिले, उसके बारे में बताइए।',
    unreadable: 'AI इसे पढ़ नहीं पाया। साफ़, पास से ली हुई फ़ोटो दीजिए या जानकारी लिखिए।',
    e_EMPTY: 'क्या हुआ यह लिखिए या बोलिए, या डायरी की फ़ोटो जोड़िए।',
    e_QUOTA: 'आज की मुफ़्त AI सीमा पूरी हो गई। बाद में फिर कोशिश करें।',
    e_NETWORK: 'AI सेवा से जुड़ नहीं पाए। इंटरनेट जाँचिए और फिर कोशिश कीजिए।',
    e_generic: 'कुछ गड़बड़ हुई। कृपया फिर कोशिश कीजिए।',
    sampleLoadFail: 'नमूना फ़ोटो नहीं खुली। नमूना लिखावट जोड़ दी गई है।',
    photoFail: 'यह फ़ोटो नहीं खुल पाई। JPG या PNG आज़माइए।',
  },
  mr: {
    tagline: 'काय झाले ते सांगा. डायरीचे पान दाखवा. तपासलेला हिशोब, ठेकेदाराला संदेश आणि तक्रार पत्र तयार मिळेल.',
    exampleNote: 'उदाहरण: 17 दिवस, रोज ₹700, ₹3,000 आधी मिळाले.',
    demoNote: 'डेमो: फक्त खोटी नावे आणि क्रमांक वापरा. तुमचा मजकूर आणि फोटो वाचण्यासाठी Google Gemini ला पाठवले जातात. ही साइट ते साठवत नाही.',
    st1: 'सांगा', st2: 'तपासा', st3: 'कागदपत्रे',
    storyLabel: 'काय झाले? बोला किंवा लिहा, कोणत्याही भाषेत.',
    storyPh: 'कोणासाठी काम केले, कुठे, कोणत्या तारखा, रोजची मजुरी, किती मिळाले, ते काय म्हणाले.',
    micBtn: 'बोलून लिहा', micStop: 'थांबवा',
    micHint: 'बोलून लिहिणे Chrome मध्ये सर्वात चांगले चालते.',
    micNone: 'या ब्राउझरमध्ये बोलून लिहिणे उपलब्ध नाही. कीबोर्डवरील माइक वापरा.',
    photoLabel: 'डायरी, खाते किंवा पावतीचा फोटो (ऐच्छिक)',
    photoBtn: 'फोटो जोडा', photoHint: 'जास्तीत जास्त 3 फोटो',
    readBtn: 'माझा हिशोब वाचा', sampleBtn: 'नमुना माहितीने पाहा',
    busyRead: 'तुमचा हिशोब वाचत आहे…',
    keyText: 'या साइटवर अजून AI key नाही. वापरून पाहण्यासाठी मोफत Gemini key टाका. ती फक्त याच टॅबमध्ये राहते.',
    keyLabel: 'Gemini API key (aistudio.google.com/apikey वरून)', keySave: 'key सेव्ह करा', keyChange: 'API key बदला',
    reviewLede: 'AI ने जे वाचले ते तपासा. चूक असल्यास सुधारा. ही माहिती तुमची आहे, निर्णयही तुमचा.',
    confHigh: 'AI चा विश्वास: जास्त', confMedium: 'AI चा विश्वास: मध्यम', confLow: 'AI चा विश्वास: कमी. प्रत्येक आकडा तपासा.',
    f_worker: 'तुमचे नाव', f_employer: 'ठेकेदार किंवा कंपनी (ज्यांनी पैसे द्यायचे)', f_place: 'कामाची जागा (भाग, शहर)',
    f_work: 'कामाचा प्रकार', f_from: 'केव्हापासून (तारीख)', f_to: 'केव्हापर्यंत (तारीख)', f_days: 'कामाचे दिवस',
    f_rate: 'ठरलेली रोजची मजुरी (₹)', f_paid: 'आतापर्यंत एकूण मिळाले, अॅडव्हान्ससह (₹). काही नसेल तर 0 लिहा.',
    notesTitle: 'AI ने कसे वाचले',
    calcWords: 'दिवस × रोजची मजुरी − मिळालेले = बाकी',
    calcNeed: 'एकूण पाहण्यासाठी दिवस, रोजची मजुरी आणि मिळालेली रक्कम भरा.',
    calcNothing: 'या आकड्यांनुसार काही बाकी नाही. दिवस आणि मिळालेली रक्कम तपासा.',
    draftBtn: 'माझी कागदपत्रे तयार करा', backBtn: 'मागे', busyDraft: 'तुमची कागदपत्रे लिहित आहे…',
    verdict: 'बाकी मजुरी: ',
    h_msg: 'ठेकेदाराला संदेश', h_letter: 'कामगार अधिकाऱ्याला तक्रार पत्र',
    h_check: 'सोबत न्यायचे पुरावे', h_steps: 'पुढे काय करावे',
    copy: 'कॉपी करा', copied: 'कॉपी झाले', wa: 'WhatsApp वर पाठवा', print: 'प्रिंट करा किंवा PDF सेव्ह करा',
    ics: 'कॅलेंडरमध्ये आठवणी जोडा', restart: 'नवीन हिशोब सुरू करा',
    timer: 'AI चा एकूण वेळ: {s} सेकंद (वाचणे + लिहिणे).',
    foot: 'हिसाब साथी मसुदा बनवतो आणि सुचवतो. निर्णय कधीच घेत नाही. Be10X Build for Good हॅकेथॉनसाठी बनवले.',
    tabLocal: 'मराठी',
    notWage: 'हा थकीत मजुरीचा विषय वाटत नाही. तुम्ही केलेले काम आणि न मिळालेले पैसे याबद्दल सांगा.',
    unreadable: 'AI ला हे वाचता आले नाही. स्पष्ट, जवळून काढलेला फोटो द्या किंवा माहिती लिहा.',
    e_EMPTY: 'काय झाले ते लिहा किंवा बोला, किंवा डायरीचा फोटो जोडा.',
    e_QUOTA: 'आजची मोफत AI मर्यादा संपली. नंतर पुन्हा प्रयत्न करा.',
    e_NETWORK: 'AI सेवेशी जोडता आले नाही. इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.',
    e_generic: 'काहीतरी चुकले. कृपया पुन्हा प्रयत्न करा.',
    sampleLoadFail: 'नमुना फोटो उघडला नाही. नमुना मजकूर जोडला आहे.',
    photoFail: 'हा फोटो उघडता आला नाही. JPG किंवा PNG वापरून पाहा.',
  },
};

const SAMPLE_STORY = 'मेरा नाम रमेश कुमार है। मैंने पुणे के हिंजेवाड़ी में साई कंस्ट्रक्शन्स के ठेकेदार सुनील पाटिल के साथ 1 अक्टूबर से 20 अक्टूबर तक राजमिस्त्री का काम किया। रोज़ 700 रुपये तय हुए थे। उसने 3000 रुपये एडवांस दिए थे। बाकी पैसे माँगता हूँ तो कहता है कल दूँगा। दो महीने हो गए।';
const SPEECH = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };

// ---------- state ----------
const S = { lang: 'en', mode: 'unknown', key: '', model: DEFAULT_MODEL, files: [], extract: null, draft: null, aiMs: 0, tab: 'local', rec: null };
const t = (k) => I[S.lang][k] ?? I.en[k] ?? k;
const store = {
  get(k) { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
  getL(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
  setL(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

function setMsg(id, text, kind = '') {
  const el = $(id);
  el.textContent = text || '';
  el.className = 'msg' + (kind ? ' ' + kind : '');
}
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ---------- language ----------
function applyLang() {
  const L = S.lang;
  document.documentElement.lang = L;
  document.querySelectorAll('.langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === L)));
  const set = (id, key) => { const e = $(id); if (e) e.textContent = t(key); };
  [['tagline', 'tagline'], ['exampleNote', 'exampleNote'], ['demoNote', 'demoNote'], ['st1', 'st1'], ['st2', 'st2'], ['st3', 'st3'],
    ['storyLabel', 'storyLabel'], ['photoLabel', 'photoLabel'], ['photoBtn', 'photoBtn'], ['photoHint', 'photoHint'],
    ['readBtn', 'readBtn'], ['sampleBtn', 'sampleBtn'], ['keyText', 'keyText'], ['keyLabel', 'keyLabel'], ['keySave', 'keySave'], ['keyChange', 'keyChange'],
    ['reviewLede', 'reviewLede'], ['notesTitle', 'notesTitle'], ['draftBtn', 'draftBtn'], ['backBtn', 'backBtn'],
    ['h_msg', 'h_msg'], ['h_letter', 'h_letter'], ['h_check', 'h_check'], ['h_steps', 'h_steps'],
    ['copyMsg', 'copy'], ['copyLetter', 'copy'], ['waLink', 'wa'], ['printBtn', 'print'], ['icsBtn', 'ics'],
    ['restartBtn', 'restart'], ['foot', 'foot'], ['tabLocal', 'tabLocal']].forEach(([id, k]) => set(id, k));
  $('story').placeholder = t('storyPh');
  $('micBtn').textContent = S.rec ? t('micStop') : t('micBtn');
  $('micHint').textContent = t('micHint');
  document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
  $('tabLocal').hidden = L === 'en';
  if (L === 'en') S.tab = 'en';
  else if (S.tab === 'en' && !S.draft) S.tab = 'local';
  if (S.extract) { renderConf(); renderCalc(); }
  if (S.draft) renderDraft();
}

// ---------- steps ----------
function showStep(n, scroll = true) {
  [1, 2, 3].forEach((i) => { $('s' + i).hidden = i !== n; });
  document.querySelectorAll('#stepper li').forEach((li) => {
    const i = Number(li.dataset.step);
    li.className = i === n ? 'on' : i < n ? 'done' : '';
  });
  if (scroll) window.scrollTo({ top: $('stepper').offsetTop - 12, behavior: 'smooth' });
}

// ---------- API (server key, or the visitor's own key) ----------
async function detectMode() {
  try {
    const r = await fetch('/api/analyze', { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      if (j.serverKey) { S.mode = 'server'; return; }
    }
  } catch { /* static host or file preview */ }
  S.mode = 'browser';
  S.key = store.get('hisaab_key');
  $('keyPanel').hidden = Boolean(S.key);
  $('keyChange').hidden = false;
}

async function api(action, payload) {
  const t0 = performance.now();
  try {
    if (S.mode === 'server') {
      const r = await fetch('/api/analyze', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      let j;
      try { j = await r.json(); } catch { throw new HisaabError('SERVER', t('e_generic')); }
      if (!j.ok) throw new HisaabError(j.error?.code || 'SERVER', j.error?.message || t('e_generic'));
      return j.data;
    }
    if (!S.key) { $('keyPanel').hidden = false; throw new HisaabError('NO_KEY', t('keyText')); }
    const ctx = { apiKey: S.key, model: S.model };
    return action === 'extract' ? await runExtract(payload, ctx) : await runDraft(payload, ctx);
  } catch (e) {
    // a rejected key in browser mode: forget it and ask for a new one
    if (e?.code === 'BAD_KEY' && S.mode === 'browser') {
      S.key = ''; store.set('hisaab_key', ''); $('keyPanel').hidden = false;
    }
    throw e;
  } finally {
    S.aiMs += performance.now() - t0;
  }
}

function errText(e) {
  const code = e?.code;
  if (code === 'EMPTY' || code === 'QUOTA' || code === 'NETWORK') return t('e_' + code);
  if (e instanceof TypeError) return t('e_NETWORK');
  return e?.message || t('e_generic');
}

// ---------- photos ----------
async function toJpeg(file, maxDim = 1400, q = 0.74) {
  let src;
  try { src = await createImageBitmap(file); } catch {
    src = await new Promise((ok, no) => {
      const img = new Image();
      img.onload = () => ok(img); img.onerror = no;
      img.src = URL.createObjectURL(file);
    });
  }
  const w = src.width, h = src.height;
  const k = Math.min(1, maxDim / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', q);
  return { mime: 'image/jpeg', b64: url.split(',')[1], url };
}

async function addFiles(files) {
  for (const f of files) {
    if (S.files.length >= LIMITS.maxImages) break;
    try { S.files.push(await toJpeg(f)); } catch { setMsg('msg1', t('photoFail'), 'err'); }
  }
  renderThumbs();
}
function renderThumbs() {
  const ul = $('thumbs');
  ul.textContent = '';
  S.files.forEach((f, i) => {
    const li = document.createElement('li');
    const img = document.createElement('img');
    img.src = f.url; img.alt = `Photo ${i + 1}`;
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = '×'; b.setAttribute('aria-label', 'Remove photo ' + (i + 1));
    b.onclick = () => { S.files.splice(i, 1); renderThumbs(); };
    li.append(img, b); ul.append(li);
  });
}

// ---------- voice ----------
function toggleMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { setMsg('msg1', t('micNone'), 'err'); return; }
  if (S.rec) { S.rec.stop(); return; }
  const rec = new SR();
  rec.lang = SPEECH[S.lang]; rec.interimResults = false; rec.continuous = true;
  rec.onresult = (ev) => {
    let add = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) add += ev.results[i][0].transcript + ' ';
    if (add) $('story').value = ($('story').value + ' ' + add).trim();
  };
  rec.onend = () => { S.rec = null; $('micBtn').textContent = t('micBtn'); };
  rec.onerror = () => { S.rec = null; $('micBtn').textContent = t('micBtn'); };
  S.rec = rec; rec.start(); $('micBtn').textContent = t('micStop');
}

// ---------- step 1 -> 2 ----------
const FACT_IDS = ['worker_name', 'employer_name', 'work_location', 'work_type', 'period_start', 'period_end', 'days_worked', 'daily_rate', 'total_paid'];

async function readHisaab() {
  setMsg('msg1', '');
  const story = $('story').value.trim();
  if (!story && S.files.length === 0) { setMsg('msg1', t('e_EMPTY'), 'err'); return; }
  $('readBtn').disabled = true;
  setMsg('msg1', t('busyRead'), 'busy');
  S.aiMs = 0;
  try {
    const x = await api('extract', { story, images: S.files.map(({ mime, b64 }) => ({ mime, b64 })), lang: S.lang });
    if (x.relevance === 'not_wage_dispute') { setMsg('msg1', x.relevance_note || t('notWage'), 'err'); return; }
    if (x.relevance === 'unreadable') { setMsg('msg1', x.relevance_note || t('unreadable'), 'err'); return; }
    S.extract = x;
    FACT_IDS.forEach((k) => { $('f_' + k).value = x[k] ?? ''; });
    renderConf(); renderCalc();
    setMsg('msg1', '');
    showStep(2);
  } catch (e) {
    setMsg('msg1', errText(e), 'err');
  } finally {
    $('readBtn').disabled = false;
  }
}

function currentFacts() {
  const raw = {};
  FACT_IDS.forEach((k) => { raw[k] = $('f_' + k).value; });
  return normalizeFacts(raw);
}

function renderConf() {
  const x = S.extract; if (!x) return;
  const c = $('conf');
  c.textContent = t('conf' + x.confidence[0].toUpperCase() + x.confidence.slice(1));
  c.className = 'badge ' + (x.confidence === 'low' ? 'low' : '');
  const ul = $('asks'); ul.textContent = '';
  x.missing_questions.forEach((q) => { const li = document.createElement('li'); li.textContent = q; ul.append(li); });
  const n = $('notes'); n.textContent = '';
  const lines = [x.source_notes, ...x.evidence_seen].filter(Boolean);
  lines.forEach((l) => { const p = document.createElement('p'); p.textContent = l; n.append(p); });
}

function renderCalc() {
  const f = currentFacts();
  const need = missingFacts(f);
  FACT_IDS.forEach((k) => { $('f_' + k).closest('label').classList.toggle('need', need.includes(k)); });
  const el = $('calc'); el.textContent = '';
  const c = computeDues({ days: f.days_worked, rate: f.daily_rate, paid: f.total_paid });
  if (!c) { const s = document.createElement('span'); s.className = 'bad'; s.textContent = t('calcNeed'); el.append(s); $('draftBtn').disabled = true; return; }
  if (c.due === 0) { const s = document.createElement('span'); s.className = 'bad'; s.textContent = t('calcNothing'); el.append(s); $('draftBtn').disabled = true; return; }
  el.append(document.createTextNode(`${c.days} × ${fmtINR(c.rate)} − ${fmtINR(c.paid)} = `));
  const m = document.createElement('mark'); m.textContent = fmtINR(c.due); el.append(m);
  const w = document.createElement('span'); w.className = 'tally'; w.textContent = t('calcWords'); el.append(w);
  $('draftBtn').disabled = need.length > 0;
}

// ---------- step 2 -> 3 ----------
async function prepare() {
  setMsg('msg2', '');
  const facts = currentFacts();
  $('draftBtn').disabled = true;
  setMsg('msg2', t('busyDraft'), 'busy');
  try {
    const d = await api('draft', { facts, lang: S.lang, evidence_seen: S.extract?.evidence_seen || [], today: todayIso() });
    S.draft = d; S.tab = S.lang === 'en' ? 'en' : 'local';
    renderDraft();
    setMsg('msg2', '');
    showStep(3);
  } catch (e) {
    setMsg('msg2', errText(e), 'err');
  } finally {
    $('draftBtn').disabled = false;
    renderCalc();
  }
}

function renderDraft() {
  const d = S.draft; if (!d) return;
  const v = $('verdict'); v.textContent = t('verdict');
  const m = document.createElement('mark'); m.textContent = fmtINR(d.calc.due); v.append(m);
  $('summary').textContent = d.plain_summary;
  $('timer').textContent = t('timer').replace('{s}', (S.aiMs / 1000).toFixed(1));
  $('contractorMsg').value = d.contractor_message;
  $('waLink').href = 'https://wa.me/?text=' + encodeURIComponent(d.contractor_message);
  $('tabLocal').setAttribute('aria-selected', String(S.tab === 'local'));
  $('tabEn').setAttribute('aria-selected', String(S.tab === 'en'));
  $('letter').value = S.tab === 'en' ? d.letter_en : d.letter_local;
  const cl = $('checklist'); cl.textContent = '';
  d.checklist.forEach((item, i) => {
    const li = document.createElement('li');
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = 'ck' + i;
    const lb = document.createElement('label'); lb.htmlFor = cb.id; lb.textContent = item;
    li.append(cb, lb); cl.append(li);
  });
  const st = $('steps'); st.textContent = '';
  d.next_steps.forEach((s) => { const li = document.createElement('li'); li.textContent = s; st.append(li); });
  $('disclaimer').textContent = DISCLAIMERS[S.lang] || DISCLAIMERS.en;
}

function switchTab(which) {
  if (!S.draft) return;
  // keep the person's edits to the visible letter
  if (S.tab === 'en') S.draft.letter_en = $('letter').value; else S.draft.letter_local = $('letter').value;
  S.tab = which; renderDraft();
}

async function copyFrom(id, btn) {
  const el = $(id);
  try { await navigator.clipboard.writeText(el.value); } catch { el.select(); document.execCommand?.('copy'); }
  const old = btn.textContent; btn.textContent = t('copied');
  setTimeout(() => { btn.textContent = old; }, 1500);
}

function printLetter() {
  $('printArea').textContent = $('letter').value;
  window.print();
}

function downloadIcs() {
  const blob = new Blob([buildIcs(todayIso(), S.lang)], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'hisaab-saathi-reminders.ics';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function restart() {
  S.extract = null; S.draft = null; S.files = []; S.aiMs = 0;
  $('story').value = ''; renderThumbs(); setMsg('msg1', '');
  showStep(1);
}

async function loadSample() {
  $('story').value = SAMPLE_STORY;
  S.files = [];
  try {
    const r = await fetch('./samples/sample-ledger.jpg');
    if (!r.ok) throw new Error('missing');
    S.files.push(await toJpeg(await r.blob()));
    setMsg('msg1', '');
  } catch { setMsg('msg1', t('sampleLoadFail'), 'err'); }
  renderThumbs();
}

// ---------- wire up ----------
document.querySelectorAll('.langs button').forEach((b) => {
  b.onclick = () => { S.lang = b.dataset.lang; store.setL('hisaab_lang', S.lang); applyLang(); };
});
$('micBtn').onclick = toggleMic;
$('photos').onchange = (e) => { addFiles([...e.target.files]); e.target.value = ''; };
$('readBtn').onclick = readHisaab;
$('sampleBtn').onclick = loadSample;
$('draftBtn').onclick = prepare;
$('backBtn').onclick = () => showStep(1);
$('printBtn').onclick = printLetter;
$('icsBtn').onclick = downloadIcs;
$('restartBtn').onclick = restart;
$('tabLocal').onclick = () => switchTab('local');
$('tabEn').onclick = () => switchTab('en');
document.querySelectorAll('[data-copy]').forEach((b) => { b.onclick = () => copyFrom(b.dataset.copy, b); });
FACT_IDS.forEach((k) => $('f_' + k).addEventListener('input', renderCalc));
$('contractorMsg').addEventListener('input', () => { $('waLink').href = 'https://wa.me/?text=' + encodeURIComponent($('contractorMsg').value); });
$('keySave').onclick = () => {
  const k = $('keyInput').value.trim(); // saving an empty box clears the saved key
  S.key = k; store.set('hisaab_key', k); $('keyPanel').hidden = Boolean(k); $('keyInput').value = '';
};
$('keyChange').onclick = () => {
  $('keyPanel').hidden = false; $('keyInput').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const saved = store.getL('hisaab_lang');
const nav = (navigator.language || 'en').slice(0, 2);
S.lang = I[saved] ? saved : I[nav] ? nav : 'en';
S.tab = S.lang === 'en' ? 'en' : 'local';
applyLang();
showStep(1, false);
detectMode();
