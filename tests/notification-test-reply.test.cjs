const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('./helpers/load-typescript.cjs');
const { bordered } = require('./helpers/viewport.cjs');
const { GrayImage } = require('../.test-build/app/graphics/image.js');
const { Menu } = require('../.test-build/app/ui/menu-core.js');

const text = 'Here in five minutes, see you soon!';
const send = ['scroll-down', 'click'];

// Use the real notification parser, bridge, menu, and detail layer. No phone or app account needed.
function scenario({ eligible = true, packageName = 'org.fixture', prepare, stage, submit, micError, viewport = bordered(480, 168), origin = 'notifications-list' } = {}) {
  const events = [], labels = [];
  const takes = [], timers = new Map();
  const state = { wornAndUnlocked: false, checks: [], gone: false, time: 1798344000123, actions: [
    { index: 3, title: 'Answer', enabled: true, voiceReply: eligible },
  ] };
  const native = {
    getActiveNotificationsJson: () => JSON.stringify(state.gone ? [] : [{
      key: 'fixture', appName: 'Inbox', packageName, title: state.title ?? 'Chat A', postTime: state.time,
      groupSummary: state.groupSummary,
      actions: state.actions,
    }]),
    prepareVoiceReply(...args) {
      state.checks.push(args.pop());
      events.push(['prepare', ...args]);
      return prepare ?? JSON.stringify({ ticket: 'capture-' + takes.length, text: '' });
    },
    stageVoiceReply(id, value, wornAndUnlocked) {
      state.checks.push(wornAndUnlocked);
      events.push(['stage', id, value]);
      return stage ?? JSON.stringify({ ticket: 'review-' + takes.length, text: value.trim().replace(/\s+/g, ' ') });
    },
    cancelVoiceReply(id) { events.push(['cancel', id]); },
    submitVoiceReply(id, wornAndUnlocked) {
      state.checks.push(wornAndUnlocked);
      events.push(['submit', id]);
      return submit ?? 'Reply submitted';
    },
    dismissNotification(key) { events.push(['dismiss', key]); state.gone = true; return true; },
    invokeNotificationAction(...args) { events.push(['ordinary', ...args]); return true; },
  };
  const font = {
    lineHeight: 14, measureText: s => s.length * 7, getGlyph: () => ({ dwidthX: 7 }),
    drawText: (_image, _x, _y, label) => labels.push(label),
  };
  const mocks = {
    '../graphics/ui-fonts': { getDefaultSmallFont: () => font },
    '../graphics/image': { GrayImage }, './menu-core': { Menu },
    '~/util/numeric-util': {}, '~/util/date-util': { formatRelativeTime: () => '' },
    '../native/notification-access': {}, '../native/notification-sources': {},
    './notification-sources': { rememberNotificationSources() {} },
    '../util/render-freshness': { renderPassAllowsStaleData: () => false },
    './frame-timings': { spanCurrent: (_label, run) => run() },
    '../util/array-util': {}, './image-files': { PHOTO_TONE: { gamma: 1 } },
  };
  const com = { faceclaw: { app: { FaceclawMediaNotificationListenerService: native } } };
  const load = loader({ global: { isAndroid: true }, com,
    setTimeout(f, ms) { timers.set(ms, f); return ms; }, clearTimeout(id) { timers.delete(id); } }, mocks);
  mocks['../native/notification-icons'] = {
    ...load('app/native/notification-icons.ts'),
    readNotificationIconByKey: () => ({ icon: null, stale: false }),
  };
  const { SingleNotificationLayer } = load('app/ui/notifications.ts');
  const ctx = { actions: {
    requestRender() {},
    canReplyWhilePhoneLocked: () => state.wornAndUnlocked,
    startReplyDictation(notify) {
      if (micError) return micError;
      takes.push((kind, text = '', input) => notify({ kind, text, input }));
      return {
        finish() { events.push(['finish']); notify({ kind: 'finishing' }); },
        cancel() { events.push(['stop']); },
      };
    },
  }, stack: { getBaseSize: () => viewport, isFocused: () => true, pop: () => events.push(['close']) } };
  const layer = new SingleNotificationLayer('fixture', { origin });
  return {
    events, layer, state, takes, timers,
    async dictate(value = text) {
      takes.at(-1)('listening', 'Moonshine');
      await this.input('click');
      takes.at(-1)('final', value);
    },
    async input(...events) { for (const type of events) await layer.handleInput({ type }, ctx); },
    paint() { labels.length = 0; layer.paint(ctx); return labels.slice(); },
  };
}

const open = ['scroll-down', 'click'];

