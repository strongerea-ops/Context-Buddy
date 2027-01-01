import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  HAPPY_CAT_POSES,
  HAPPY_IDLE_POSES,
  chooseBalancedActivity,
  classifyRemainingQuota,
  classifyResetCountdown,
  classifyUsage,
  formatResetCountdown,
  getFoodBowlSpriteTier,
  getFoodBowlState,
  getHappyCatState,
  getHappyMotionProfile,
  getReminderPastelTone,
  getRunFrameIntervalMs,
  inferCapacity,
  isInsideSafeStage,
  isValidConversationId,
  parseAgyUsageJson,
  parseTranscriptText,
  readPluginUiLanguage,
  readTailTextBounded,
  resolveUiLanguage,
  stepWrapPosition,
} from './meter_core.mjs';

test('classifyUsage enforces 4-level green/yellow/orange/red scale', () => {
  assert.equal(classifyUsage(449_999, 1_000_000).level, 'green');
  assert.equal(classifyUsage(450_000, 1_000_000).level, 'yellow');
  assert.equal(classifyUsage(450_000, 1_000_000).approachingOrange, true);
  assert.equal(classifyUsage(450_000, 2_000_000).level, 'yellow');
  assert.equal(classifyUsage(90_000, 200_000).level, 'yellow');
  assert.equal(classifyUsage(600_000, 1_000_000).level, 'orange');
  assert.equal(classifyUsage(799_999, 1_000_000).level, 'orange');
  assert.equal(classifyUsage(800_000, 1_000_000).level, 'red');
});

test('inferCapacity detects model capacities and overrides', () => {
  assert.equal(inferCapacity('gemini-4-neon-high'), 1_000_000);
  assert.equal(inferCapacity('claude-sonnet-5-5-medium'), 200_000);
  assert.equal(inferCapacity('auto', 500_000), 500_000);
});

test('isValidConversationId accepts valid ids and rejects dot or traversal', () => {
  assert.equal(isValidConversationId('46a3ec09-25ac-4adb-acb7-a256d435f20b'), true);
  assert.equal(isValidConversationId('conv_01.ok'), true);
  assert.equal(isValidConversationId('.'), false);
  assert.equal(isValidConversationId('..'), false);
  assert.equal(isValidConversationId('a..b'), false);
  assert.equal(isValidConversationId('../secret'), false);
  assert.equal(isValidConversationId(''), false);
  assert.equal(isValidConversationId('dir/file'), false);
});

