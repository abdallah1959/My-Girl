(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const testMode = new URLSearchParams(location.search).get('test') === '1';
  const unlockAt = Date.parse('2027-01-01T00:00:00+02:00');
  const startAt = Date.parse('2026-12-26T00:00:00+02:00');
  const capsuleAt = Date.parse('2027-12-26T00:00:00+02:00');
  let story = null;
  let countdownTimer = null;
  let toastTimer = null;
  let reasonDeck = [];
  let reasonDeckPosition = 0;

  // Every slip directly answers the jar's question: ليه بحبك؟
  const jarReasons = [
    "بحبك عشان ضحكتك بتخليني أضحك حتى لو كنت داخل اليوم مكشر",
    "بحبك عشان اسمك لما يظهر على الشاشة بيعمل في قلبي دوشة حلوة",
    "بحبك عشان عفويتك أحلى من أي كلام مترتب ومحسوب",
    "بحبك عشان بتخليني أستنى حكاياتك حتى لو هتحكيلي عملتي إيه من أول اليوم لآخره",
    "بحبك عشان رغيك مش بيتمل منه ودايمًا فيه حاجة نفسي أسمعها للآخر",
    "بحبك عشان دلعك له طريقة مخصوصة محدش يعرف يقلدها",
    "بحبك عشان تنحيك ساعات بيخليني أضحك وأنا بحاول أبان جاد",
    "بحبك عشان حتى لما بتعاندي بتبقي لطيفة بطريقة تستفز قلبي مش أعصابي",
    "بحبك عشان بتقولي اللي في قلبك بطريقتك ومش بتحاولي تبقي نسخة من حد",
    "بحبك عشان معاكي مش محتاج أجهز جملة مثالية قبل ما أتكلم",
    "بحبك عشان بتخليني أفرح بالتفاصيل الصغيرة اللي كنت بعديها عادي",
    "بحبك عشان كلمة منك ممكن تفضل معايا طول اليوم",
    "بحبك عشان وجودك في يومي بقى حاجة بستناها مش مجرد إشعار",
    "بحبك عشان بتخليني أبتسم للموبايل واللي حواليا غالبًا فاكرني بكلم خدمة العملاء",
    "بحبك عشان هزارك بييجي في وقته حتى لو أنا عامل فيها شخص مسؤول جدًا",
    "بحبك عشان بتعرفي تخلي أبسط موضوع بينا حكاية نرجعلها ونضحك",
    "بحبك عشان ضحكتك في خيالي لوحدها كفاية تغير مود يوم كامل",
    "بحبك عشان بحب أسمع رأيك حتى لما يطلع عكس اللي في دماغي",
    "بحبك عشان اختلافنا بيفتح بينا كلام جديد بدل ما يقفل الكلام",
    "بحبك عشان بتخليني أفتكر إن الحب مش لازم يبقى كلام كبير طول الوقت",
    "بحبك عشان بتفرحيني بحاجات صغيرة يمكن إنتي نفسك مش واخدة بالك منها",
    "بحبك عشان لما تحكيلي حاجة عادية بحس إنها مهمة لمجرد إنها حصلت معاكي",
    "بحبك عشان عندك طريقة تخلي كلمة سلومة أحلى كلمة في يومي",
    "بحبك عشان سلومتي اسم دلع بقيت بقوله وأنا مبتسم من غير ما أحس",
    "بحبك عشان لما تقولي يا عبدالله بحس إن اسمي اتقال بطريقة مختلفة",
    "بحبك عشان بتخليني أفتكر كلامك بعد ما المحادثة تخلص وأبتسم لوحدي",
    "بحبك عشان شاتنا بقى مكان دافي أرجعله مهما كان اليوم زحمة",
    "بحبك عشان جملة شاتنا ده بيتنا لحد ما ييجي بيتنا الحقيقي فضلت عايشة في قلبي",
    "بحبك عشان بتخليني أتخيل بيتنا الحقيقي وأبتسم قبل ما أشوفه",
    "بحبك عشان هزارنا عن ليلى بيخليني أتخيل مستقبل لطيف فيه ضحك كتير",
    "بحبك عشان حتى الاسم اللي اخترناه لبنتنا في الهزار بقى له حكاية عندي",
    "بحبك عشان فكرة إننا نربي تلات قطط سوا بتخليني أضحك وأفكر مين فينا هيدلعهم أكتر",
    "بحبك عشان معاكي حتى الكلام عن القطط بقى جزء من أحلامي المضحكة",
    "بحبك عشان وعد السحلب الأول بقى خروجة مستنيها من دلوقتي",
    "بحبك عشان نفسي أكون أنا اللي أجيبلك أول سحلب وتجربيه وإنتي بتقيمي التجربة بجدية لجنة تحكيم",
    "بحبك عشان الشاورما في كلامنا مش مجرد أكلة دي خطة سعيدة لازم تتنفذ",
    "بحبك عشان طاسة السجق بالجبنة بقت عندي مشروع مطبخ مستقبلي محتاج موافقتك",
    "بحبك عشان بتخليني أتحمس لتفاصيل بسيطة زي أكلة وشتا وقعدة طويلة",
    "بحبك عشان الشتا بقى في خيالي أحلى لما أتخيله وإنتي جنبي",
    "بحبك عشان حتى الحاجات اللي لسه هنجربها سوا بقت ذكريات مستنياها",
    "بحبك عشان عندنا نكت وتفاصيل صغيرة لو حكيتها لحد تاني مش هيفهم ليه بنضحك",
    "بحبك عشان في بينا كلام له قاموس خاص ومش محتاج ترجمة",
    "بحبك عشان بتخليني أضحك من رسالة قصيرة محدش غيري فاهم معناها",
    "بحبك عشان بتخليني أفتكر إن أجمل الحاجات ساعات بتبدأ من جروب عادي وكلمة عادية",
    "بحبك عشان بداية كلامنا في الجروب خلتني أقابل إنسانة بقيت غالية عندي",
    "بحبك عشان من وسط الكلام الكتير لقيت نفسي مستني كلامك إنتي بالذات",
    "بحبك عشان بتخليني أحس إن فيه حد مهتم يسمعني زي ما أنا مهتم أسمعه",
    "بحبك عشان بتديني مساحة أكون على طبيعتي من غير تمثيل",
    "بحبك عشان بحب أشاركك أفكاري حتى اللي لسه مش عارف أشرحها كويس",
    "بحبك عشان وجودك بيشجعني أحكي بدل ما أفضل ساكت ومخبي كل حاجة",
    "بحبك عشان نفسي أسمع منك تفاصيل يومك حتى لو شايفاها مفيهاش حاجة",
    "بحبك عشان بتخليني أهتم بتفاصيل يوم حد تاني بفرحة مش بواجب",
    "بحبك عشان لما تكوني مبسوطة بحس إن فرحتك بتعديلي",
    "بحبك عشان نفسي أشوفك بتنجحي في كل حاجة بتحلمي بيها وأبقى أول واحد يصفقلك",
    "بحبك عشان بحب طموحك والحاجات اللي نفسك توصليلها",
    "بحبك عشان مش لازم تكوني في أحسن مود عشان أحب وجودك",
    "بحبك عشان حتى سكوتك له مكان عندي ومش لازم تفضلي تضحكيني طول الوقت",
    "بحبك عشان نفسي تبقي مرتاحة وإنتي بتتكلمي معايا من غير ما تراجعي كل كلمة",
    "بحبك عشان بحب صراحتك لما تقولي اللي جواكي حتى لو الكلام مش مترتب",
    "بحبك عشان بتخليني أتعلم أسمع وأفهم مش بس أرد بسرعة",
    "بحبك عشان بتفكريني إن الاهتمام ساعات بيبقى في سؤال صغير في وقته",
    "بحبك عشان لما أطمن عليكي بحس إني بطمن على جزء حلو من يومي",
    "بحبك عشان بحب أفتكر الحاجات اللي بتفرحك وأفاجئك بيها",
    "بحبك عشان بتخليني أفكر أعمل حاجات مخصوص ليكي مش أي حاجة وخلاص",
    "بحبك عشان نفسي كل مرة تفتحي حاجة مني تلاقي فيها تفصيلة تقولك إني فكرت فيكي",
    "بحبك عشان بتخليني أحب فكرة المفاجآت وأقعد أخطط لها كأني بجهز لافتتاح متحف",
    "بحبك عشان لما أكتبلك كلام براجع كل كلمة عشان نفسي توصلك حلوة زي ما حاسسها",
    "بحبك عشان بتخليني أدوّر على طريقة جديدة أقول بيها إنك غالية عندي",
    "بحبك عشان مفيش رسالة جاهزة تقدر توصف إحساسي بيكي زي ما أنا عايز",
    "بحبك عشان بحب أقولك كلام حلو وأستنى ردك اللي غالبًا هيخليني أكتب كلام أكتر",
    "بحبك عشان بتخليني أضحك وأنا بكتب وده لوحده إنجاز يستحق مكافأة",
    "بحبك عشان حتى هزارك اللي بيستفزني بيخليني أقول يا بخت يومي بيكي",
    "بحبك عشان بتعرفي تكسبي جولة العند وتسيبيني أضحك على نفسي",
    "بحبك عشان لو اتفقنا على حاجة بسيطة بحس إننا بنخطط لمغامرة كبيرة",
    "بحبك عشان عندنا أحلام صغيرة كتير وكل واحدة فيهم بتخليني أستنى بكرة",
    "بحبك عشان نفسي نجرب حاجات جديدة ونختلف على تقييمها ونضحك في الآخر",
    "بحبك عشان نفسي أول صورة لينا سوا تبقى مليانة ضحك مش مجرد وقفة قدام الكاميرا",
    "بحبك عشان مستني اليوم اللي البرواز الفاضي ده يمتلئ بصورة حقيقية لينا",
    "بحبك عشان فكرة أول مقابلة بينا عندي مشهد جميل لسه مستني دوره",
    "بحبك عشان بتخليني أتخيل أول خروجة وأفكر هنطلب إيه وهنضحك على إيه",
    "بحبك عشان نفسي أسمع ضحكتك قدامي بدل ما أتخيلها وأنا بقرأ كلامك",
    "بحبك عشان بحب إن حكايتنا لسه قدامها تفاصيل كتير نكتشفها واحدة واحدة",
    "بحبك عشان بتخليني أؤمن إن البداية الصغيرة ممكن يبقى وراها حكاية كبيرة",
    "بحبك عشان وجودك خلاني أعمل مكان في يومي لشخص بقيت أحب وجوده",
    "بحبك عشان بتخليني أختار الكلام الحنين بدل الرد السريع",
    "بحبك عشان لما بنختلف نفسي نفضل فاهمين بعض مش كل واحد مستني يكسب",
    "بحبك عشان بحب فكرة إننا نتعلم نكون أحن على بعض مع الوقت",
    "بحبك عشان بتخليني أفكر فينا كفريق مش مجرد اتنين بيتكلموا",
    "بحبك عشان نفسي أكون الشخص اللي تلاقي عنده ضحكة وراحة وكلام صادق",
    "بحبك عشان بحب أفرح لفرحتك حتى لو السبب حاجة صغيرة جدًا",
    "بحبك عشان بتخليني ألاحظ إن السعادة ممكن تبقى في رسالة وصلت في وقتها",
    "بحبك عشان اسمك بقى من الحاجات اللي بتخليني أبص للموبايل بابتسامة",
    "بحبك عشان لما يومي يبقى طويل كلامك بيخليني أحس إنه خلص على حاجة حلوة",
    "بحبك عشان وجودك بيخليني أستنى اللحظات العادية قبل اللحظات الكبيرة",
    "بحبك عشان بحب تفاصيلك اللي عرفتها واللي لسه هعرفها مع الأيام",
    "بحبك عشان مش محتاج سبب ضخم كل يوم؛ ساعات مجرد إنك إنتي كفاية",
    "بحبك عشان كل مرة أفتكر حاجة قلتيها ألاقي نفسي بابتسم من جديد",
    "بحبك عشان فيكي حنية بتبان في كلامك حتى لما بتحاولي تخبيها بالهزار",
    "بحبك عشان بتخليني أحب النسخة اللي بتضحك وتهزر وتحلم من نفسي",
    "بحبك عشان نفسي أفضل أتعرف عليكي كل يوم كأني لسه بسمع حكايتك لأول مرة"
  ];
  let pinValue = '';
  let scratchContext = null;
  let scratchDone = false;
  let promiseTimer = null;
  let audioContext = null;
  let audioGain = null;
  let audioMediaSource = null;
  let audioUnlockStarted = false;
  let audioUnlockBlocked = false;
  let refreshAudioLyrics = () => {};
  let refreshAudioState = () => {};

  const toEnglishDigits = value => String(value).replace(/[٠-٩۰-۹]/g, digit => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
  const normaliseSecret = value => toEnglishDigits(value)
    .replace(/[\s\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
  const base64Bytes = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));

  function cairoParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(date);
    return Object.fromEntries(parts.map(part => [part.type, part.value]));
  }

  function cairoDateToUtc(year, month, day, hour = 0, minute = 0, second = 0) {
    const target = Date.UTC(year, month - 1, day, hour, minute, second);
    let guess = target - (2 * 60 * 60 * 1000);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const parts = cairoParts(new Date(guess));
      const represented = Date.UTC(
        Number(parts.year), Number(parts.month) - 1, Number(parts.day),
        Number(parts.hour), Number(parts.minute), Number(parts.second)
      );
      guess += target - represented;
    }
    return guess;
  }

  function nextAnnualDate(month, day) {
    const current = cairoParts();
    const year = Number(current.year);
    const isToday = Number(current.month) === month && Number(current.day) === day;
    if (isToday) return { today: true, timestamp: Date.now() };
    let timestamp = cairoDateToUtc(year, month, day);
    if (timestamp <= Date.now()) timestamp = cairoDateToUtc(year + 1, month, day);
    return { today: false, timestamp };
  }

  function pad(value) { return String(value).padStart(2, '0'); }
  function splitTime(milliseconds) {
    const total = Math.max(0, Math.floor(milliseconds / 1000));
    return {
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60
    };
  }
  function compactCountdown(milliseconds) {
    const parts = splitTime(milliseconds);
    if (parts.days > 0) return `${parts.days} يوم · ${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
    return `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
  }
  function birthdayCountdown(element, month, day) {
    const target = nextAnnualDate(month, day);
    if (target.today) {
      const today = document.createElement('span');
      today.className = 'date-countdown-today';
      today.dir = 'ltr';

      const heart = document.createElement('span');
      heart.className = 'apple-emoji date-today-heart';
      heart.textContent = '❤️';
      heart.setAttribute('aria-hidden', 'true');

      const label = document.createElement('span');
      label.className = 'date-today-label';
      label.textContent = 'النهارده';

      today.append(heart, label);
      element.replaceChildren(today);
    } else {
      element.textContent = compactCountdown(target.timestamp - Date.now());
    }
  }

  // Use the native Apple emoji font on Apple devices and the closest system
  // emoji font elsewhere, including text inserted later by the interactive UI.
  function initAppleEmojiRendering(root) {
    const emojiPattern = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})(?:\uFE0F|\uFE0E)?)*|\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3/gu;
    const wrapNode = node => {
      if (!node || node.nodeType !== Node.TEXT_NODE || !node.parentElement) return;
      if (node.parentElement.closest('script,style,textarea,input,svg,.apple-emoji')) return;
      const value = node.nodeValue || '';
      const matcher = new RegExp(emojiPattern.source, 'gu');
      if (!matcher.test(value)) return;
      matcher.lastIndex = 0;

      const fragment = document.createDocumentFragment();
      let cursor = 0;
      let match;
      while ((match = matcher.exec(value))) {
        if (match.index > cursor) fragment.append(document.createTextNode(value.slice(cursor, match.index)));
        const emoji = document.createElement('span');
        emoji.className = 'apple-emoji';
        emoji.textContent = match[0];
        emoji.setAttribute('aria-hidden', 'true');
        fragment.append(emoji);
        cursor = match.index + match[0].length;
      }
      if (cursor < value.length) fragment.append(document.createTextNode(value.slice(cursor)));
      node.parentNode.replaceChild(fragment, node);
    };

    const scan = target => {
      if (!target) return;
      if (target.nodeType === Node.TEXT_NODE) {
        wrapNode(target);
        return;
      }
      if (target.nodeType === Node.ELEMENT_NODE && target.matches('.apple-emoji,script,style,textarea,input,svg')) return;
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
      let node;
      const textNodes = [];
      while ((node = walker.nextNode())) textNodes.push(node);
      textNodes.forEach(wrapNode);
    };

    scan(root);
    if (!document.body.__appleEmojiObserver) {
      const observer = new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(scan));
      });
      observer.observe(document.body, { childList: true, subtree: true });
      document.body.__appleEmojiObserver = observer;
    }
  }

  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  function celebrate(particleCount = 100) {
    if (reducedMotion || typeof window.confetti !== 'function') return;
    const common = {
      particleCount: particleCount,
      spread: 72,
      startVelocity: 34,
      gravity: 0.95,
      ticks: 190,
      scalar: 0.88,
      zIndex: 80,
      colors: ['#f4d7a7', '#e88ba6', '#fff1dc', '#c58a9d', '#d5b6dc']
    };
    window.confetti({ ...common, origin: { x: 0.5, y: 0.52 } });
    setTimeout(() => window.confetti({ ...common, particleCount: Math.round(particleCount * 0.4), spread: 112, startVelocity: 22, origin: { x: 0.5, y: 0.38 } }), 170);
  }

  async function decryptStory(password, keyName) {
    const response = await fetch('./assets/data/story.locked.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('تعذر تحميل الرسالة المقفولة. جرّبي تحديث الصفحة.');
    const locked = await response.json();
    const source = locked.keys[keyName];
    if (!source) throw new Error('المفتاح غير متاح.');
    const rawKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(normaliseSecret(password)), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: base64Bytes(locked.salt), iterations: locked.iterations, hash: 'SHA-256' },
      rawKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64Bytes(source.iv), additionalData: new TextEncoder().encode(locked.aad) },
      key,
      base64Bytes(source.ciphertext)
    );
    let plain = decrypted;
    if (locked.compression === 'gzip') {
      if (typeof DecompressionStream === 'undefined') throw new Error('متصفحك محتاج تحديث بسيط عشان يفتح الرسالة');
      const stream = new Blob([decrypted]).stream().pipeThrough(new DecompressionStream('gzip'));
      plain = await new Response(stream).arrayBuffer();
    }
    return JSON.parse(new TextDecoder().decode(plain));
  }

  function setPinDots() {
    $$('#pin-dots span').forEach((dot, index) => dot.classList.toggle('filled', index < pinValue.length));
  }

  function clearPin() {
    pinValue = '';
    setPinDots();
  }

  function beginAudioOnPasswordTap() {
    const audio = $('#story-audio');
    if (!audio) return false;
    audioUnlockStarted = true;
    audioUnlockBlocked = false;
    // Keep the media element unmuted for iOS Safari. Web Audio holds output
    // at zero until the PIN is verified, while play() is called in the tap.
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        if (!audioContext) {
          audioContext = new AudioContextClass();
          audioMediaSource = audioContext.createMediaElementSource(audio);
          audioGain = audioContext.createGain();
          audioGain.gain.setValueAtTime(0, audioContext.currentTime);
          audioMediaSource.connect(audioGain);
          audioGain.connect(audioContext.destination);
        } else {
          audioGain.gain.cancelScheduledValues(audioContext.currentTime);
          audioGain.gain.setValueAtTime(0, audioContext.currentTime);
        }
        if (audioContext.state === 'suspended') {
          const resumeResult = audioContext.resume();
          if (resumeResult && typeof resumeResult.catch === 'function') {
            resumeResult.catch(error => console.warn('[My Girl] AudioContext resume:', error));
          }
        }
      }
    } catch (error) {
      console.warn('[My Girl] Web Audio gain staging unavailable:', error);
      audioContext = null;
      audioGain = null;
      audioMediaSource = null;
    }
    try {
      audio.currentTime = 0;
      const playback = audio.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch(error => {
          audioUnlockBlocked = true;
          console.warn('[My Girl] Unlock audio start was blocked:', error);
        });
      }
      return true;
    } catch (error) {
      audioUnlockBlocked = true;
      console.warn('[My Girl] Unlock audio start failed:', error);
      return true;
    }
  }

  function confirmAudioAfterPassword() {
    const audio = $('#story-audio');
    if (!audio) return;
    if (audioContext && audioGain) {
      if (audioContext.state === 'suspended') {
        const resumeResult = audioContext.resume();
        if (resumeResult && typeof resumeResult.catch === 'function') {
          resumeResult.catch(error => console.warn('[My Girl] AudioContext resume:', error));
        }
      }
      const now = audioContext.currentTime;
      audioGain.gain.cancelScheduledValues(now);
      audioGain.gain.setValueAtTime(audioGain.gain.value, now);
      audioGain.gain.linearRampToValueAtTime(1, now + 0.55);
    } else if (audio.paused && audioUnlockBlocked) {
      const playback = audio.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch(error => {
          console.warn('[My Girl] Post-unlock autoplay fallback failed:', error);
          const status = $('#audio-status');
          if (status) status.textContent = 'اضغطي زر الموسيقى مرة واحدة لبدء الأغنية';
        });
      }
    }
    audioUnlockStarted = false;
    refreshAudioState();
  }

  function cancelAudioAfterWrongPassword() {
    const audio = $('#story-audio');
    if (audio) {
      audio.pause();
      try { audio.currentTime = 0; } catch { /* source may not be ready */ }
    }
    if (audioContext && audioGain) {
      const now = audioContext.currentTime;
      audioGain.gain.cancelScheduledValues(now);
      audioGain.gain.setValueAtTime(0, now);
    }
    audioUnlockStarted = false;
    audioUnlockBlocked = false;
  }

  async function attemptUnlock(password, keyName = 'pin') {
    const error = $('#passcode-error');
    const keypad = $('#keypad');
    const unlockButton = $('#unlock-pin');
    error.textContent = '';
    keypad?.classList.add('is-busy');
    if (unlockButton) unlockButton.disabled = true;
    const shouldStartSong = keyName === 'pin';
    if (shouldStartSong) beginAudioOnPasswordTap();
    try {
      story = await decryptStory(password, keyName);
      if (shouldStartSong) confirmAudioAfterPassword();
      document.body.classList.add('is-opening');
      if (window.gsap && !reducedMotion) {
        await window.gsap.to('.passcode-card', { autoAlpha: 0, y: -16, scale: .98, duration: .42, ease: 'power2.in' });
      }
      $('#opening').hidden = true;
      $('#midnight-screen').hidden = false;
      if (!testMode && Date.now() < unlockAt) startMidnightCountdown();
      else revealExperience();
    } catch (cause) {
      if (shouldStartSong && audioUnlockStarted) cancelAudioAfterWrongPassword();
      if (cause?.name === 'OperationError') {
        error.textContent = 'الرقم مش صح يا سلومة، جربي تاني';
      } else if (cause instanceof Error && cause.message) {
        error.textContent = cause.message;
      } else {
        error.textContent = 'حصلت مشكلة وإحنا بنفتح الرسالة. جرّبي تحديث الصفحة.';
      }
      const card = $('.passcode-card');
      if (window.gsap && !reducedMotion && card) window.gsap.fromTo(card, { x: -7 }, { x: 0, duration: .42, ease: 'elastic.out(1, .3)', clearProps: 'x' });
      clearPin();
    } finally {
      keypad?.classList.remove('is-busy');
      if (unlockButton) unlockButton.disabled = false;
    }
  }

  function startMidnightCountdown() {
    const counter = $('#midnight-count');
    const tick = () => {
      const remaining = unlockAt - Date.now();
      if (remaining <= 0) {
        clearInterval(countdownTimer);
        revealExperience();
        return;
      }
      const parts = splitTime(remaining);
      counter.textContent = `${pad(parts.hours + parts.days * 24)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
    };
    tick();
    countdownTimer = setInterval(tick, 250);
    if (window.gsap && !reducedMotion) {
      window.gsap.fromTo('.midnight-content > *', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .8, stagger: .1, ease: 'power3.out' });
    }
  }

  function revealExperience() {
    clearInterval(countdownTimer);
    $('#midnight-screen').hidden = true;
    const experience = $('#experience');
    experience.hidden = false;
    document.body.classList.remove('is-locked', 'is-opening');
    try { renderStory(); } catch (error) { console.error('[My Girl] Story rendering failed:', error); }
    refreshAudioLyrics();
    refreshAudioState();
    try { initMainInteractions(); } catch (error) { console.error('[My Girl] Main interactions failed:', error); }
    try { initAnimations(); } catch (error) { console.error('[My Girl] Animation initialisation failed:', error); }
    celebrate(125);
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderTimeline() {
    const holder = $('#timeline-list');
    holder.replaceChildren();
    story.timeline.forEach((item, index) => {
      const card = el('article', 'timeline-item reveal');
      const date = el('div', 'timeline-date', item.date);
      const dot = el('span', 'timeline-dot');
      const copy = el('div', 'timeline-copy');
      copy.append(el('h3', '', item.title), el('p', '', item.text));
      card.append(date, dot, copy);
      holder.append(card);
    });
  }

  function renderLetter() {
    $('#letter-title').textContent = story.letterTitle;
    const body = $('#letter-body');
    const showButton = $('#show-letter');
    body.replaceChildren(el('p', 'letter-opening-line', story.letterIntro));
    showButton.hidden = false;
    showButton.addEventListener('click', () => {
      if (body.dataset.opened === 'true') return;
      body.dataset.opened = 'true';
      showButton.hidden = true;
      body.replaceChildren();
      const paragraph = el('p', 'letter-text-flow');
      const words = String(story.letterText || '').trim().split(/\s+/);
      const groups = [];
      for (let index = 0; index < words.length; index += 7) groups.push(words.slice(index, index + 7).join(' '));
      groups.forEach((group, index) => paragraph.append(el('span', 'letter-beat', group + (index < groups.length - 1 ? ' ' : ''))));
      body.append(paragraph);
      body.classList.add('is-expanded');
      const beats = $$('.letter-beat', paragraph);
      if (window.IntersectionObserver && !reducedMotion) {
        const observer = new IntersectionObserver((entries, currentObserver) => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-readable');
            currentObserver.unobserve(entry.target);
          });
        }, { threshold: .12, rootMargin: '0px 0px -7% 0px' });
        beats.forEach(beat => observer.observe(beat));
      } else beats.forEach(beat => beat.classList.add('is-readable'));
      if (window.gsap && !reducedMotion) window.gsap.fromTo(paragraph, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'power3.out' });
      window.setTimeout(() => paragraph.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }), 100);
    }, { once: true });
  }

  function renderMonths() {
    const holder = $('#months-grid');
    holder.replaceChildren();
    story.months.forEach((month, index) => {
      const card = el('button', 'month-card reveal');
      card.type = 'button';
      card.setAttribute('aria-label', `${month.name}: ${month.promise}`);
      card.append(el('span', 'month-number', `PAGE ${String(index + 1).padStart(2, '0')}`));
      card.append(el('span', 'month-symbol', '✧'));
      card.append(el('h4', '', month.name));
      card.append(el('p', '', month.promise));
      card.addEventListener('click', () => showToast(`صفحة ${month.name} لسه مستنية ذكرى حقيقية ♥`));
      holder.append(card);
    });
  }

  function renderVouchers() {
    const holder = $('#voucher-row');
    holder.replaceChildren();
    story.vouchers.forEach((voucher, index) => {
      const card = el('article', 'voucher-card reveal');
      card.append(el('span', 'voucher-icon', index === 0 ? '☕' : '✦'));
      const copy = el('div');
      copy.append(el('h4', '', voucher.title), el('p', '', voucher.subtitle));
      const button = el('button', '', 'احفظي الكوبون');
      button.type = 'button';
      button.addEventListener('click', async () => {
        const text = `${voucher.title} — ${voucher.description}`;
        try {
          await navigator.clipboard.writeText(text);
          showToast('الكوبون اتنسخ… متنسيش تفكّريني بيه ♥');
        } catch {
          showToast('الكوبون بتاعك محفوظ هنا في الموقع ♥');
        }
      });
      card.append(copy, button);
      holder.append(card);
    });
  }

  function renderQuestions() {
    const holder = $('#question-list');
    if (!holder || !story || !Array.isArray(story.questions)) return;
    holder.replaceChildren();

    // A different, choice-specific fallback is used only if a question option
    // is missing its authored reply in the encrypted story data.
    const fallbackReplies = [
      ['يا سلام على الاختيار ده يا سلومة، واضح إن ذوقك محتاج يتعمله برواز لوحده', 'اختيارك ده خلاني أبتسم، بس متفتكريش إني هسيبك تكسبيني في كل حاجة', 'كنت متوقع منك اختيار حلو، بس مش للدرجة دي يا بنتي'],
      ['الإجابة دي شبهك، فيها لمسة دلع تخلي الواحد يوافق وهو بيضحك', 'طب كده لازم أسجل الاختيار ده في دفتر الحاجات اللي بتفرحني منك', 'إنتي اخترتي كده؟ خلاص أنا موافق بس ليا حق أعترض بدلع'],
      ['ذوقك في الاختيارات خطر، كل مرة بتخليني أحبك أكتر', 'الإجابة دي محتاجة احتفال صغير وتصفيقة من قلبي', 'كنت هختار نفس إجابتك عشان واضح إننا بقينا بنفكر بنفس الطريقة'],
      ['اختيار موفق يا سلومة، خدي عليه حضن افتراضي كبير', 'ضحكتيني باختيارك ده، انتي حتى في الإجابات ليكي بصمتك', 'الإجابة دي اتسجلت ومعاها ابتسامة من عبدالله'],
      ['عارفة إنك كده بتخليني أبتسم للموبايل تاني؟', 'اختيارك ده له مكان مخصوص في أرشيف دلعك', 'خلاص يا ستي، اختيارك كسب الجولة دي وبجدارة'],
      ['أنا بحب طريقة تفكيرك حتى وإنتي بتختاري بين حاجتين', 'الإجابة دي حلوة، بس وجودك أحلى من الاختيارات كلها', 'تم اعتماد الاختيار بختم الحب وموافقة عبدالله'],
      ['يا بخت السؤال بإجابتك، ويا بختي أنا بيكي', 'اختيارك ده خلاني أقول لنفسي: البنت دي مفيش منها اتنين', 'الإجابة دي هتفضل فاكراني بابتسامتك'],
      ['آخر سؤال وآخر اختيار، بس الدلع معاكي ملوش آخر', 'اختيارك اتسجل، والابتسامة اللي ظهرت عندي مش داخلة في الحفظ', 'كده خلصنا الأسئلة، بس أنا لسه عندي كلام حلو ليكي']
    ];

    story.questions.forEach((item, index) => {
      const card = el('article', 'question-card');
      card.append(
        el('span', 'question-index', 'QUESTION ' + String(index + 1).padStart(2, '0')),
        el('h3', '', item.question)
      );
      const options = el('div', 'question-options');
      options.setAttribute('role', 'group');
      options.setAttribute('aria-label', item.question);

      const storageKey = 'mygirl-question-' + index;
      let saved = '';
      try { saved = localStorage.getItem(storageKey) || ''; } catch { /* storage may be unavailable */ }

      (Array.isArray(item.options) ? item.options : []).forEach((optionData, optionIndex) => {
        const option = typeof optionData === 'string'
          ? { label: optionData, reply: '' }
          : (optionData || { label: '', reply: '' });
        const label = String(option.label || '');
        if (!label) return;

        const fallbackSet = fallbackReplies[index % fallbackReplies.length];
        const fallbackReply = fallbackSet[optionIndex % fallbackSet.length];
        const replyText = typeof option.reply === 'string' && option.reply.trim()
          ? option.reply.trim()
          : fallbackReply;

        const button = el('button', '', label);
        button.type = 'button';
        button.setAttribute('aria-pressed', saved === label ? 'true' : 'false');
        if (saved === label) button.classList.add('selected');

        button.addEventListener('click', () => {
          // Scope selection to this card only. Never querySelectorAll through $().
          options.querySelectorAll('button').forEach(choice => {
            const selected = choice === button;
            choice.classList.toggle('selected', selected);
            choice.setAttribute('aria-pressed', selected ? 'true' : 'false');
          });

          try { localStorage.setItem(storageKey, label); } catch { /* storage may be unavailable */ }

          // Reuse the exact same bottom toast used by the coupon cards.
          showToast(replyText);
          if (navigator.vibrate) navigator.vibrate(12);
        });
        options.append(button);
      });

      card.append(options);
      holder.append(card);
    });
  }
  function renderStory() {
    if (!story) return;
    $('#hero-subtitle').textContent = story.subheadline;
    renderTimeline();
    renderLetter();
    renderMonths();
    renderVouchers();
    renderQuestions();
    $('#promise-text').textContent = story.promiseText;
    $('#final-note').textContent = story.finalNote;
    renderCapsule();
  }

  function updateElapsed() {
    const parts = splitTime(Date.now() - startAt);
    $('#elapsed-days').textContent = String(parts.days).padStart(3, '0');
    $('#elapsed-hours').textContent = pad(parts.hours);
    $('#elapsed-minutes').textContent = pad(parts.minutes);
    $('#elapsed-seconds').textContent = pad(parts.seconds);
  }

  function renderCapsule() {
    const lock = $('#capsule-lock');
    const message = $('#capsule-message');
    if (Date.now() >= capsuleAt) {
      lock.hidden = true;
      message.hidden = false;
      message.textContent = story.capsule.text;
    } else {
      lock.hidden = false;
      message.hidden = true;
      const remaining = splitTime(capsuleAt - Date.now());
      const count = $('#capsule-count');
      const prefix = document.createElement('span');
      prefix.className = 'capsule-count-prefix';
      prefix.textContent = 'باقي';

      const main = document.createElement('span');
      main.className = 'capsule-count-main';
      const days = document.createElement('b');
      days.textContent = String(remaining.days);
      const dayLabel = document.createElement('small');
      dayLabel.textContent = 'يوم';
      main.append(days, dayLabel);

      const time = document.createElement('span');
      time.className = 'capsule-count-time';
      time.dir = 'ltr';
      time.textContent = `${pad(remaining.hours)}:${pad(remaining.minutes)}:${pad(remaining.seconds)}`;

      count.replaceChildren(prefix, main, time);
    }
  }

  function updateDateCounters() {
    birthdayCountdown($('#salma-birthday'), 5, 26);
    birthdayCountdown($('#abdullah-birthday'), 1, 1);
    birthdayCountdown($('#anniversary'), 12, 26);
  }

  function initMainInteractions() {
    updateElapsed();
    updateDateCounters();
    setInterval(() => {
      updateElapsed();
      updateDateCounters();
      renderCapsule();
    }, 1000);

    reasonDeck = [...jarReasons];
    for (let i = reasonDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [reasonDeck[i], reasonDeck[j]] = [reasonDeck[j], reasonDeck[i]];
    }
    reasonDeckPosition = 0;
    const drawReasonButton = $('#draw-reason');
    drawReasonButton.addEventListener('click', () => {
      // Ignore rapid extra taps while the previous paper slip is still unfolding.
      if (drawReasonButton.disabled || !reasonDeck.length) return;
      drawReasonButton.disabled = true;
      window.setTimeout(() => { drawReasonButton.disabled = false; }, reducedMotion ? 80 : 820);

      if (reasonDeckPosition >= reasonDeck.length) {
        reasonDeck = [...jarReasons];
        for (let i = reasonDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [reasonDeck[i], reasonDeck[j]] = [reasonDeck[j], reasonDeck[i]];
        }
        reasonDeckPosition = 0;
      }

      const jar = $('.jar-illustration');
      const slip = $('#reason-slip');

      // Restart one CSS animation from a clean, invisible folded-paper state.
      jar?.classList.remove('jar-rattling');
      if (jar) void jar.offsetWidth;
      slip.classList.remove('is-unfolded');
      slip.textContent = reasonDeck[reasonDeckPosition++];
      void slip.offsetWidth;
      jar?.classList.add('jar-rattling');

      if (reducedMotion) {
        slip.classList.add('is-unfolded');
      } else {
        requestAnimationFrame(() => slip.classList.add('is-unfolded'));
      }

      if (navigator.vibrate) navigator.vibrate(18);
    });

    const startFeature = (name, initialise) => {
      try { initialise(); }
      catch (error) {
        console.error(`[My Girl] ${name} initialisation failed:`, error);
        showToast(name === 'audio' ? 'مشغل الأغنية محتاج تحديث للصفحة. جرّبي تحديثها.' : 'في جزء صغير محتاج إعادة تحميل الصفحة.');
      }
    };
    // Keep the music player independent from the scratch-card canvas and other features.
    startFeature('scratch-card', initScratchCard);
    startFeature('promise', initPromise);
    startFeature('birthday-wish', initWish);
    startFeature('sharing', initShareLink);
    startFeature('mobile-navigation', initMobileNavigation);
  }

  function initScratchCard() {
    const canvas = $('#scratch-canvas');
    const area = $('#scratch-area');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    scratchContext = context;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const bounds = area.getBoundingClientRect();
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    context.scale(ratio, ratio);
    const width = bounds.width;
    const height = bounds.height;
    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#d7c2ad');
    gradient.addColorStop(.48, '#a88c91');
    gradient.addColorStop(1, '#7d657d');
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(255,239,218,.5)';
    context.lineWidth = 1;
    context.strokeRect(9, 9, width - 18, height - 18);
    context.fillStyle = '#fff0dc';
    context.textAlign = 'center';
    context.font = '600 11px Alexandria, sans-serif';
    context.fillText('اخدشي هنا', width / 2, height / 2 - 3);
    context.font = '18px Georgia, serif';
    context.fillText('✦   ♡   ✦', width / 2, height / 2 + 30);
    let drawing = false;
    let strokes = 0;
    const erase = event => {
      if (!drawing || scratchDone) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      context.globalCompositeOperation = 'destination-out';
      context.beginPath();
      context.arc(x, y, 21, 0, Math.PI * 2);
      context.fill();
      strokes += 1;
      if (strokes % 9 === 0) checkScratchProgress();
    };
    const checkScratchProgress = () => {
      if (scratchDone) return;
      const image = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let transparent = 0;
      let samples = 0;
      for (let index = 3; index < image.length; index += 36) {
        samples += 1;
        if (image[index] < 80) transparent += 1;
      }
      if (transparent / samples > .43) revealScratch();
    };
    canvas.addEventListener('pointerdown', event => {
      if (scratchDone) return;
      drawing = true;
      canvas.setPointerCapture?.(event.pointerId);
      erase(event);
      event.preventDefault();
    });
    canvas.addEventListener('pointermove', erase);
    const stop = () => { drawing = false; checkScratchProgress(); };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('lostpointercapture', stop);
    window.addEventListener('resize', () => {
      if (!scratchDone && area.isConnected) {
        // Rebuild the scratch surface at its new responsive size.
        initScratchCard();
      }
    }, { once: true });
  }

  function revealScratch() {
    if (scratchDone) return;
    scratchDone = true;
    const canvas = $('#scratch-canvas');
    canvas.style.transition = 'opacity .55s ease, transform .55s ease';
    canvas.style.opacity = '0';
    canvas.style.transform = 'scale(1.04)';
    const scratchHint = $('#scratch-hint');
    if (scratchHint) scratchHint.hidden = true;
    $('#scratch-status').textContent = 'اتكشفت المفاجأة… أول سحلب علينا ☕';
    celebrate(75);
    showToast('أول سحلب + شاورما… الوعد وعد ♥');
  }

  function initAudio() {
    const audio = $('#story-audio');
    const toggle = $('#audio-toggle');
    const floating = $('#floating-music');
    const floatingIcon = $('#floating-music-icon');
    const progress = $('#audio-progress');
    const current = $('#audio-current');
    const duration = $('#audio-duration');
    const disc = $('#record-disc');
    const lyricCurrent = $('#lyric-current');
    const lyricNext = $('#lyric-next');
    const lyricProgress = $('#lyric-progress-fill');
    const status = $('#audio-status');
    if (!audio || !toggle || !floating || !progress) {
      console.error('[My Girl] Audio player markup is incomplete.');
      return;
    }
    let bannerTimer = 0;
    let activeLyricIndex = -2;
    let lyricSwapTimer = 0;
    const lyricTimeline = [
      { time: 24, end: 31, text: 'في ليلة دعيت وقولت يارب عوضني بحد امين' },
      { time: 31, end: 38, text: 'يقدر معنى كلمة حب ويسعدني وقولت امين' },
      { time: 38, end: 44, text: 'وبعتك ربنا ليا تبدل كل حزن بفرح' },
      { time: 44, end: 50, text: 'بعتلي امان وحنية وقلب ابيض مالوش في الجرح' },
      { time: 50, end: 59, text: 'وشوفت معاك حياة تانية وحبيت جنبك الدنيا' },
      { time: 59, end: 70, text: 'وبدعي كثير تعيش ليا ويبعد عنا شر العين' },
      { time: 70, end: 79, text: 'وشوفت معاك حياة تانية وحبيت جنبك الدنيا' },
      { time: 79, end: 88, text: 'وبدعي كثير تعيش ليا ويبعد عنا شر العين' },
      { time: 112, end: 119, text: 'انا مبسوطة اني معاك ومين في الدنيا زيك مين' },
      { time: 119, end: 126, text: 'ولو ركزت وانا شايفاك هاتلقي عينيا مبتسمين' },
      { time: 126, end: 131, text: 'كلامك ليا بسرح فيه وزي الطفلة بفرح بيه' },
      { time: 131, end: 139, text: 'مافيش غيرك خطف قلبي وجنبك عشت احلى سنين' },
      { time: 139, end: 148, text: 'وشوفت معاك حياة تانية وحبيت جنبك الدنيا' },
      { time: 148, end: 159, text: 'وبدعي كثير تعيش ليا ويبعد عنا شر العين' },
      { time: 159, end: 168, text: 'وشوفت معاك حياة تانية وحبيت جنبك الدنيا' },
      { time: 168, end: 177, text: 'وبدعي كثير تعيش ليا ويبعد عنا شر العين' },
      { time: 188, end: 197, text: 'وشوفت معاك حياة تانية وحبيت جنبك الدنيا' },
      { time: 197, end: 207, text: 'وبدعي كثير تعيش ليا ويبعد عنا شر العين' }
    ];
    const format = seconds => {
      if (!Number.isFinite(seconds)) return '0:00';
      const safe = Math.max(0, Math.floor(seconds));
      return Math.floor(safe / 60) + ':' + pad(safe % 60);
    };
    const setStatus = message => { if (status) status.textContent = message; };
    const showTrackBanner = () => {
      floating.classList.add('show-banner');
      clearTimeout(bannerTimer);
      bannerTimer = window.setTimeout(() => floating.classList.remove('show-banner'), 3600);
    };
    const updateLyrics = time => {
      if (!lyricCurrent) return;
      // The lyric is active only during its own phrase window. All other
      // intervals are instrumental and use a music mark, never stale words.
      let index = -1;
      for (let i = 0; i < lyricTimeline.length; i++) {
        const line = lyricTimeline[i];
        if (time >= line.time && time < line.end) {
          index = i;
          break;
        }
      }

      if (index !== activeLyricIndex) {
        activeLyricIndex = index;
        clearTimeout(lyricSwapTimer);
        lyricCurrent.classList.remove('is-visible');
        if (lyricProgress) lyricProgress.style.width = '0%';

        lyricSwapTimer = window.setTimeout(() => {
          // Ignore a delayed transition if the user scrubbed to another phrase.
          if (index !== activeLyricIndex) return;

          if (index >= 0) {
            lyricCurrent.textContent = lyricTimeline[index].text;
            lyricCurrent.classList.remove('is-instrumental');
            if (lyricNext) {
              const nextLine = lyricTimeline[index + 1];
              lyricNext.textContent = nextLine
                ? '♫'
                : 'موسيقى فقط';
            }
          } else {
            lyricCurrent.textContent = '♫';
            lyricCurrent.classList.add('is-instrumental');
            if (lyricNext) lyricNext.textContent = 'موسيقى فقط';
          }
          requestAnimationFrame(() => {
            if (index === activeLyricIndex) lyricCurrent.classList.add('is-visible');
          });
        }, reducedMotion ? 0 : 260);
      }

      if (index >= 0 && lyricProgress) {
        const line = lyricTimeline[index];
        const percentage = Math.max(0, Math.min(100,
          ((time - line.time) / Math.max(0.1, line.end - line.time)) * 100
        ));
        lyricProgress.style.width = percentage + '%';
      }
    };
    const updatePlayState = () => {
      const playing = !audio.paused;
      toggle.textContent = playing ? 'Ⅱ' : '▶';
      toggle.setAttribute('aria-label', playing ? 'إيقاف الأغنية' : 'تشغيل الأغنية');
      floating.classList.toggle('is-playing', playing);
      if (floatingIcon) floatingIcon.textContent = playing ? 'Ⅱ' : '♫';
      if (disc) disc.classList.toggle('is-playing', playing);
      if (playing) {
        setStatus('الأغنية شغالة دلوقتي');
        showTrackBanner();
      } else {
        clearTimeout(bannerTimer);
        floating.classList.remove('show-banner');
        setStatus('الأغنية متوقفة');
      }
    };
    const playbackError = error => {
      console.error('[My Girl] Audio playback failed:', error);
      if (error && error.name === 'NotAllowedError') {
        setStatus('اضغطي تشغيل مرة تانية للسماح بالصوت');
        showToast('المتصفح محتاج ضغطة مباشرة على زر التشغيل. جرّبي مرة تانية.');
      } else if (error && error.name === 'NotSupportedError') {
        setStatus('صيغة الأغنية مش مدعومة على الجهاز');
        showToast('الجهاز مش قادر يشغّل ملف الأغنية.');
      } else {
        setStatus('مش قادرين نوصل لملف الأغنية');
        showToast('ملف الأغنية ما اتحمّلاش. راجعي الاتصال وجربي تاني.');
      }
    };
    // Call play() directly from the tap handler to preserve mobile user activation.
    const play = () => {
      if (!audio.paused) {
        audio.pause();
        return;
      }
      if (audioContext && audioGain) {
        if (audioContext.state === 'suspended') audioContext.resume().catch(error => console.warn('[My Girl] AudioContext resume:', error));
        const now = audioContext.currentTime;
        audioGain.gain.cancelScheduledValues(now);
        audioGain.gain.setValueAtTime(1, now);
      }
      setStatus('بنحمّل الأغنية…');
      try {
        const attempt = audio.play();
        if (attempt && typeof attempt.catch === 'function') attempt.catch(playbackError);
      } catch (error) {
        playbackError(error);
      }
    };
    toggle.addEventListener('click', play);
    floating.addEventListener('click', play);
    audio.addEventListener('play', updatePlayState);
    audio.addEventListener('pause', updatePlayState);
    audio.addEventListener('loadedmetadata', () => {
      if (duration) duration.textContent = format(audio.duration);
      setStatus('الأغنية جاهزة للتشغيل');
    });
    audio.addEventListener('canplay', () => setStatus('الأغنية جاهزة للتشغيل'));
    audio.addEventListener('waiting', () => setStatus('بنحمّل باقي الأغنية…'));
    audio.addEventListener('stalled', () => setStatus('الاتصال بالأغنية اتأخر…'));
    audio.addEventListener('error', () => {
      const code = audio.error && audio.error.code;
      const messages = {
        1: 'تحميل الأغنية اتوقف',
        2: 'مشكلة في الاتصال بملف الأغنية',
        3: 'ملف الأغنية مش قادر يتقري',
        4: 'ملف الأغنية مش متاح أو صيغته غير مدعومة'
      };
      setStatus(messages[code] || 'مش قادرين نوصل لملف الأغنية');
      console.error('[My Girl] Audio element error:', { code, source: audio.currentSrc });
    });
    audio.addEventListener('timeupdate', () => {
      if (current) current.textContent = format(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        progress.value = String((audio.currentTime / audio.duration) * 100);
      }
      updateLyrics(audio.currentTime);
    });
    progress.addEventListener('input', () => {
      if (Number.isFinite(audio.duration)) {
        audio.currentTime = (Number(progress.value) / 100) * audio.duration;
        updateLyrics(audio.currentTime);
      }
    });
    audio.addEventListener('ended', () => {
      progress.value = '0';
      updatePlayState();
      updateLyrics(0);
      setStatus('خلصت الأغنية… شغّليها تاني وقت ما تحبي');
    });
    refreshAudioLyrics = () => updateLyrics(audio.currentTime);
    refreshAudioState = () => updatePlayState();
    updateLyrics(0);
    updatePlayState();
    setStatus('الأغنية هتبدأ مع فتح الحكاية');
    audio.preload = 'auto';
    if (audio.networkState === HTMLMediaElement.NETWORK_EMPTY) audio.load();
  }

  function initPromise() {
    const button = $('#promise-button');
    const confirmation = $('#promise-confirmation');
    const text = $('.promise-button-text', button);
    let holdStarted = 0;
    let holdFrame = 0;
    const holdDuration = 2200;
    const complete = (silent = false) => {
      if (button.dataset.complete === 'true') return;
      button.dataset.complete = 'true';
      button.classList.remove('is-holding');
      button.style.setProperty('--hold-progress', '1');
      button.disabled = true;
      text.textContent = 'الوعد اتختم بينا';
      confirmation.hidden = false;
      try { localStorage.setItem('mygirl-promise-sealed', 'yes'); } catch { /* storage may be unavailable */ }
      if (!silent) {
        celebrate(110);
        showToast('اتختم الوعد… والباقي أفعال');
      }
    };
    const update = now => {
      if (!holdStarted || button.dataset.complete === 'true') return;
      const amount = Math.min(1, (now - holdStarted) / holdDuration);
      button.style.setProperty('--hold-progress', String(amount));
      if (amount >= 1) {
        holdFrame = 0;
        complete();
      } else holdFrame = requestAnimationFrame(update);
    };
    const start = event => {
      if (button.disabled || holdStarted) return;
      event.preventDefault();
      holdStarted = performance.now();
      button.classList.add('is-holding');
      button.style.setProperty('--hold-progress', '0');
      holdFrame = requestAnimationFrame(update);
    };
    const cancel = () => {
      if (!holdStarted || button.dataset.complete === 'true') return;
      holdStarted = 0;
      cancelAnimationFrame(holdFrame);
      holdFrame = 0;
      button.classList.remove('is-holding');
      button.style.setProperty('--hold-progress', '0');
    };
    let saved = false;
    try { saved = localStorage.getItem('mygirl-promise-sealed') === 'yes'; } catch { /* storage may be unavailable */ }
    if (saved) complete(true);
    button.addEventListener('pointerdown', start);
    button.addEventListener('pointerup', cancel);
    button.addEventListener('pointerleave', cancel);
    button.addEventListener('pointercancel', cancel);
    button.addEventListener('contextmenu', event => event.preventDefault());
    button.addEventListener('keydown', event => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) start(event);
    });
    button.addEventListener('keyup', cancel);
    button.addEventListener('blur', cancel);
  }

  function initWish() {
    const input = $('#birthday-wish');
    const status = $('#wish-status');
    try {
      const saved = localStorage.getItem('mygirl-birthday-wish');
      if (saved) input.value = saved;
    } catch { /* private browsing may block storage */ }
    $('#save-wish').addEventListener('click', () => {
      const wish = input.value.trim();
      if (!wish) { showToast('اكتبي أمنية صغيرة الأول ♥'); input.focus(); return; }
      try { localStorage.setItem('mygirl-birthday-wish', wish); } catch { /* keep current value in the form */ }
      status.textContent = 'أمنيتك اتحفظت على الجهاز ده. تقدري تنسخيها وتبعتيها لعبدالله.';
      showToast('أمنيتك اتحفظت ♥');
    });
    $('#copy-wish').addEventListener('click', async () => {
      const wish = input.value.trim();
      if (!wish) { showToast('اكتبي أمنيتك الأول ♥'); input.focus(); return; }
      try {
        await navigator.clipboard.writeText(wish);
        showToast('الأمنية اتنسخت… ابعتيها لتوتي ♥');
      } catch {
        input.select();
        showToast('حددي النص وانسخيه من هنا.');
      }
    });
    $('#send-wish').addEventListener('click', () => {
      const wish = input.value.trim();
      if (!wish) { showToast('اكتبي أمنيتك الأول'); input.focus(); return; }
      const message = 'يا عبدالله، دي أمنيتي ليك: ' + wish;
      const url = 'https://wa.me/201004945341?text=' + encodeURIComponent(message);
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }

  function initShareLink() {
    const button = $('#share-link');
    if (!button) return;
    button.addEventListener('click', async () => {
      const url = window.location.origin + window.location.pathname;
      try {
        if (navigator.share) {
          await navigator.share({ title: 'دفترنا — عبدالله وسلمى', text: 'رسالة صغيرة من عبدالله لسلومتي ❤️', url });
          return;
        }
        await navigator.clipboard.writeText(url);
        showToast('الرابط اتنسخ… خليه معاكي ♥');
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        try {
          await navigator.clipboard.writeText(url);
          showToast('الرابط اتنسخ… خليه معاكي ♥');
        } catch {
          showToast('انسخي الرابط من شريط العنوان ♥');
        }
      }
    });
  }

  function initMobileNavigation() {
    const toggle = $('#mobile-menu-toggle');
    const menu = $('#mobile-nav');
    toggle.addEventListener('click', () => {
      menu.hidden = !menu.hidden;
      toggle.textContent = menu.hidden ? '☰' : '×';
    });
    $$('a', menu).forEach(link => link.addEventListener('click', () => {
      menu.hidden = true;
      toggle.textContent = '☰';
    }));
  }

  function initAnimations() {
    if (!window.gsap || reducedMotion) {
      $$('.reveal').forEach(node => node.classList.add('is-visible'));
      return;
    }
    if (window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.from('.site-header', { y: -24, autoAlpha: 0, duration: .8, ease: 'power3.out' });
    window.gsap.from('.hero-content > *', { y: 25, autoAlpha: 0, duration: .85, stagger: .11, delay: .15, ease: 'power3.out' });
    if (window.ScrollTrigger) {
      window.gsap.set('.reveal', { autoAlpha: 0, y: 25 });
      window.ScrollTrigger.batch('.reveal', {
        start: 'top 88%', once: true,
        onEnter: batch => window.gsap.to(batch, { autoAlpha: 1, y: 0, duration: .8, stagger: .1, ease: 'power3.out', clearProps: 'transform' })
      });
      window.ScrollTrigger.refresh();
    }
    window.gsap.to('.hero-moon', { scale: 1.12, opacity: .8, duration: 5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    window.gsap.to('.hero-star', { y: -8, duration: 2.4, stagger: .4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  function initStars() {
    const canvas = $('#stars');
    const context = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    const count = Math.min(95, Math.max(42, Math.floor(window.innerWidth / 13)));
    const stars = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(), radius: Math.random() * 1.25 + .35,
      phase: Math.random() * Math.PI * 2, speed: Math.random() * .35 + .08
    }));
    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    let frame = 0;
    const draw = () => {
      context.clearRect(0, 0, width, height);
      stars.forEach(star => {
        star.phase += .008 * star.speed;
        const alpha = reducedMotion ? .38 : .2 + ((Math.sin(star.phase) + 1) / 2) * .52;
        context.beginPath();
        context.fillStyle = `rgba(255,226,190,${alpha})`;
        context.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
        context.fill();
      });
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };
    draw();
    if (reducedMotion) cancelAnimationFrame(frame);
  }

  function initOpening() {
    const now = new Date();
    const dateLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', weekday: 'long', day: '2-digit', month: 'long' }).format(now).toUpperCase();
    $('#lock-date').textContent = dateLabel;
    const updateClock = () => {
      $('#lock-time').textContent = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
    };
    updateClock();
    setInterval(updateClock, 1000);

    const notification = $('#notification-card');
    const envelopeScene = $('#envelope-scene');
    const passcodeScreen = $('#passcode-screen');
    const showEnvelope = $('#show-envelope');
    const breakSeal = $('#break-seal');

    showEnvelope.addEventListener('click', () => {
      if (!envelopeScene.hidden) return;
      showEnvelope.disabled = true;
      envelopeScene.hidden = false;
      if (window.gsap && !reducedMotion) {
        window.gsap.set(envelopeScene, { autoAlpha: 0, y: 26 });
        window.gsap.timeline({
          onComplete: () => {
            notification.hidden = true;
            envelopeScene.scrollIntoView({ behavior: 'smooth', block: 'center' });
            showEnvelope.disabled = false;
          }
        })
        .to(notification, { autoAlpha: 0, y: -14, scale: .985, duration: .28, ease: 'power2.in' })
        .fromTo(envelopeScene, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: .72, ease: 'power3.out' }, '-=.02')
        .fromTo('.envelope-wrap', { scale: .92, rotation: -2 }, { scale: 1, rotation: 0, duration: .85, ease: 'elastic.out(1, .72)' }, '-=.34');
      } else {
        notification.hidden = true;
        envelopeScene.scrollIntoView({ behavior: 'auto', block: 'center' });
        showEnvelope.disabled = false;
      }
    });

    breakSeal.addEventListener('click', () => {
      const envelope = $('#envelope-wrap');
      if (envelope.dataset.opening === 'true') return;
      envelope.dataset.opening = 'true';
      breakSeal.disabled = true;
      const revealPin = () => {
        envelopeScene.hidden = true;
        passcodeScreen.hidden = false;
        passcodeScreen.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
        if (window.gsap && !reducedMotion) {
          window.gsap.fromTo('.passcode-card', { autoAlpha: 0, y: 22, scale: .97 }, { autoAlpha: 1, y: 0, scale: 1, duration: .72, ease: 'power3.out' });
        }
      };
      envelope.classList.add('is-open');
      if (window.gsap && !reducedMotion) {
        window.gsap.timeline({ onComplete: revealPin })
          .to('.wax-seal', { scale: 1.65, rotation: 18, autoAlpha: 0, duration: .38, ease: 'back.in(1.7)' })
          .to('.envelope-flap', { rotateX: 180, transformOrigin: '50% 0%', duration: .62, ease: 'power3.inOut' }, '-=.04')
          .to('.letter-peek', { y: -104, autoAlpha: 1, duration: .7, ease: 'power3.out' }, '-=.32')
          .to('.envelope-wrap', { scale: .985, duration: .18 }, '-=.12');
      } else {
        revealPin();
      }
    });

    $('#keypad').addEventListener('click', event => {
      const key = event.target.closest('[data-key]');
      if (!key || pinValue.length >= 4) return;
      pinValue += key.dataset.key;
      setPinDots();
      if (pinValue.length === 4) attemptUnlock(pinValue, 'pin');
    });
    $('#delete-key').addEventListener('click', () => { pinValue = pinValue.slice(0, -1); setPinDots(); });
    $('#clear-key').addEventListener('click', clearPin);
    document.addEventListener('keydown', event => {
      if (passcodeScreen.hidden || event.target.matches('input, textarea')) return;
      const key = toEnglishDigits(event.key);
      if (/^[0-9]$/.test(key) && pinValue.length < 4) {
        pinValue += key;
        setPinDots();
        if (pinValue.length === 4) attemptUnlock(pinValue, 'pin');
      } else if (event.key === 'Backspace') {
        pinValue = pinValue.slice(0, -1);
        setPinDots();
      }
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    initAppleEmojiRendering(document.body);
    initStars();
    initAudio();
    initOpening();
  });
})();