test('a Bluetooth handoff updates the source and retains the same draft and controls', async () => {
  const s = scenario();
  await s.input(...open);
  const notify = s.takes[0];
  notify('listening', 'Moonshine', 'BT');
  notify('partial', 'Here now');
  assert.ok(s.paint().some(row => row.includes('Recording over BT')));
  notify('switching');
  assert.ok(s.paint().includes('Switching to G2...'));
  notify('listening', 'Moonshine', 'G2');
  assert.ok(s.paint().some(row => row.includes('Recording over G2')));
  assert.ok(s.paint().includes('Here now'));
  await s.input('click');
  notify('final', 'Here now');
  assert.deepEqual(s.paint().slice(-3), ['Cancel', 'Send', 'Re-record']);
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'finish', 'stage']);
});


test('tap to review waits for the final, shows the exact frozen draft and submits only the new ticket once', async () => {
  const s = scenario();
  assert.ok(s.paint().includes('Voice reply'));
  await s.input(...open);
  assert.deepEqual(s.events, [['prepare', 'fixture', '1798344000123', 'org.fixture', 'Chat A', 3]]);
  assert.ok(s.paint().includes('Starting microphone...'));
  const notify = s.takes[0];
  notify('listening', 'Moonshine');
  notify('partial', 'Here');
  assert.ok(s.paint().includes('Here'));
  await s.input('click');
  assert.ok(s.paint().includes('Transcribing...'));
  await s.input(...send);
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'finish']);
  notify('final', ' Here in five\nminutes, see you soon! ');
  notify('final', 'corrupt overwrite');
  await s.input(...send);
  assert.equal(s.events.length, 3);
  const preview = s.paint();
  assert.deepEqual(preview, ['Inbox', 'Chat A', text, 'Cancel', 'Send', 'Re-record']);
  await s.input(...send);
  assert.equal(s.layer.outlivesNotification(), false);
  assert.equal(s.layer.replyInProgress(), false);
  assert.deepEqual(s.events.slice(3), [['submit', 'review-1'], ['close']]);
  assert.equal(s.timers.size, 0);
});

test('automatic finish opens the normal review with Cancel selected and no implicit submit', async () => {
  for (const origin of ['notifications-list', 'new-notification-modal', 'notification-tray']) {
    const s = scenario({ origin });
    await s.input(...open);
    const notify = s.takes[0];
    notify('listening', 'Moonshine');
    notify('partial', 'preview');
    notify('finishing');
    assert.ok(s.paint().includes('Transcribing...'));
    await s.input(...send); // Ignore input that races finalization.
    notify('final', text);
    await s.input(...send); // The draft must have been painted before acting.
    assert.deepEqual(s.paint(), ['Inbox', 'Chat A', text, 'Cancel', 'Send', 'Re-record']);
    assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'stage']);
    assert.equal(s.timers.size, 0);
    await s.input('click');
    assert.deepEqual(s.events.at(-1), ['cancel', 'review-1']);
  }
});

test('double-tap or dismissal during automatic transcription prevents a late draft', async () => {
  for (const removed of [false, true]) {
    const s = scenario();
    await s.input(...open);
    const notify = s.takes[0];
    notify('listening', 'Whisper');
    notify('finishing');
    if (removed) { s.state.gone = true; s.paint(); }
    else await s.input('double-click');
    notify('final', text);
    assert.equal(s.layer.replyInProgress(), false);
    assert.ok(!s.events.some(e => e[0] === 'stage' || e[0] === 'submit'));
  }
});

test('double-tap stops capture, drops late callbacks and a canceled review cannot send', async () => {
  const s = scenario({ origin: 'new-notification-modal' });
  await s.input(...open, 'double-click', 'click');
  s.takes[0]('final', 'too late');
  await s.dictate();
  s.paint();
  await s.input('scroll-down', 'double-click');
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'cancel', 'stop', 'prepare', 'finish', 'stage', 'cancel']);
  assert.equal(s.layer.outlivesNotification(), false);
  assert.equal(s.timers.size, 0);
});

test('Re-record drops the first draft and only the second take can be sent', async () => {
  const s = scenario();
  await s.input(...open);
  await s.dictate('old');
  s.paint();
  await s.input('scroll-down', 'scroll-down', 'click');
  s.takes[0]('error', 'late failure');
  await s.dictate('new');
  const second = s.paint();
  assert.ok(second.includes('new') && !second.includes('old'));
  await s.input(...send);
  assert.deepEqual(s.events.filter(e => ['cancel', 'submit'].includes(e[0])), [['cancel', 'review-1'], ['submit', 'review-2']]);
});

