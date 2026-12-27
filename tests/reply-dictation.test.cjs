const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('./helpers/load-typescript.cjs');

function setup({ ready = true, held = false, broken = false, delayed = false } = {}) {
  const timers = new Map(), bridges = [], models = [], events = [];
  const globals = {
    global: { isAndroid: true },
    setTimeout(fn, delay) { timers.set(delay, fn); return delay; },
    clearTimeout(id) { timers.delete(id); },
  };
  class Mic {
    constructor() {
      bridges.push(this);
      this.done = new Promise(resolve => this.complete = resolve);
      this.stops = 0;
    }
    onStatus(fn) { this.status = fn; return () => this.status = () => {}; }
    onTranscript(fn) { this.transcript = fn; return () => this.transcript = () => {}; }
    nativeCompletion() { return this.done; }
    startPushToTalk(options) {
      if (broken) throw Error('no device');
      this.options = options;
      if (!delayed) this.status({ status: 'Listening...', listening: true });
    }
    stopPushToTalk() { this.stops++; return this.done; }
    stop() { this.stops++; }
  }
  const mocks = {
    './asr-model': { isAsrModelReady(id) { models.push(id); return ready; } },
    './voice-control': { FaceclawVoiceControlBridge: Mic, voiceControlBridge: { isCaptureHeld: () => held } },
  };
  const load = loader(globals, mocks);
  const { ReplyDictation } = load('app/native/reply-dictation.ts');
  const { voiceActivity } = load('app/ui/shell/voice-activity.ts');
  const dictation = new ReplyDictation();
  const start = (provider = 'onboard') => dictation.start({
    provider, communicator: 'G2', openAiApiKey: 'sentinel', sonioxApiKey: 'sentinel',
    elevenLabsApiKey: 'sentinel', whisperServerUrl: 'sentinel', captureInfo: 'sentinel',
    replay: { path: 'sentinel' }, endpointing: true,
  }, e => events.push([e.kind, e.text]));
  return { start, dictation, timers, bridges, models, events, voiceActivity };
}

for (const [provider, id, name] of [['onboard','moonshine','Moonshine'], ['onboard-whisper','whisper-base-en','Whisper']]) {
  test(name + ' isolates live audio and waits for teardown after the final', async () => {
    const s = setup();
    const mic = s.start(provider);
    assert.deepEqual(s.models, [id]);
    const b = s.bridges[0];
    assert.equal(b.options.communicator, 'G2');
    assert.equal(b.options.provider, provider);
    assert.doesNotMatch(JSON.stringify(b.options), /sentinel/);
    assert.equal(b.options.endpointing, undefined);
    assert.equal(s.voiceActivity.isActive(), true);
    assert.equal(s.start(), 'Microphone busy');
    b.transcript({ text: 'premature', isFinal: true });
    b.transcript({ text: 'partial', isFinal: false });
    mic.finish();
    mic.finish();
    b.transcript({ text: 'late partial', isFinal: false });
    b.transcript({ text: '  final text ', isFinal: true });
    assert.equal(b.stops, 1);
    assert.deepEqual(s.events, [['listening', name], ['partial', 'partial']]);
    b.complete();
    await b.done;
    assert.deepEqual(s.events.at(-1), ['final', 'final text']);
    assert.equal(s.timers.size, 0);
    assert.equal(s.voiceActivity.isActive(), false);
    assert.equal(s.dictation.busy, false);
  });
}

test('no remote provider or missing ASR model can acquire the microphone', () => {
  const s = setup({ ready: false });
  for (const provider of ['elevenlabs', 'whisper', 'whisper-server', 'soniox']) {
    assert.match(s.start(provider), /on-device/);
  }
  assert.match(s.start(), /Download Moonshine/);
  assert.match(s.start('onboard-whisper'), /Download Whisper/);
  assert.equal(s.bridges.length, 0);
  assert.deepEqual(s.models, ['moonshine', 'whisper-base-en']);
  assert.ok(!s.voiceActivity.isActive());
});

