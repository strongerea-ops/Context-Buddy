(() => {
  const POLL_MS = 1500;
  const HIDDEN_POLL_MS = 15000;
  const QUOTA_POLL_MS = 60000;
  const VIEW_MODE_KEY = 'contextBuddy.viewMode';
  const SOUND_KEY = 'contextBuddy.sound';
  const MOTION_KEY = 'contextBuddy.motion';
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  const CATEGORY_KEYS = [
    { key: 'conversation', color: 'var(--cat-conv)' },
    { key: 'tools', color: 'var(--cat-tools)' },
    { key: 'subagents', color: 'var(--cat-sub)' },
    { key: 'thinking', color: 'var(--cat-think)' },
    { key: 'system', color: 'var(--cat-sys)', fullRow: true },
  ];

  const HAPPY_POSES = [
    { id: 'idle_tail', scale: 0.68, isIdle: true, labelEn: 'Tail Swish', labelTh: 'นั่งแกว่งหาง' },
    { id: 'idle_sleep', scale: 0.68, isIdle: true, labelEn: 'Sleeping Zzz', labelTh: 'นอนหลับ Zzz' },
    { id: 'curious_ear', scale: 0.73, isIdle: false, labelEn: 'Curious Ears', labelTh: 'หูกระดิกสงสัย' },
    { id: 'stretching', scale: 0.78, isIdle: false, labelEn: 'Big Stretch', labelTh: 'บิดขี้เกียจยืดตัว' },
    { id: 'grooming', scale: 0.83, isIdle: false, labelEn: 'Grooming Paw', labelTh: 'เลียอุ้งเท้าล้างหน้า' },
    { id: 'playful_paw', scale: 0.88, isIdle: false, labelEn: 'Playful Paws', labelTh: 'ตะปบเล่นคึกคัก' },
    { id: 'loaf_chubby', scale: 0.93, isIdle: false, labelEn: 'Chubby Loaf', labelTh: 'นั่งท่าขนมปัง' },
    { id: 'eating_snack', scale: 0.98, isIdle: false, labelEn: 'Snacking Hard', labelTh: 'งับขนมกินจุ' },
    { id: 'heavy_panting', scale: 1.04, isIdle: false, labelEn: 'Full & Panting', labelTh: 'ท้องป่องนั่งหอบ' },
    { id: 'dizzy_overfull', scale: 1.10, isIdle: false, labelEn: 'Overfull Dizzy', labelTh: 'อิ่มจัดมึนหัว' },
    { id: 'mega_chonk_alarm', scale: 1.16, isIdle: false, labelEn: 'Mega Chonk Alarm', labelTh: 'พุงกางสุดขีด!' },
  ];

  const RUN_FRAMES = ['happy_run_1', 'happy_run_2', 'happy_run_3', 'happy_run_4', 'happy_run_5', 'happy_run_6'];
  const MEOW_FRAMES = ['happy_meow_1', 'happy_meow_2', 'happy_meow_3'];
  const MOVER_WIDTH = 168;
  const WRAP_MARGIN = 6;
  const VIEW_MODES = ['happy', 'ring', 'reminder'];

  const SPRITE_HEIGHT_PX = {
    happy_idle_tail: 103,
    happy_idle_sleep: 78,
    happy_curious_ear: 103,
    happy_stretching: 103,
    happy_grooming: 103,
    happy_playful_paw: 103,
    happy_loaf_chubby: 92,
    happy_eating_snack: 103,
    happy_heavy_panting: 103,
    happy_dizzy_overfull: 103,
    happy_mega_chonk_alarm: 103,
    happy_meow_1: 103,
    happy_meow_2: 103,
    happy_meow_3: 103,
    happy_pet: 103,
    happy_hop: 103,
    happy_run_1: 100,
    happy_run_2: 100,
    happy_run_3: 100,
    happy_run_4: 100,
    happy_run_5: 100,
    happy_run_6: 100,
  };

  const LEVEL_RANK = { green: 0, yellow: 1, orange: 2, red: 3 };

  const I18N = {
    th: {
      viewHappyBtn: 'Happy 🐱',
      viewRingBtn: 'วงแหวน ⭕',
      viewReminderBtn: 'เตือนสี 🔔',
      viewHappyTitle: 'โหมดปัจจุบัน: Happy ปกติ (คลิกเพื่อสลับเป็นโหมดวงแหวน)',
      viewRingTitle: 'โหมดปัจจุบัน: วงแหวนบริบทและโควตา (คลิกเพื่อสลับเป็นโหมดเตือนสีพาสเทล)',
      viewReminderTitle: 'โหมดปัจจุบัน: เตือนสีพาสเทล 3 ระดับในกรอบแมว (คลิกเพื่อกลับเป็นโหมด Happy ปกติ)',
      soundOnTitle: 'เสียงร้องเหมียว: เปิดอยู่ (คลิกเพื่อปิดเสียง)',
      soundOffTitle: 'เสียงร้องเหมียว: ปิดอยู่ (คลิกเพื่อเปิดและลองฟังเสียงเหมียว)',
      motionOnTitle: 'วิ่งเล่นอิสระ: เปิดอยู่ (คลิกเพื่อพักการวิ่ง)',
      motionOffTitle: 'วิ่งเล่นอิสระ: พักอยู่ (คลิกเพื่อให้ Happy ออกวิ่ง)',
      happyWalk: 'เดินเล่น',
      happyRun: 'วิ่งเล่น!',
      happyMeow: 'ร้องเหมียว~',
      happyPet: 'ฟินจัง ♥',
      happyHop: 'กระโดด!',
      meows: ['เหมียว~', 'แง้ว~ ♪', 'เหมียว!', 'ครืด~ ♥'],
      alertMeow: 'เหมียว! อิ่มแล้ว!',
      happyTapTip: 'คลิกที่ Happy เพื่อลูบหัว ฟังเสียงเหมียว และชวนวิ่งเล่น',
      happyScaleFmt: (lbl, sc) => `${lbl} • ${sc.toFixed(2)}x`,
      idleBadge: 'ว่าง',
      waiting: 'รอข้อมูล...',
      ctxSecTitle: 'Context Buddy • Happy',
      quotaSecTitle: 'โควตาคงเหลือ',
      quotaLoading: 'กำลังโหลด...',
      quotaRefreshing: 'กำลังรีเฟรช...',
      quotaRemaining: 'คงเหลือ',
      quotaUnavailable: 'ไม่พร้อมใช้งาน',
      quotaUnavailableReason: 'ยังไม่มีข้อมูลโควตา',
      quotaFull: 'เต็ม',
      refreshQuotaTitle: 'รีเฟรชข้อมูลโควตา',
      liveLabel: 'สด',
      retryLabel: 'ลองใหม่',
      categories: {
        conversation: { label: 'สนทนา', tip: 'ข้อความจากผู้ใช้และคำตอบของ AI' },
        tools: { label: 'เครื่องมือ', tip: 'การเรียกเครื่องมือ (อ่าน/แก้ไฟล์/รันคำสั่ง) และผลลัพธ์' },
        subagents: { label: 'ซับเอเจนต์', tip: 'การสั่งงานและรายงานกลับจาก Sub-agent / Swarm' },
        thinking: { label: 'การคิด AI', tip: 'กระบวนการคิดวิเคราะห์ภายใน (Thinking) ของโมเดล' },
        system: { label: 'ฐานระบบและกฎ', tip: 'System Prompt, กฎ AGENTS.md, สกิล, สกีมาเครื่องมือ, Hooks และสรุป /compact' },
      },
      quotaTip: (name, win, pct, resetIn, ratioPct) => {
        const wait = resetIn
          ? ` (รีเซ็ตใน ${resetIn}${typeof ratioPct === 'number' ? `, ${ratioPct}% ของรอบ` : ''})`
          : '';
        return `${name} ${win}: อาหารเหลือ ${pct}%${wait}`;
      },
    },
    en: {
      viewHappyBtn: 'Happy 🐱',
      viewRingBtn: 'Ring ⭕',
      viewReminderBtn: 'Reminder 🔔',
      viewHappyTitle: 'Current view: Happy standard (click to switch to Ring mode)',
      viewRingTitle: 'Current view: Classic Rings (click to switch to pastel Reminder mode)',
      viewReminderTitle: 'Current view: 3-level pastel Reminder cat frame (click to switch back to Happy)',
      soundOnTitle: 'Meow sound: ON (click to mute)',
      soundOffTitle: 'Meow sound: OFF (click to enable and hear Happy meow)',
      motionOnTitle: 'Free running: ON (click to pause movement)',
      motionOffTitle: 'Free running: PAUSED (click to let Happy run)',
      happyWalk: 'Strolling',
      happyRun: 'Zoomies!',
      happyMeow: 'Meowing~',
      happyPet: 'Purring ♥',
      happyHop: 'Hop!',
      meows: ['Meow~', 'Mew~ ♪', 'Mrrrow!', 'Purr~ ♥'],
      alertMeow: 'Meow! Getting full!',
      happyTapTip: 'Click Happy to pet, meow, and trigger zoomies',
      happyScaleFmt: (lbl, sc) => `${lbl} • ${sc.toFixed(2)}x`,
      idleBadge: 'Idle',
      waiting: 'Waiting...',
      ctxSecTitle: 'Context Buddy • Happy',
      quotaSecTitle: 'Quota Usage',
      quotaLoading: 'Loading...',
      quotaRefreshing: 'Refreshing...',
      quotaRemaining: 'Remaining',
      quotaUnavailable: 'Unavailable',
      quotaUnavailableReason: 'Quota data unavailable',
      quotaFull: 'Full',
      refreshQuotaTitle: 'Refresh Quota',
      liveLabel: 'Live',
      retryLabel: 'Retry',
      categories: {
        conversation: { label: 'Conversation', tip: 'User prompts and assistant replies' },
        tools: { label: 'Tool Calls', tip: 'Tool invocations (file reads/edits, commands) and outputs' },
        subagents: { label: 'Sub-agents', tip: 'Sub-agent and Swarm delegations and reports' },
        thinking: { label: 'AI Thinking', tip: 'Internal model reasoning and thinking tokens' },
        system: { label: 'System & Rules', tip: 'System prompt, AGENTS.md rules, skills, tool schemas, hooks, and /compact summaries' },
      },
      quotaTip: (name, win, pct, resetIn, ratioPct) => {
        const wait = resetIn
          ? ` (resets in ${resetIn}${typeof ratioPct === 'number' ? `, ${ratioPct}% of window` : ''})`
          : '';
        return `${name} ${win}: ${pct}% food left${wait}`;
      },
    },
  };

  let etag = '';
  let ctxTimer = null;
  let quotaTimer = null;
  let bubbleTimer = null;
  let lastContextData = null;
  let lastQuotaData = null;
  let lastLevel = 'green';
  let uiLang = 'en';
  let viewMode = 'happy';
  let soundEnabled = true;
  let motionEnabled = true;
  let idlePose = Math.random() < 0.5 ? 'idle_tail' : 'idle_sleep';
  let spriteMap = {};
  let spriteNodes = {};
  let spritePoolReady = false;
  let customSounds = {};
  let audioCtx = null;
  let audioUnlocked = false;
  let currentSpriteKey = '';
  let currentAnimClass = '';
  let currentAlarmState = false;
  let currentInstantSwap = false;
  let cachedStageW = 280;

  const runner = {
    x: 70,
    dir: 1,
    speed: 48,
    activity: 'run',
    stateEndsAt: performance.now() + 4200,
    lastTs: performance.now(),
    frameIdx: 0,
    meowIdx: 0,
    lastFrameAt: performance.now(),
    idleAlt: false,
    lastIdleFlipAt: performance.now(),
    runTimeMs: 0,
    sleepTimeMs: 0,
    rafId: 0,
    initializedX: false,
  };

  try {
    const savedView = localStorage.getItem(VIEW_MODE_KEY);
    if (VIEW_MODES.includes(savedView)) viewMode = savedView;
    const savedSound = localStorage.getItem(SOUND_KEY);
    if (savedSound === 'off') soundEnabled = false;
    const savedMotion = localStorage.getItem(MOTION_KEY);
    if (savedMotion === 'off') motionEnabled = false;
  } catch (err) {
    console.warn('[context-buddy] Failed to read preferences from localStorage:', err);
  }

  const currentConv = () => window.sidecar?.conversationId || params.get('conversationId') || '';
  const langPack = () => I18N[uiLang] || I18N.en;

  function ensureAudioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    audioUnlocked = true;
    return audioCtx;
  }

  function playSynthMeow(kind = 'meow') {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.01;

    if (kind === 'purr') {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(28, now);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(24, now);
      lfoGain.gain.setValueAtTime(0.06, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.68);
      lfo.stop(now + 0.68);
      return;
    }

    const triggerNote = (startOffset, fStart, fPeak, fEnd, dur, vol) => {
      const t0 = now + startOffset;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const f1 = ctx.createBiquadFilter();
      const f2 = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(fStart, t0);
      osc1.frequency.exponentialRampToValueAtTime(fPeak, t0 + dur * 0.34);
      osc1.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);

      osc2.frequency.setValueAtTime(fStart * 1.006, t0);
      osc2.frequency.exponentialRampToValueAtTime(fPeak * 1.006, t0 + dur * 0.34);
      osc2.frequency.exponentialRampToValueAtTime(fEnd * 0.996, t0 + dur);

      f1.type = 'bandpass';
      f1.Q.setValueAtTime(3.2, t0);
      f1.frequency.setValueAtTime(950, t0);
      f1.frequency.exponentialRampToValueAtTime(1950, t0 + dur * 0.35);
      f1.frequency.exponentialRampToValueAtTime(880, t0 + dur);

      f2.type = 'lowpass';
      f2.frequency.setValueAtTime(2900, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + dur * 0.16);
      gain.gain.linearRampToValueAtTime(vol * 0.82, t0 + dur * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      osc1.connect(f1);
      osc2.connect(f1);
      f1.connect(f2);
      f2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(t0);
      osc2.start(t0);
      osc1.stop(t0 + dur + 0.03);
      osc2.stop(t0 + dur + 0.03);
    };

    if (kind === 'alert') {
      triggerNote(0, 560, 960, 620, 0.24, 0.18);
      triggerNote(0.28, 600, 1080, 540, 0.34, 0.2);
    } else if (kind === 'chirp') {
      triggerNote(0, 640, 1180, 860, 0.22, 0.16);
    } else {
      triggerNote(0, 520, 920, 490, 0.42, 0.18);
    }
  }

  function playCatSound(kind = 'meow', forceGesture = false) {
    if (!soundEnabled) return;
    if (!forceGesture && !audioUnlocked) return;
    const customKey = kind === 'alert'
      ? (customSounds.meow_alert ? 'meow_alert' : 'meow')
      : kind === 'purr'
        ? (customSounds.purr ? 'purr' : '')
        : (customSounds.meow ? 'meow' : '');

    if (customKey && customSounds[customKey]) {
      try {
        const el = new Audio(customSounds[customKey]);
        el.volume = 0.72;
        el.play().catch(() => playSynthMeow(kind));
        audioUnlocked = true;
        return;
      } catch {
        // Fall back to built-in Web Audio meow
      }
    }
    playSynthMeow(kind);
  }

  function showSpeechBubble(text, durationMs = 1700) {
    const el = $('happyBubble');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, durationMs);
  }

  function applyUiLanguage(nextLang) {
    const norm = nextLang === 'th' ? 'th' : 'en';
    const changed = norm !== uiLang;
    uiLang = norm;
    document.documentElement.lang = uiLang;
    updateControlButtons();
    if (changed) {
      if (lastQuotaData) renderQuota(lastQuotaData);
      syncHappyVisual();
    }
  }

  const isCatView = () => viewMode === 'happy' || viewMode === 'reminder';

  function getReminderPastelTone(level) {
    const norm = String(level || 'green').trim().toLowerCase();
    if (norm === 'red') return 'red';
    if (norm === 'orange' || norm === 'yellow') return 'orange';
    return 'green';
  }

  function updateControlButtons() {
    const t = langPack();
    const viewBtn = $('viewModeBtn');
    const soundBtn = $('soundBtn');
    const motionBtn = $('motionBtn');
    const happyStage = $('happyStage');
    const ringSvg = $('ctxRingSvg');
    const catActive = isCatView();

    document.documentElement.dataset.motion = motionEnabled ? 'on' : 'off';

    if (viewBtn) {
      if (viewMode === 'reminder') {
        viewBtn.textContent = t.viewReminderBtn;
        viewBtn.title = t.viewReminderTitle;
      } else if (viewMode === 'ring') {
        viewBtn.textContent = t.viewRingBtn;
        viewBtn.title = t.viewRingTitle;
      } else {
        viewBtn.textContent = t.viewHappyBtn;
        viewBtn.title = t.viewHappyTitle;
      }
    }
    if (soundBtn) {
      soundBtn.textContent = soundEnabled ? '🔊' : '🔇';
      soundBtn.title = soundEnabled ? t.soundOnTitle : t.soundOffTitle;
      soundBtn.classList.toggle('muted-off', !soundEnabled);
    }
    if (motionBtn) {
      motionBtn.textContent = motionEnabled ? '🏃' : '⏸';
      motionBtn.title = motionEnabled ? t.motionOnTitle : t.motionOffTitle;
      motionBtn.classList.toggle('muted-off', !motionEnabled);
    }
    if ($('ctxSecTitle')) $('ctxSecTitle').textContent = t.ctxSecTitle;
    if ($('quotaSecTitle')) $('quotaSecTitle').textContent = t.quotaSecTitle;
    if ($('refreshQuota')) $('refreshQuota').title = t.refreshQuotaTitle;
    if (happyStage) {
      happyStage.classList.toggle('hidden', !catActive);
      if (viewMode !== 'reminder') {
        happyStage.classList.remove('reminder-green', 'reminder-orange', 'reminder-red');
      }
    }
    if (ringSvg) ringSvg.classList.toggle('hidden', catActive);

    if (catActive) startRunnerLoop();
    else stopRunnerLoop();
  }

  function resolveHappyPose(pct, available) {
    const clamped = available ? Math.max(0, Math.min(100, Number(pct) || 0)) : 0;
    if (!available || clamped < 10) {
      return HAPPY_POSES.find((p) => p.id === idlePose) || HAPPY_POSES[0];
    }
    const stageIdx = Math.min(9, Math.floor(clamped / 10));
    return HAPPY_POSES[stageIdx + 1];
  }

  function getMotionProfile(pct) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    if (p >= 90) return { walkSpeed: 12, runSpeed: 20, runChance: 0.08 };
    if (p >= 70) return { walkSpeed: 22, runSpeed: 38, runChance: 0.18 };
    if (p >= 40) return { walkSpeed: 34, runSpeed: 64, runChance: 0.34 };
    return { walkSpeed: 48, runSpeed: 96, runChance: 0.52 };
  }

  function getRunFrameIntervalMs(pct, activity) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const isRun = activity === 'run';
    if (p >= 90) return isRun ? 165 : 235;
    if (p >= 70) return isRun ? 130 : 195;
    if (p >= 40) return isRun ? 105 : 165;
    return isRun ? 85 : 140;
  }

  function getFoodBowlSpriteTier(pct) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    if (p <= 0) return 0;
    if (p <= 25) return 20;
    if (p <= 50) return 40;
    if (p <= 70) return 60;
    if (p <= 90) return 80;
    return 100;
  }

  function fallbackResetLevel(resetTimeIso, windowName) {
    if (!resetTimeIso || typeof resetTimeIso !== 'string') return 'green';
    const ts = Date.parse(resetTimeIso);
    if (!Number.isFinite(ts)) return 'green';
    const remainMin = Math.max(0, Math.round((ts - Date.now()) / 60000));
    if (remainMin <= 0) return 'green';
    const w = String(windowName || '').trim().toLowerCase();
    const totalMin = w === '5h' ? 300 : w === 'weekly' ? 10080 : 1440;
    const ratioPct = (remainMin / totalMin) * 100;
    if (ratioPct < 25) return 'green';
    if (ratioPct <= 50) return 'orange';
    return 'red';
  }

  function fmtTokens(n) {
    const v = Number(n) || 0;
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
    return String(v);
  }

  function setLevelClasses(el, level) {
    if (!el) return;
    el.classList.remove('level-green', 'level-yellow', 'level-orange', 'level-red');
    el.classList.add(`level-${level}`);
  }

  function levelColor(level) {
    const map = { green: 'var(--c-green)', yellow: 'var(--c-yellow)', orange: 'var(--c-orange)', red: 'var(--c-red)' };
    return map[level] || map.green;
  }

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function selectActiveSpriteKey(pose, isMoving) {
    if (isMoving) {
      return RUN_FRAMES[runner.frameIdx % RUN_FRAMES.length];
    }
    if (runner.activity === 'sleep') return 'happy_idle_sleep';
    if (runner.activity === 'meow') return MEOW_FRAMES[runner.meowIdx % MEOW_FRAMES.length];
    if (runner.activity === 'pet') return 'happy_pet';
    if (runner.activity === 'hop') return 'happy_hop';
    return `happy_${pose.id}`;
  }

  function selectAnimClass(poseId, isMoving) {
    if (!motionEnabled) return '';
    if (isMoving) return '';
    if (runner.activity === 'sleep') return 'anim-sleep-life';
    if (runner.activity === 'hop') return 'anim-hop-life';
    if (runner.activity === 'meow') return 'anim-meow-life';
    if (runner.activity === 'pet') return 'anim-pet-life';
    if (poseId === 'idle_sleep') return 'anim-sleep-life';
    if (poseId === 'idle_tail') return 'anim-idle-life';
    if (poseId === 'curious_ear') return 'anim-curious-life';
    if (poseId === 'stretching') return 'anim-stretch-life';
    if (poseId === 'grooming') return 'anim-groom-life';
    if (poseId === 'playful_paw') return 'anim-play-life';
    if (poseId === 'loaf_chubby') return 'anim-loaf';
    if (poseId === 'eating_snack') return 'anim-eat-life';
    if (poseId === 'heavy_panting') return 'anim-pant';
    if (poseId === 'dizzy_overfull') return 'anim-dizzy-life';
    if (poseId === 'mega_chonk_alarm') return 'anim-chonk';
    return 'anim-idle-life';
  }

  function updateStageWidth() {
    const stage = $('happyStage');
    if (stage && stage.clientWidth > 0) {
      cachedStageW = stage.clientWidth;
    }
  }

  function isInsideSafeStage(x, stageW, spriteW, pad = 6) {
    const maxX = stageW - spriteW - pad;
    if (maxX < pad) {
      const center = (stageW - spriteW) / 2;
      return Math.abs(x - center) <= 24;
    }
    return x >= pad && x <= maxX;
  }

  async function buildPredecodedSpritePool(sprites) {
    const mount = $('happyMount');
    if (!mount) return;
    const happyKeys = Object.keys(sprites).filter((k) => k.startsWith('happy_'));
    const wrap = document.createElement('div');
    wrap.className = 'happy-sprite-wrap';
    const fx = document.createElement('div');
    fx.className = 'happy-pose-fx';

    const nodes = {};
    const decodeJobs = [];
    for (const key of happyKeys) {
      const img = document.createElement('img');
      img.className = 'happy-sprite-layer';
      img.alt = 'Happy';
      img.draggable = false;
      img.style.height = `${SPRITE_HEIGHT_PX[key] || 103}px`;
      img.src = sprites[key];
      nodes[key] = img;
      fx.appendChild(img);
      if (typeof img.decode === 'function') {
        decodeJobs.push(img.decode().catch(() => {}));
      }
    }

    const alarmTag = document.createElement('span');
    alarmTag.className = 'happy-alarm-tag hidden';
    alarmTag.textContent = '/handoff';
    wrap.appendChild(fx);
    wrap.appendChild(alarmTag);

    await Promise.all(decodeJobs);
    mount.innerHTML = '';
    mount.appendChild(wrap);
    spriteNodes = nodes;
    spritePoolReady = true;
    currentSpriteKey = '';
    currentAnimClass = '';
    currentAlarmState = false;
    currentInstantSwap = false;
  }

  function updateSpriteElement(spriteKey, animCls, showAlarm, instantSwap) {
    if (!spritePoolReady || !spriteNodes[spriteKey]) return;
    const mount = $('happyMount');
    if (!mount) return;
    const wrap = mount.querySelector('.happy-sprite-wrap');
    const fx = wrap ? wrap.querySelector('.happy-pose-fx') : null;
    if (!wrap || !fx) return;

    if (currentInstantSwap !== instantSwap) {
      wrap.classList.toggle('instant-swap', instantSwap);
      currentInstantSwap = instantSwap;
    }

    if (currentSpriteKey !== spriteKey) {
      if (currentSpriteKey && spriteNodes[currentSpriteKey]) {
        spriteNodes[currentSpriteKey].classList.remove('active');
      }
      spriteNodes[spriteKey].classList.add('active');
      currentSpriteKey = spriteKey;
    }

    if (currentAnimClass !== animCls) {
      fx.className = animCls ? `happy-pose-fx ${animCls}` : 'happy-pose-fx';
      currentAnimClass = animCls;
    }

    if (currentAlarmState !== showAlarm) {
      wrap.classList.toggle('pose-alarm', showAlarm);
      const tag = wrap.querySelector('.happy-alarm-tag');
      if (tag) tag.classList.toggle('hidden', !showAlarm);
      currentAlarmState = showAlarm;
    }
  }

  function syncHappyVisual() {
    const available = Boolean(lastContextData?.available);
    const pct = available ? Math.max(0, Math.min(100, Number(lastContextData.percent) || 0)) : 0;
    const level = available ? (lastContextData.level || 'green') : 'green';
    const pose = resolveHappyPose(pct, available);
    const t = langPack();
    const isTh = uiLang === 'th';
    const poseLabel = isTh ? pose.labelTh : pose.labelEn;

    const scaler = $('happyScaler');
    const flip = $('happyFlip');
    const pctBadge = $('happyPctBadge');
    const zzzEl = $('happyZzz');
    const stage = $('happyStage');

    if (scaler) scaler.style.transform = `scale(${pose.scale})`;
    const isMoving = motionEnabled && (runner.activity === 'walk' || runner.activity === 'run');
    const mirrorIdleLook = !isMoving && runner.activity === 'pose' && pose.id === 'idle_tail' && runner.idleAlt;
    if (flip) flip.style.transform = (isMoving && runner.dir < 0) || mirrorIdleLook ? 'scaleX(-1)' : 'scaleX(1)';

    const isSleeping = !isMoving && (runner.activity === 'sleep' || (runner.activity === 'pose' && pose.id === 'idle_sleep'));
    if (zzzEl) zzzEl.classList.toggle('hidden', !isSleeping);

    const spriteKey = selectActiveSpriteKey(pose, isMoving);
    if (spriteMap[spriteKey]) {
      const animCls = selectAnimClass(pose.id, isMoving);
      const showAlarm = !isMoving && runner.activity === 'pose' && pose.id === 'mega_chonk_alarm';
      const prevWasRun = currentSpriteKey.startsWith('happy_run_');
      const nextIsRun = spriteKey.startsWith('happy_run_');
      updateSpriteElement(spriteKey, animCls, showAlarm, prevWasRun && nextIsRun);
    }

    if (pctBadge) {
      pctBadge.textContent = available ? `${pct.toFixed(1)}%` : '--%';
      setLevelClasses(pctBadge, level);
    }
    if (stage) {
      stage.title = `${poseLabel} (${pose.scale.toFixed(2)}x) — ${t.happyTapTip}`;
      stage.classList.remove('reminder-green', 'reminder-orange', 'reminder-red');
      if (viewMode === 'reminder') {
        stage.classList.add(`reminder-${getReminderPastelTone(level)}`);
      }
    }
  }

  function chooseBalancedActivity(currentActivity, runTimeMs, sleepTimeMs, pct) {
    const r = Math.random();
    const profile = getMotionProfile(pct);
    const diff = runTimeMs - sleepTimeMs;
    const wasMoving = currentActivity === 'run' || currentActivity === 'walk';

    if (currentActivity === 'sleep') {
      if (r < 0.28) return 'pose';
      return r < 0.28 + profile.runChance * 0.7 ? 'run' : 'walk';
    }
    if (currentActivity === 'pet' || currentActivity === 'meow' || currentActivity === 'hop') {
      if (diff > 1500) return 'sleep';
      return r < profile.runChance + 0.2 ? 'run' : 'walk';
    }
    if (currentActivity === 'pose') {
      if (diff > 1200) return 'sleep';
      if (diff < -1200) return r < profile.runChance ? 'run' : 'walk';
      if (r < 0.42) return 'sleep';
      if (r < 0.56) return 'meow';
      if (r < 0.64) return 'hop';
      return r < 0.64 + profile.runChance * 0.5 ? 'run' : 'walk';
    }
    if (wasMoving) {
      if (diff > 1200) return r < 0.72 ? 'sleep' : 'pose';
      if (r < 0.42) return 'sleep';
      if (r < 0.74) return 'pose';
      if (r < 0.86) return 'meow';
      return r < 0.93 ? 'run' : 'walk';
    }
    return diff > 1200 ? 'sleep' : 'walk';
  }

  function pickNextActivity(now, pct, canStopSafely) {
    const t = langPack();
    const wasMoving = runner.activity === 'run' || runner.activity === 'walk';
    if (wasMoving && !canStopSafely) {
      runner.stateEndsAt = now + 700;
      return;
    }

    const next = chooseBalancedActivity(runner.activity, runner.runTimeMs, runner.sleepTimeMs, pct);
    runner.activity = next;

    if (next === 'sleep') {
      runner.stateEndsAt = now + 4600 + Math.random() * 2400;
    } else if (next === 'run' || next === 'walk') {
      if (Math.random() < 0.42) runner.dir = -runner.dir;
      runner.stateEndsAt = now + 4200 + Math.random() * 2200;
    } else if (next === 'pose') {
      if (pct < 10) idlePose = 'idle_tail';
      runner.stateEndsAt = now + 3400 + Math.random() * 2000;
    } else if (next === 'meow') {
      runner.meowIdx = Math.floor(Math.random() * MEOW_FRAMES.length);
      runner.stateEndsAt = now + 1500;
      showSpeechBubble(t.meows[Math.floor(Math.random() * t.meows.length)], 1500);
      playCatSound(runner.meowIdx === 2 ? 'purr' : runner.meowIdx === 1 ? 'chirp' : 'meow', false);
    } else if (next === 'hop') {
      runner.stateEndsAt = now + 1000;
    } else {
      runner.stateEndsAt = now + 2600;
    }
  }

  function stepRunner(now) {
    if (document.hidden || !isCatView()) {
      runner.rafId = 0;
      return;
    }
    const mover = $('happyMover');
    if (mover) {
      const stageW = cachedStageW || 280;
      if (!runner.initializedX) {
        runner.x = Math.round((stageW - MOVER_WIDTH) / 2);
        runner.initializedX = true;
      }

      const dt = Math.min(0.05, Math.max(0, (now - runner.lastTs) / 1000));
      runner.lastTs = now;
      const pct = lastContextData?.available ? Number(lastContextData.percent || 0) : 0;

      if (motionEnabled) {
        const dtMs = dt * 1000;
        if (runner.activity === 'run' || runner.activity === 'walk') {
          runner.runTimeMs += dtMs;
        } else if (runner.activity === 'sleep' || (runner.activity === 'pose' && pct < 10 && idlePose === 'idle_sleep')) {
          runner.sleepTimeMs += dtMs;
        }

        const safeInside = isInsideSafeStage(runner.x, stageW, MOVER_WIDTH, 6);
        if (now >= runner.stateEndsAt) {
          pickNextActivity(now, pct, safeInside);
        }
        const profile = getMotionProfile(pct);
        const isMoving = runner.activity === 'walk' || runner.activity === 'run';
        const targetSpeed = isMoving ? (runner.activity === 'run' ? profile.runSpeed : profile.walkSpeed) : 0;
        const ease = 1 - Math.exp(-8 * dt);
        runner.speed += (targetSpeed - runner.speed) * ease;
        if (!isMoving && runner.speed < 0.8) runner.speed = 0;

        if (runner.speed > 0.2) {
          runner.x += runner.dir * runner.speed * dt;
          if (runner.dir > 0 && runner.x > stageW + WRAP_MARGIN) {
            runner.x = -MOVER_WIDTH - WRAP_MARGIN;
          } else if (runner.dir < 0 && runner.x < -MOVER_WIDTH - WRAP_MARGIN) {
            runner.x = stageW + WRAP_MARGIN;
          }
        }

        if (isMoving) {
          const frameMs = getRunFrameIntervalMs(pct, runner.activity);
          if (now - runner.lastFrameAt >= frameMs) {
            runner.frameIdx = (runner.frameIdx + 1) % RUN_FRAMES.length;
            runner.lastFrameAt = now;
          }
        } else {
          const altInterval = runner.activity === 'meow' ? 650 : 1200;
          if (now - runner.lastIdleFlipAt >= altInterval) {
            runner.idleAlt = !runner.idleAlt;
            runner.lastIdleFlipAt = now;
          }
        }
      } else {
        runner.activity = 'pose';
        runner.speed = 0;
        runner.x = Math.round((stageW - MOVER_WIDTH) / 2);
      }

      mover.style.transform = `translate3d(${runner.x.toFixed(1)}px, 0, 0)`;
      syncHappyVisual();
    }
    runner.rafId = requestAnimationFrame(stepRunner);
  }

  function startRunnerLoop() {
    if (runner.rafId || document.hidden || !isCatView()) return;
    runner.lastTs = performance.now();
    runner.rafId = requestAnimationFrame(stepRunner);
  }

  function stopRunnerLoop() {
    if (runner.rafId) {
      cancelAnimationFrame(runner.rafId);
      runner.rafId = 0;
    }
  }

  function tickCoords(cx, cy, rInner, rOuter, pct) {
    const rad = ((pct / 100) * 360 - 90) * (Math.PI / 180);
    return {
      x1: (cx + rInner * Math.cos(rad)).toFixed(2),
      y1: (cy + rInner * Math.sin(rad)).toFixed(2),
      x2: (cx + rOuter * Math.cos(rad)).toFixed(2),
      y2: (cy + rOuter * Math.sin(rad)).toFixed(2),
    };
  }

  function renderContextPie(pct, level, available, breakdown) {
    const svg = $('ctxRingSvg');
    if (!svg) return;
    const r = 46;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const color = levelColor(level);

    let arcs = '';
    const bdTotal = breakdown && Number(breakdown.total) > 0 ? Number(breakdown.total) : 0;
    if (available && bdTotal > 0) {
      let offset = 0;
      for (const cat of CATEGORY_KEYS) {
        const val = Math.max(0, Number(breakdown[cat.key]) || 0);
        if (val <= 0) continue;
        const dash = ((val / bdTotal) * (clamped / 100)) * c;
        const gap = Math.max(0, c - dash);
        arcs += `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${cat.color}" stroke-width="11"
          stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          stroke-linecap="butt"
          transform="rotate(-90 60 60)"/>`;
        offset += dash;
      }
    } else {
      const dash = available ? (clamped / 100) * c : 0;
      arcs = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${color}" stroke-width="11"
        stroke-dasharray="${dash.toFixed(2)} ${c.toFixed(2)}"
        stroke-linecap="${clamped >= 99.5 ? 'butt' : 'round'}"
        transform="rotate(-90 60 60)"/>`;
    }

    const ticks = [
      { pct: 45, col: 'var(--c-yellow)' },
      { pct: 60, col: 'var(--c-orange)' },
      { pct: 80, col: 'var(--c-red)' },
    ].map((t) => {
      const p = tickCoords(60, 60, r - 8, r + 8, t.pct);
      return `<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${t.col}" stroke-width="2" stroke-linecap="round" opacity="0.9"/>`;
    }).join('');

    const pctLabel = available ? `${clamped.toFixed(1)}%` : '--%';
    svg.innerHTML = `
      <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--cm-track)" stroke-width="11"/>
      ${arcs}
      ${ticks}
      <text x="60" y="57" text-anchor="middle" fill="var(--cm-fg)" font-size="18" font-weight="700" font-family="var(--cm-font)">${pctLabel}</text>
      <text x="60" y="73" text-anchor="middle" fill="var(--cm-muted)" font-size="10" font-family="var(--cm-font)">used</text>
    `;
  }

  function renderBreakdown(breakdown, available) {
    const bar = $('bdBar');
    const legend = $('bdLegend');
    if (!bar || !legend) return;
    const t = langPack();
    const total = available && breakdown ? Number(breakdown.total) || 0 : 0;

    if (!available || total <= 0) {
      bar.innerHTML = '';
      legend.innerHTML = CATEGORY_KEYS.map((cat) => {
        const meta = t.categories[cat.key];
        const cls = ['bd-item', 'zero', cat.fullRow ? 'full-row' : ''].filter(Boolean).join(' ');
        return `
          <div class="${cls}" title="${escHtml(meta.label)} — ${escHtml(meta.tip)}">
            <span class="bd-name"><span class="bd-dot" style="background:${cat.color}"></span><span class="bd-name-lbl">${escHtml(meta.label)}</span></span>
            <span class="bd-val">--</span>
          </div>
        `;
      }).join('');
      return;
    }

    bar.innerHTML = CATEGORY_KEYS.map((cat) => {
      const val = Math.max(0, Number(breakdown[cat.key]) || 0);
      if (val <= 0) return '';
      const meta = t.categories[cat.key];
      const pct = (val / total) * 100;
      return `<div style="width:${pct.toFixed(2)}%;background:${cat.color}" title="${escHtml(meta.label)}: ${fmtTokens(val)} (${pct.toFixed(1)}%) — ${escHtml(meta.tip)}"></div>`;
    }).join('');

    legend.innerHTML = CATEGORY_KEYS.map((cat) => {
      const val = Math.max(0, Number(breakdown[cat.key]) || 0);
      const meta = t.categories[cat.key];
      const pct = Math.round((val / total) * 100);
      const cls = ['bd-item', val === 0 ? 'zero' : '', cat.fullRow ? 'full-row' : ''].filter(Boolean).join(' ');
      return `
        <div class="${cls}" title="${escHtml(meta.label)}: ${val.toLocaleString()} tokens (${pct}%) — ${escHtml(meta.tip)}">
          <span class="bd-name"><span class="bd-dot" style="background:${cat.color}"></span><span class="bd-name-lbl">${escHtml(meta.label)}</span></span>
          <span class="bd-val">${fmtTokens(val)}<span class="bd-pct">${pct}%</span></span>
        </div>
      `;
    }).join('');
  }

  function renderQuotaPieSvg(pct, level) {
    const r = 24;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const dash = (clamped / 100) * c;
    const color = levelColor(level);
    return `
      <svg class="q-pie-svg" viewBox="0 0 60 60" aria-label="${clamped}% left">
        <circle cx="30" cy="30" r="${r}" fill="none" stroke="var(--cm-track)" stroke-width="6.5"/>
        <circle cx="30" cy="30" r="${r}" fill="none" stroke="${color}" stroke-width="6.5"
          stroke-dasharray="${dash.toFixed(2)} ${c.toFixed(2)}"
          stroke-linecap="${clamped >= 99.5 ? 'butt' : 'round'}"
          transform="rotate(-90 30 30)"/>
        <text x="30" y="34.5" text-anchor="middle" fill="var(--cm-fg)" font-size="13.5" font-weight="700" font-family="var(--cm-font)">${clamped}%</text>
      </svg>
    `;
  }

  function renderQuotaBowl(pct, level) {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const safeLvl = level === 'red' || level === 'orange' || level === 'yellow' ? level : 'green';
    const tier = getFoodBowlSpriteTier(clamped);
    const spriteSrc = spriteMap[`bowl_${tier}`];
    if (spriteSrc) {
      return `
        <div class="q-bowl-wrap" aria-label="${clamped}% food remaining">
          <img class="q-bowl-img" src="${spriteSrc}" alt="${clamped}% food bowl" draggable="false"/>
        </div>
      `;
    }
    return renderQuotaPieSvg(clamped, safeLvl);
  }

  function renderContext(d) {
    const prevRank = LEVEL_RANK[lastLevel] ?? 0;
    lastContextData = d;
    if (d.uiLanguage) applyUiLanguage(d.uiLanguage);
    const t = langPack();
    $('convInfo').textContent = d.conversationId ? `Conv: ${d.conversationId.slice(0, 8)}` : 'Conv: --';
    if (!d.available) {
      lastLevel = 'green';
      $('tokText').textContent = t.waiting;
      $('badge').textContent = t.idleBadge;
      $('badge').title = '';
      setLevelClasses($('dot'), 'green');
      setLevelClasses($('badge'), 'green');
      $('barRole').setAttribute('aria-valuenow', '0');
      $('statInput').textContent = '--';
      $('statCache').textContent = '--';
      $('statOutput').textContent = '--';
      $('statModel').textContent = '--';
      syncHappyVisual();
      renderContextPie(0, 'green', false, null);
      renderBreakdown(null, false);
      return;
    }

    const lvl = d.level || 'green';
    const nextRank = LEVEL_RANK[lvl] ?? 0;
    if (nextRank > prevRank && nextRank >= 1 && isCatView()) {
      runner.activity = 'meow';
      runner.stateEndsAt = performance.now() + 2000;
      showSpeechBubble(t.alertMeow, 2200);
      playCatSound('alert', false);
    }
    lastLevel = lvl;

    const pct = Number(d.percent || 0);
    const isTh = uiLang === 'th';
    $('tokText').textContent = `${fmtTokens(d.usedTokens)} / ${fmtTokens(d.capacity)} tokens`;
    $('tokText').title = `${Number(d.usedTokens).toLocaleString()} / ${Number(d.capacity).toLocaleString()} tokens`;
    $('badge').textContent = isTh ? (d.labelTh || lvl) : (d.labelEn || d.label || lvl);
    $('badge').title = isTh ? (d.adviceTh || d.label || '') : (d.adviceEn || d.label || '');
    setLevelClasses($('dot'), lvl);
    setLevelClasses($('badge'), lvl);

    $('barRole').setAttribute('aria-valuenow', String(pct));
    $('statInput').textContent = fmtTokens(d.inputTokens);
    $('statCache').textContent = fmtTokens(d.cacheReadTokens);
    $('statOutput').textContent = fmtTokens(d.outputTokens);
    $('statModel').textContent = d.model || 'auto';
    $('statModel').title = d.model || 'auto';
    syncHappyVisual();
    renderContextPie(pct, lvl, true, d.breakdown || null);
    renderBreakdown(d.breakdown || null, true);
  }

  function renderQuota(q) {
    lastQuotaData = q;
    const list = $('quotaList');
    const t = langPack();
    if (q.loading && !q.available) {
      $('quotaStatus').textContent = t.quotaLoading;
      return;
    }
    if (!q.available || !Array.isArray(q.groups) || q.groups.length === 0) {
      $('quotaStatus').textContent = t.quotaUnavailable;
      list.innerHTML = `<div class="muted">${escHtml(q.reason || t.quotaUnavailableReason)}</div>`;
      return;
    }
    $('quotaStatus').textContent = q.refreshing ? t.quotaRefreshing : t.quotaRemaining;
    list.innerHTML = q.groups.map((g) => {
      const buckets = g.buckets || [];
      const hdrCols = buckets.map((b, idx) => {
        if (idx === 0) {
          return `
            <div class="q-group-col first">
              <span class="q-group-name">${escHtml(g.shortName || g.name)}</span>
              <span class="q-col-win">${escHtml(b.windowLabel)}</span>
            </div>
          `;
        }
        return `
          <div class="q-group-col">
            <span class="q-col-win">${escHtml(b.windowLabel)}</span>
          </div>
        `;
      }).join('');
      const items = buckets.map((b) => {
        const pct = Math.max(0, Math.min(100, Number(b.remainingPct) || 0));
        const lvl = b.level || 'green';
        const safeLvl = lvl === 'red' || lvl === 'orange' || lvl === 'yellow' ? lvl : 'green';
        const rst = b.resetIn ? escHtml(b.resetIn) : escHtml(t.quotaFull);
        const waitLvl = b.resetLevel || fallbackResetLevel(b.resetTime, b.window || b.windowLabel);
        const safeWaitLvl = waitLvl === 'red' || waitLvl === 'orange' ? waitLvl : 'green';
        const tip = t.quotaTip(g.name, b.windowLabel, pct, b.resetIn, b.resetRatioPct);
        const isBowl = isCatView() && Boolean(spriteMap[`bowl_${getFoodBowlSpriteTier(pct)}`]);
        const graphic = isBowl ? renderQuotaBowl(pct, safeLvl) : renderQuotaPieSvg(pct, safeLvl);
        const footer = isBowl
          ? `<div class="q-pie-footer"><span class="q-bowl-pct-pill level-${safeLvl}">${pct}%</span><span class="q-pie-reset wait-${safeWaitLvl}">${rst}</span></div>`
          : `<div class="q-pie-footer"><span class="q-pie-reset wait-${safeWaitLvl}">${rst}</span></div>`;
        return `
          <div class="q-pie-item" title="${escHtml(tip)}">
            ${graphic}
            ${footer}
          </div>
        `;
      }).join('');
      return `
        <div class="q-group">
          <div class="q-group-hdr">${hdrCols}</div>
          <div class="q-pies">${items}</div>
        </div>
      `;
    }).join('');
  }

  async function pollContext() {
    try {
      const q = new URLSearchParams();
      const conv = currentConv();
      if (conv) q.set('conversationId', conv);
      const cap = $('capSelect').value;
      if (cap) q.set('capacity', cap);
      if (etag) q.set('etag', etag);
      const res = await fetch(`/api/context?${q.toString()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.etag) etag = data.etag;
      if (data.uiLanguage) applyUiLanguage(data.uiLanguage);
      if (!data.unchanged) renderContext(data);
      const t = langPack();
      $('pollInfo').textContent = `${t.liveLabel} • ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
      $('pollInfo').textContent = langPack().retryLabel;
    } finally {
      clearTimeout(ctxTimer);
      ctxTimer = setTimeout(pollContext, document.hidden ? HIDDEN_POLL_MS : POLL_MS);
    }
  }

  async function pollQuota(force = false) {
    try {
      const url = force ? '/api/quota?force=1' : '/api/quota';
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      renderQuota(data);
      clearTimeout(quotaTimer);
      quotaTimer = setTimeout(() => pollQuota(false), data.loading || data.refreshing ? 1200 : QUOTA_POLL_MS);
    } catch {
      renderQuota({ available: false, reason: 'Restart Antigravity once to enable /api/quota' });
      clearTimeout(quotaTimer);
      quotaTimer = setTimeout(() => pollQuota(false), 15000);
    }
  }

  function interactWithHappy() {
    const now = performance.now();
    const t = langPack();
    const roll = Math.random();
    if (roll < 0.55) {
      runner.activity = 'meow';
      runner.meowIdx = Math.floor(Math.random() * MEOW_FRAMES.length);
      runner.stateEndsAt = now + 1500;
      showSpeechBubble(t.meows[Math.floor(Math.random() * t.meows.length)], 1600);
      playCatSound(runner.meowIdx === 2 ? 'purr' : runner.meowIdx === 1 ? 'chirp' : 'meow', true);
    } else if (roll < 0.82) {
      runner.activity = 'pet';
      runner.stateEndsAt = now + 1700;
      showSpeechBubble(t.happyPet, 1600);
      playCatSound('purr', true);
    } else {
      runner.activity = 'hop';
      runner.stateEndsAt = now + 900;
      showSpeechBubble(t.meows[0], 1200);
      playCatSound('chirp', true);
    }
    syncHappyVisual();
  }

  async function loadAssets() {
    try {
      const [spRes, sndRes] = await Promise.all([
        fetch('/api/sprites', { cache: 'no-store' }),
        fetch('/api/sounds', { cache: 'no-store' }).catch(() => null),
      ]);
      if (spRes && spRes.ok) {
        const data = await spRes.json();
        if (data && data.available && data.sprites && typeof data.sprites === 'object') {
          spriteMap = data.sprites;
          await buildPredecodedSpritePool(spriteMap);
          syncHappyVisual();
          if (lastQuotaData) renderQuota(lastQuotaData);
        }
      }
      if (sndRes && sndRes.ok) {
        const sdata = await sndRes.json();
        if (sdata && sdata.available && sdata.sounds && typeof sdata.sounds === 'object') {
          customSounds = sdata.sounds;
        }
      }
    } catch {
      // Keep fallback UI cleanly if asset endpoint unavailable
    }
  }

  $('capSelect').addEventListener('change', () => { etag = ''; pollContext(); });
  $('refreshQuota').addEventListener('click', () => pollQuota(true));

  if ($('soundBtn')) {
    $('soundBtn').addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      try {
        localStorage.setItem(SOUND_KEY, soundEnabled ? 'on' : 'off');
      } catch (err) {
        console.warn('[context-buddy] Failed to persist sound setting:', err);
      }
      updateControlButtons();
      if (soundEnabled) {
        const t = langPack();
        runner.activity = 'meow';
        runner.stateEndsAt = performance.now() + 1400;
        showSpeechBubble(t.meows[0], 1400);
        playCatSound('meow', true);
        syncHappyVisual();
      }
    });
  }

  if ($('motionBtn')) {
    $('motionBtn').addEventListener('click', () => {
      motionEnabled = !motionEnabled;
      try {
        localStorage.setItem(MOTION_KEY, motionEnabled ? 'on' : 'off');
      } catch (err) {
        console.warn('[context-buddy] Failed to persist motion setting:', err);
      }
      if (motionEnabled) {
        runner.activity = 'run';
        runner.stateEndsAt = performance.now() + 2600;
      } else {
        runner.activity = 'pose';
      }
      updateControlButtons();
      syncHappyVisual();
    });
  }

  if ($('viewModeBtn')) {
    $('viewModeBtn').addEventListener('click', () => {
      const idx = VIEW_MODES.indexOf(viewMode);
      viewMode = VIEW_MODES[(idx + 1) % VIEW_MODES.length];
      try {
        localStorage.setItem(VIEW_MODE_KEY, viewMode);
      } catch (err) {
        console.warn('[context-buddy] Failed to persist view mode to localStorage:', err);
      }
      updateControlButtons();
      syncHappyVisual();
      if (lastContextData) renderContext(lastContextData);
      if (lastQuotaData) renderQuota(lastQuotaData);
    });
  }

  if ($('happyStage')) {
    updateStageWidth();
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(updateStageWidth).observe($('happyStage'));
    }
    window.addEventListener('resize', updateStageWidth);
    $('happyStage').addEventListener('click', interactWithHappy);
    $('happyStage').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        interactWithHappy();
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopRunnerLoop();
    } else {
      startRunnerLoop();
      pollContext();
      pollQuota(false);
    }
  });

  updateControlButtons();
  syncHappyVisual();
  renderContextPie(0, 'green', false, null);
  renderBreakdown(null, false);
  loadAssets();
  pollContext();
  pollQuota(false);
})();