test('Cancel is the default, including on the final page, and a rapid click cannot skip a page', async () => {
  const s = scenario();
  const words = Array.from({ length: 100 }, (_, i) => 'word' + i);
  await s.input(...open);
  await s.dictate(words.join(' '));
  let page = s.paint();
  const seen = [];
  for (let i = 0; i < 10; i++) {
    seen.push(...page.join(' ').match(/word\d+/g));
    if (page.includes('Send')) break;
    assert.ok(page.includes('Next page'));
    await s.input(...send, ...send);
    assert.equal(s.events.length, 3);
    page = s.paint();
  }
  assert.ok(page.includes('Send') && page.includes('Previous'));
  assert.deepEqual(seen, words);
  await s.input('click');
  assert.deepEqual(s.events.at(-1), ['cancel', 'review-1']);
});

test('silence and voice errors do not promote a live partial', async () => {
  for (const error of [false, true]) {
    const s = scenario();
    await s.input(...open);
    const notify = s.takes[0];
    notify('listening', 'Moonshine');
    notify('partial', 'do not send');
    await s.input('click');
    notify(error ? 'error' : 'final', error ? 'Interrupted' : '  ');
    assert.ok(s.paint().includes(error ? 'Interrupted' : 'No speech detected'));
    assert.ok(!s.events.some(e => e[0] === 'stage' || e[0] === 'submit'));
  }
});

test('phone dismissal closes a recording or review, and replacement invalidates it', async () => {
  for (const review of [false, true]) {
    const s = scenario();
    await s.input(...open);
    if (review) await s.dictate();
    s.state.gone = true;
    s.paint();
    s.takes[0]('final', 'late');
    assert.deepEqual(s.events.at(-1), ['close']);
    assert.ok(s.events.some(e => e[0] === 'cancel'));
    assert.equal(s.events.some(e => e[0] === 'stop'), !review);
    assert.equal(s.layer.replyInProgress(), false);
  }
  const s = scenario();
  await s.input(...open);
  await s.dictate();
  s.state.time++;
  assert.ok(s.paint().includes('Notification changed'));
  assert.deepEqual(s.events.at(-1), ['cancel', 'review-1']);
});

test('review sets no timer, keeps Send selected across repaints and closes immediately on success', async () => {
  for (const origin of ['notifications-list', 'new-notification-modal', 'notification-tray']) {
    const s = scenario({ origin });
    await s.input(...open);
    await s.dictate();
    s.paint();
    await s.input('scroll-down');
    assert.equal(s.timers.size, 0);
    assert.ok(s.paint().includes(text));
    assert.equal(s.layer.replyInProgress(), true);
    await s.input('click');
    assert.deepEqual(s.events.slice(-2), [['submit', 'review-1'], ['close']]);
    assert.equal(s.layer.outlivesNotification(), false);
  }
});

const mute = "Don't show on glasses again";
const origins = ['new-notification-modal', 'notifications-list', 'notification-tray'];
test('voice replies sample current wear and lock state independently at start, review and Send', async () => {
  for (const origin of origins) {
    for (const conditions of [[false, true, false], [true, false, true], [true, true, true], [false, false, false]]) {
      const s = scenario({ origin });
      s.state.wornAndUnlocked = conditions[0];
      await s.input(...open);
      s.state.wornAndUnlocked = conditions[1];
      await s.dictate();
      s.paint();
      s.state.wornAndUnlocked = conditions[2];
      await s.input(...send);
      assert.deepEqual(s.state.checks, conditions);
      assert.deepEqual(s.events.filter(e => e[0] === 'submit'), [['submit', 'review-1']]);
    }
  }
});

const menuLabels = s => s.paint().slice(3).join(' '); // The long source action wraps.

test('Dismiss, Voice reply, Mark as read, source filter and Back have the same order and targets in all hosts', async () => {
  for (const origin of origins) for (let pos = 0; pos < 5; pos++) {
    const s = scenario({ origin, viewport: bordered(480, 270) });
    s.state.actions.unshift(
      { index: 0, title: 'Unrelated action', enabled: true },
      { index: 2, title: 'Read this', enabled: true, markAsRead: true },
    );
    assert.equal(menuLabels(s), ['Dismiss', 'Voice reply', 'Mark as read', mute, 'Back'].join(' '));
    await s.input(...Array(pos).fill('scroll-down'));
    s.paint();
    await s.input('click');
    if (pos === 0) assert.deepEqual(s.events, [['dismiss', 'fixture'], ['close']]);
    if (pos === 1) assert.deepEqual(s.events, [['prepare', 'fixture', '1798344000123', 'org.fixture', 'Chat A', 3]]);
    if (pos === 2) assert.deepEqual(s.events, [['ordinary', 'fixture', 2]]);
    if (pos === 3) {
      assert.deepEqual(s.events, [['dismiss', 'fixture']]);
      assert.ok(s.paint().includes('Turn off popups'));
      await s.input('click');
      assert.deepEqual(s.events.at(-1), ['close']);
    }
    if (pos === 4) assert.deepEqual(s.events, [['close']]);
  }
});