test('parseTranscriptText computes input + cache_read tokens and history', () => {
  const sample = [
    'bad-line',
    JSON.stringify({ step_index: 1, type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-high', input_tokens: 20_000, cache_read_tokens: 0, output_tokens: 500 }),
    JSON.stringify({ step_index: 5, type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-high', input_tokens: 4_000, cache_read_tokens: 616_000, output_tokens: 700 }),
  ].join('\n');
  const parsed = parseTranscriptText(sample);
  assert.equal(parsed.available, true);
  assert.equal(parsed.usedTokens, 620_000);
  assert.equal(parsed.percent, 62.0);
  assert.equal(parsed.level, 'orange');
  assert.equal(parsed.turnsRecorded, 2);
  assert.equal(parsed.history.length, 2);
});

test('parseAgyUsageJson extracts Gemini and Claude/GPT quota pools and countdowns', () => {
  const now = Date.parse('2026-12-23T14:00:00Z');
  const sample = JSON.stringify({
    command: {
      name: 'usage',
      data: {
        groups: [
          {
            name: 'Gemini Models',
            buckets: [
              { id: 'gemini-weekly', window: 'weekly', remaining_fraction: 0.923, reset_time: '2026-12-30T06:00:00Z' },
              { id: 'gemini-5h', window: '5h', remaining_fraction: 0.18, reset_time: '2026-12-23T15:30:00Z' },
            ],
          },
          {
            name: 'Claude and GPT models',
            buckets: [
              { id: '3p-weekly', window: 'weekly', remaining_fraction: 1 },
              { id: '3p-5h', window: '5h', remaining_fraction: 0.08 },
            ],
          },
        ],
      },
    },
  });
  const parsed = parseAgyUsageJson(sample, now);
  assert.equal(parsed.available, true);
  assert.equal(parsed.groups.length, 2);
  assert.equal(parsed.groups[0].shortName, 'Gemini');
  assert.equal(parsed.groups[0].buckets[0].remainingPct, 92);
  assert.equal(parsed.groups[0].buckets[0].level, 'green');
  assert.equal(parsed.groups[0].buckets[0].resetIn, '6d 16h');
  assert.equal(parsed.groups[0].buckets[0].resetLevel, 'red');
  assert.equal(parsed.groups[0].buckets[1].remainingPct, 18);
  assert.equal(parsed.groups[0].buckets[1].level, 'orange');
  assert.equal(parsed.groups[0].buckets[1].resetIn, '1h 30m');
  assert.equal(parsed.groups[0].buckets[1].resetLevel, 'orange');
  assert.equal(parsed.groups[1].buckets[0].resetLevel, 'green');
  assert.equal(parsed.groups[1].buckets[1].level, 'red');
  assert.equal(parsed.groups[1].buckets[1].resetLevel, 'green');
  assert.equal(classifyRemainingQuota(35), 'yellow');
  assert.equal(formatResetCountdown('2026-12-23T14:45:00Z', now), '45m');
});

test('classifyResetCountdown colors wait time independently of quota (<25% green, 25-50% orange, >50% red)', () => {
  const now = Date.parse('2026-12-23T14:00:00Z');
  assert.equal(classifyResetCountdown('', '5h', now).level, 'green');
  assert.equal(classifyResetCountdown('2026-12-23T14:48:00Z', '5h', now).level, 'green');
  assert.equal(classifyResetCountdown('2026-12-23T15:47:00Z', '5h', now).level, 'orange');
  assert.equal(classifyResetCountdown('2026-12-23T17:10:00Z', '5h', now).level, 'red');
  assert.equal(classifyResetCountdown('2026-12-24T04:00:00Z', 'weekly', now).level, 'green');
  assert.equal(classifyResetCountdown('2026-12-25T18:00:00Z', 'weekly', now).level, 'orange');
  assert.equal(classifyResetCountdown('2026-12-28T08:00:00Z', 'weekly', now).level, 'red');
});

test('parseTranscriptText produces 5-category breakdown summing to usedTokens and resets on CHECKPOINT', () => {
  const lines = [
    JSON.stringify({ step_index: 0, type: 'USER_INPUT', content: 'Hello '.repeat(50) }),
    JSON.stringify({ step_index: 1, type: 'SYSTEM_MESSAGE', content: 'SessionStart hook notice' }),
    JSON.stringify({
      step_index: 2,
      type: 'PLANNER_RESPONSE',
      model: 'gemini-4-neon-high',
      input_tokens: 24_000,
      cache_read_tokens: 0,
      output_tokens: 400,
      thinking: 'Plan '.repeat(200),
      content: 'Checking files '.repeat(80),
      tool_calls: [
        { name: 'read_file', args: { Path: 'a.js' } },
        { name: 'invoke_subagent', args: { TypeName: 'research', Prompt: 'Check docs' } },
      ],
    }),
    JSON.stringify({ step_index: 3, type: 'GENERIC', content: 'file content '.repeat(400) }),
    JSON.stringify({ step_index: 4, type: 'GENERIC', content: 'subagent launched '.repeat(120) }),
    JSON.stringify({ step_index: 5, type: 'SYSTEM_MESSAGE', content: '[Message] timestamp=2026-12-31T00:00:00Z sender=sub-123 result=' + 'x'.repeat(800) }),
    JSON.stringify({ step_index: 6, type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-high', input_tokens: 2_000, cache_read_tokens: 38_000, output_tokens: 200, content: 'Done!' }),
  ].join('\n');
  const parsed = parseTranscriptText(lines);
  assert.equal(parsed.available, true);
  assert.equal(parsed.usedTokens, 40_000);
  const b = parsed.breakdown;
  assert.equal(b.conversation + b.tools + b.subagents + b.thinking + b.system, 40_000);
  assert.ok(b.conversation > 0);
  assert.ok(b.tools > 0);
  assert.ok(b.subagents > 0);
  assert.ok(b.thinking > 0);
  assert.ok(b.system > 0);

  const afterCompaction = [
    lines,
    JSON.stringify({ step_index: 7, type: 'CHECKPOINT', content: '# Resuming from a compaction\nSummary...' }),
    JSON.stringify({ step_index: 8, type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-high', input_tokens: 22_000, cache_read_tokens: 0, output_tokens: 100, content: 'Resumed' }),
  ].join('\n');
  const compacted = parseTranscriptText(afterCompaction);
  assert.equal(compacted.usedTokens, 22_000);
  assert.equal(compacted.breakdown.tools, 0);
  assert.equal(compacted.breakdown.subagents, 0);
  assert.equal(compacted.breakdown.conversation + compacted.breakdown.tools + compacted.breakdown.subagents + compacted.breakdown.thinking + compacted.breakdown.system, 22_000);
});

test('resolveUiLanguage and readPluginUiLanguage select Thai only for Thai and English otherwise', () => {
  assert.equal(resolveUiLanguage('Thai'), 'th');
  assert.equal(resolveUiLanguage('ภาษาไทย'), 'th');
  assert.equal(resolveUiLanguage('th'), 'th');
  assert.equal(resolveUiLanguage('TH-th'), 'th');
  assert.equal(resolveUiLanguage('English'), 'en');
  assert.equal(resolveUiLanguage('Japanese'), 'en');
  assert.equal(resolveUiLanguage(''), 'en');
  assert.equal(resolveUiLanguage('{{CHAT_AND_ARTIFACTS_LANGUAGE}}'), 'en');

  const usage = classifyUsage(460_000, 1_000_000);
  assert.equal(usage.labelEn, 'Warning');
  assert.equal(usage.labelTh, 'เตือน');
  assert.ok(usage.adviceEn.includes('450K/45%'));

  const dir = mkdtempSync(join(tmpdir(), 'cm-lang-'));
  try {
    assert.equal(readPluginUiLanguage(dir), 'en');
    writeFileSync(join(dir, 'ui_config.json'), JSON.stringify({ language: 'Thai' }), 'utf-8');
    assert.equal(readPluginUiLanguage(dir), 'th');
    writeFileSync(join(dir, 'ui_config.json'), JSON.stringify({ language: 'Japanese' }), 'utf-8');
    assert.equal(readPluginUiLanguage(dir), 'en');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('readTailTextBounded reads only bounded tail bytes of large transcripts', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cm-tail-'));
  try {
    const file = join(dir, 'transcript.jsonl');
    const filler = JSON.stringify({ step_index: 1, type: 'GENERIC', content: 'x'.repeat(2048) });
    const latest = JSON.stringify({ step_index: 99, type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-high', input_tokens: 5000, cache_read_tokens: 455000, output_tokens: 200 });
    const big = `${Array(200).fill(filler).join('\n')}\n${latest}\n`;
    writeFileSync(file, big, 'utf-8');
    const tail = readTailTextBounded(file, Buffer.byteLength(big, 'utf-8'), 65536);
    assert.equal(tail.truncatedHead, true);
    const parsed = parseTranscriptText(tail.text);
    assert.equal(parsed.available, true);
    assert.equal(parsed.usedTokens, 460000);
    assert.equal(parsed.level, 'yellow');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('inferCapacity supports context_capacity.json and CONTEXT_METER_CAPACITY_MAP', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cm-cap-'));
  const prevMap = process.env.CONTEXT_METER_CAPACITY_MAP;
  try {
    const ckDir = join(dir, '.agents', 'ck');
    mkdirSync(ckDir, { recursive: true });
    writeFileSync(join(ckDir, 'context_capacity.json'), JSON.stringify({ 'claude-opus-5': 1_000_000 }), 'utf-8');
    delete process.env.CONTEXT_METER_CAPACITY_MAP;
    assert.equal(inferCapacity('claude-opus-5-high', null, { repoRoot: dir }), 1_000_000);

    process.env.CONTEXT_METER_CAPACITY_MAP = JSON.stringify({ 'claude-opus-5-high': 2_000_000 });
    assert.equal(inferCapacity('claude-opus-5-high', null, { repoRoot: dir }), 2_000_000);
  } finally {
    if (prevMap === undefined) delete process.env.CONTEXT_METER_CAPACITY_MAP;
    else process.env.CONTEXT_METER_CAPACITY_MAP = prevMap;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('parseTranscriptText ignores input_tokens on non-PLANNER_RESPONSE records', () => {
  const lines = [
    JSON.stringify({ step_index: 1, type: 'PLANNER_RESPONSE', model: 'gemini-4-neon-high', input_tokens: 10000, cache_read_tokens: 20000, output_tokens: 100 }),
    JSON.stringify({ step_index: 2, type: 'GENERIC', model: 'gemini-4-neon-high', input_tokens: 999999, cache_read_tokens: 0, output_tokens: 0 }),
  ].join('\n');
  const parsed = parseTranscriptText(lines);
  assert.equal(parsed.available, true);
  assert.equal(parsed.usedTokens, 30000);
  assert.equal(parsed.turnsRecorded, 1);
});

test('getHappyCatState maps all 11 tabby poses across 10% bands with increasing scale', () => {
  assert.equal(HAPPY_CAT_POSES.length, 11);
  assert.deepEqual(HAPPY_IDLE_POSES, ['idle_tail', 'idle_sleep']);

  const idle1 = getHappyCatState(0, 'idle_tail');
  const idle2 = getHappyCatState(9.9, 'idle_sleep');
  assert.equal(idle1.id, 'idle_tail');
  assert.equal(idle2.id, 'idle_sleep');
  assert.equal(idle1.isIdle, true);
  assert.equal(idle2.isIdle, true);
  assert.equal(idle1.scale, 0.68);
  assert.equal(idle2.scale, 0.68);

  const expectedByBand = [
    [10, 'curious_ear'],
    [25, 'stretching'],
    [35, 'grooming'],
    [45, 'playful_paw'],
    [55, 'loaf_chubby'],
    [65, 'eating_snack'],
    [75, 'heavy_panting'],
    [85, 'dizzy_overfull'],
    [95, 'mega_chonk_alarm'],
    [100, 'mega_chonk_alarm'],
  ];

  let prevScale = idle1.scale;
  for (const [pct, expectedId] of expectedByBand) {
    const state = getHappyCatState(pct, 'idle_sleep');
    assert.equal(state.id, expectedId);
    assert.equal(state.isIdle, false);
    if (pct < 100) {
      assert.ok(state.scale > prevScale, `Expected scale at ${pct}% (${state.scale}) > ${prevScale}`);
      prevScale = state.scale;
    }
  }

  const fallbackIdle = getHappyCatState(-5, 'unknown_pose');
  assert.equal(fallbackIdle.id, 'idle_tail');
  assert.equal(fallbackIdle.percent, 0);
});

test('getFoodBowlState scales cat food fill smoothly from 100% brimming to 0% empty', () => {
  const empty = getFoodBowlState(0);
  assert.equal(empty.isEmpty, true);
  assert.equal(empty.isBrimming, false);
  assert.equal(empty.visibleKibbleCount, 0);
  assert.equal(empty.moundHeight, 0);
  assert.equal(empty.level, 'red');

  const low = getFoodBowlState(15);
  assert.equal(low.isEmpty, false);
  assert.equal(low.level, 'orange');
  assert.ok(low.visibleKibbleCount > 0 && low.visibleKibbleCount < 10);

  const mid = getFoodBowlState(48);
  assert.equal(mid.level, 'green');
  assert.ok(mid.moundHeight > low.moundHeight);
  assert.ok(mid.visibleKibbleCount > low.visibleKibbleCount);

  const full = getFoodBowlState(100);
  assert.equal(full.isBrimming, true);
  assert.equal(full.visibleKibbleCount, 24);
  assert.equal(full.moundHeight, 18);
  assert.equal(full.level, 'green');

  assert.equal(getFoodBowlState(150).percent, 100);
  assert.equal(getFoodBowlState(-20).percent, 0);
  assert.equal(getFoodBowlSpriteTier(0), 0);
  assert.equal(getFoodBowlSpriteTier(15), 20);
  assert.equal(getFoodBowlSpriteTier(48), 40);
  assert.equal(getFoodBowlSpriteTier(65), 60);
  assert.equal(getFoodBowlSpriteTier(85), 80);
  assert.equal(getFoodBowlSpriteTier(95), 100);
  assert.equal(full.spriteTier, 100);
  assert.equal(empty.spriteTier, 0);
});

test('getHappyMotionProfile slows Happy down as context usage increases', () => {
  const lively = getHappyMotionProfile(15);
  const chubby = getHappyMotionProfile(55);
  const heavy = getHappyMotionProfile(78);
  const mega = getHappyMotionProfile(95);
  assert.equal(lively.band, 'lively');
  assert.equal(chubby.band, 'chubby');
  assert.equal(heavy.band, 'heavy');
  assert.equal(mega.band, 'mega_chonk');
  assert.ok(lively.runSpeed > chubby.runSpeed);
  assert.ok(chubby.runSpeed > heavy.runSpeed);
  assert.ok(heavy.runSpeed > mega.runSpeed);

  assert.equal(getRunFrameIntervalMs(15, 'run'), 85);
  assert.equal(getRunFrameIntervalMs(15, 'walk'), 140);
  assert.ok(getRunFrameIntervalMs(55, 'run') > getRunFrameIntervalMs(15, 'run'));
  assert.ok(getRunFrameIntervalMs(95, 'walk') > getRunFrameIntervalMs(75, 'walk'));
});

test('stepWrapPosition wraps smoothly off-screen to opposite side and isInsideSafeStage guards stopping', () => {
  const rightStep = stepWrapPosition(290, 1, 100, 0.2, 300, 124, 6);
  assert.equal(rightStep.wrapped, true);
  assert.equal(rightStep.x, -130);

  const leftStep = stepWrapPosition(-125, -1, 100, 0.1, 300, 124, 6);
  assert.equal(leftStep.wrapped, true);
  assert.equal(leftStep.x, 306);

  const normalStep = stepWrapPosition(100, 1, 50, 0.1, 300, 124, 6);
  assert.equal(normalStep.wrapped, false);
  assert.equal(normalStep.x, 105);

  assert.equal(isInsideSafeStage(80, 300, 124, 6), true);
  assert.equal(isInsideSafeStage(-40, 300, 124, 6), false);
  assert.equal(isInsideSafeStage(220, 300, 124, 6), false);
});

test('getReminderPastelTone maps context alert levels to 3 pastel tones (green/orange/red)', () => {
  assert.equal(getReminderPastelTone('green'), 'green');
  assert.equal(getReminderPastelTone('yellow'), 'orange');
  assert.equal(getReminderPastelTone('orange'), 'orange');
  assert.equal(getReminderPastelTone('red'), 'red');
  assert.equal(getReminderPastelTone(''), 'green');
});

test('chooseBalancedActivity keeps running and sleeping roughly balanced', () => {
  assert.equal(chooseBalancedActivity('run', 8000, 1000, 40, 0.2), 'sleep');
  assert.equal(chooseBalancedActivity('pose', 6000, 2000, 40, 0.5), 'sleep');
  const wakeFromSleep = chooseBalancedActivity('sleep', 2000, 9000, 20, 0.5);
  assert.ok(wakeFromSleep === 'run' || wakeFromSleep === 'walk');
  const afterPoseLowRun = chooseBalancedActivity('pose', 1000, 7000, 20, 0.2);
  assert.ok(afterPoseLowRun === 'run' || afterPoseLowRun === 'walk');
});