test('existing microphone owners block dictation and startup failure releases it', () => {
  assert.equal(setup({ held: true }).start(), 'Microphone busy');
  const s = setup({ broken: true });
  s.voiceActivity.setActive(true, 'transcribe');
  assert.equal(s.start(), 'Microphone busy');
  s.voiceActivity.setActive(false, 'transcribe');
  assert.equal(s.start(), 'Cannot start microphone');
  assert.ok(!s.voiceActivity.isActive() && !s.dictation.busy);
});

test('canceled or interrupted takes ignore late finals across sessions', async () => {
  const s = setup();
  for (const action of ['cancel', 'abort']) {
    const mic = s.start();
    const b = s.bridges.at(-1);
    if (action === 'cancel') mic.cancel();
    else s.dictation.abort();
    assert.equal(s.start(), 'Microphone busy');
    b.transcript({ text: 'late', isFinal: true });
    b.complete();
    await b.done;
    assert.equal(s.dictation.busy, false);
    assert.equal(b.stops, 1);
  }
  assert.deepEqual(s.events.map(e => e[0]), ['listening', 'listening', 'error']);
  assert.notEqual(s.bridges[0], s.bridges[1]);
});

test('a partial, silence, verification rejection or native failure yields no draft', async () => {
  for (const status of ['', 'Ignored — not your enrolled voice', 'Could not start the phone microphone.']) {
    const s = setup();
    const mic = s.start();
    const b = s.bridges[0];
    b.transcript({ text: 'live', isFinal: false });
    mic.finish();
    if (status) b.status({ status, listening: false });
    b.transcript({ text: status ? 'rejected final' : '    ', isFinal: true });
    b.complete();
    await b.done;
    assert.deepEqual(s.events.map(e => e[0]), ['listening', 'partial', 'error']);
  }
});

test('capture expiry and a hung decoder release audio and cannot finalize a later take', async () => {
  for (const finish of [false, true]) {
    const s = setup();
    const mic = s.start();
    const b = s.bridges[0];
    if (finish) mic.finish();
    else s.timers.get(60_000)();
    s.timers.get(12_000)();
    assert.equal(b.stops, 1);
    assert.ok(!s.voiceActivity.isActive() && !s.dictation.busy);
    s.start();
    b.transcript({ text: 'late', isFinal: true });
    b.complete();
    await b.done;
    assert.deepEqual(s.events.map(e => e[0]), ['listening', 'error', 'listening']);
    assert.ok(s.dictation.busy);
  }
});

test('start delay does not eat into a minute of recording and repeated listening cannot extend it', async () => {
  const s = setup({ delayed: true });
  const mic = s.start();
  const b = s.bridges[0];
  assert.deepEqual([...s.timers.keys()], [45_000]);
  b.status({ status: 'Listening...', listening: true });
  assert.deepEqual([...s.timers.keys()], [60_000]);
  const deadline = s.timers.get(60_000);
  b.status({ status: 'Listening...', listening: true });
  assert.equal(s.timers.get(60_000), deadline);
  assert.equal(s.events.length, 1);
  mic.finish();
  assert.deepEqual([...s.timers.keys()], [12_000]);
  deadline(); // Simulate a queued timer racing the finishing tap.
  b.transcript({ text: 'just in time', isFinal: true });
  b.complete();
  await b.done;
  assert.deepEqual(s.events, [['listening', 'Moonshine'], ['final', 'just in time']]);
  assert.equal(s.timers.size, 0);
});

test('a take reaching one minute stops without queuing a send or a review', async () => {
  const s = setup();
  s.start();
  const b = s.bridges[0];
  b.transcript({ text: 'first words', isFinal: false });
  s.timers.get(60_000)();
  b.transcript({ text: 'unapproved', isFinal: true });
  b.complete();
  await b.done;
  assert.equal(b.stops, 1);
  assert.deepEqual(s.events.at(-1), ['error', 'Recording expired']);
  assert.equal(s.dictation.busy, false);
  assert.equal(s.timers.size, 0);
});