test('a stale tap on a card that became an empty summary never cancels the group', async () => {
  for (const origin of origins) {
    const s = scenario({ origin });
    s.paint();
    s.state.title = '';
    s.state.groupSummary = true;
    s.state.actions = [];
    await s.input('click');
    assert.deepEqual(s.events, [['close']]);
    assert.equal(s.state.gone, false);
  }
});

test('a changed action list never converts a pending tap on Back into Dismiss', async () => {
  const s = scenario({ viewport: bordered(480, 270) });
  s.state.actions.unshift({ index: 0, title: 'Read', enabled: true, markAsRead: true });
  s.paint();
  await s.input(...Array(4).fill('scroll-down'));
  s.state.actions[0].enabled = false;
  await s.input('click');
  assert.deepEqual(s.events, []);
  assert.equal(menuLabels(s), ['Dismiss', 'Voice reply', mute, 'Back'].join(' '));
  await s.input(...open);
  assert.equal(s.events[0][0], 'prepare');
});

test('notifications without reply keep other actions between Dismiss and the two footer items', async () => {
  for (const origin of origins) {
    const s = scenario({ origin, eligible: false, viewport: bordered(480, 270) });
    s.state.actions.push({ index: 9, title: 'Save', enabled: true });
    assert.equal(menuLabels(s), ['Dismiss', 'Answer', 'Save', mute, 'Back'].join(' '));
    await s.input('scroll-down', 'scroll-down', 'click');
    assert.deepEqual(s.events, [['ordinary', 'fixture', 9]]);
    const simple = scenario({ origin });
    simple.state.actions = [];
    assert.equal(menuLabels(simple), ['Dismiss', mute, 'Back'].join(' '));
    await simple.input('click');
    assert.deepEqual(simple.events, [['dismiss', 'fixture'], ['close']]);
  }
});

test('a missing app identifier omits the unusable filter but keeps Back last', async () => {
  const s = scenario({ packageName: '' });
  s.state.actions = [];
  assert.equal(menuLabels(s), 'Dismiss Back');
  await s.input('scroll-down', 'click');
  assert.deepEqual(s.events, [['close']]);
});

test('Cancel is first on a short review and returns to Voice reply', async () => {
  const s = scenario();
  await s.input(...open);
  await s.dictate();
  s.paint();
  await s.input('click', 'click');
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'finish', 'stage', 'cancel', 'prepare']);
});

test('microphone, lock and stale failures never fall back to the ordinary notification action', async () => {
  for (const [step, reason] of [['micError','Microphone busy'], ['prepare','Unlock phone first'], ['stage','Notification changed'], ['submit','Unlock phone first']]) {
    const s = scenario({ [step]: reason, origin: 'notification-tray' });
    await s.input(...open);
    if (s.takes.length) await s.dictate();
    if (step === 'submit') { s.paint(); await s.input(...send); }
    assert.ok(s.paint().includes(reason));
    assert.ok(!s.events.some(e => e[0] === 'ordinary'));
    assert.equal(s.events.filter(e => e[0] === 'submit').length, step === 'submit' ? 1 : 0);
  }
});

test('removal while decoding discards delayed results and a tiny viewport blocks review', async () => {
  const s = scenario();
  await s.input(...open);
  s.takes[0]('listening', 'Whisper');
  await s.input('click');
  s.layer.onRemoved();
  s.takes[0]('final', 'ignore');
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'finish', 'cancel', 'stop']);
  const tiny = scenario({ viewport: bordered(390, 54) });
  await tiny.input(...open);
  await tiny.dictate();
  assert.ok(tiny.paint().includes('Use a smaller font'));
  assert.deepEqual(tiny.events.at(-1), ['cancel', 'review-1']);
});

test('ordinary notification actions retain their original label and index', async () => {
  const s = scenario({ eligible: false });
  assert.ok(s.paint().includes('Answer'));
  await s.input('scroll-down', 'click');
  assert.deepEqual(s.events, [['ordinary', 'fixture', 3]]);
});
