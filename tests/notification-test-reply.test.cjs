const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('./helpers/load-typescript.cjs');
const { bordered } = require('./helpers/viewport.cjs');
const { GrayImage } = require('../.test-build/app/graphics/image.js');
const { Menu } = require('../.test-build/app/ui/menu-core.js');

const text = 'FaceClaw test reply.';
const ticket = 'one-review';

// Use the real notification parser, bridge, menu, and detail layer. No phone or app account needed.
function scenario({ eligible = true, prepare, submit, viewport = bordered(480, 168), origin = 'notifications-list' } = {}) {
  const events = [], labels = [];
  const native = {
    getActiveNotificationsJson: () => JSON.stringify([{
      key: 'fixture', appName: 'Inbox', packageName: 'org.fixture', title: 'Chat A', postTime: 1798344000123,
      actions: [{ index: 3, title: 'Answer', enabled: true, testReply: eligible }],
    }]),
    prepareTestReply(...args) {
      events.push(['prepare', ...args]);
      return prepare ?? JSON.stringify({ ticket, text });
    },
    cancelTestReply(id) { events.push(['cancel', id]); },
    submitTestReply(id) { events.push(['submit', id]); return submit ?? 'Reply submitted'; },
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
  const load = loader({ global: { isAndroid: true }, com }, mocks);
  mocks['../native/notification-icons'] = {
    ...load('app/native/notification-icons.ts'),
    readNotificationIconByKey: () => ({ icon: null, stale: false }),
  };
  const { SingleNotificationLayer } = load('app/ui/notifications.ts');
  const ctx = { stack: { getBaseSize: () => viewport, isFocused: () => true, pop: () => events.push(['close']) } };
  const layer = new SingleNotificationLayer('fixture', { origin });
  return {
    events, layer,
    async input(...events) { for (const type of events) await layer.handleInput({ type }, ctx); },
    paint() { labels.length = 0; layer.paint(ctx); return labels.slice(); },
  };
}

const open = ['scroll-down', 'click'];

test('the exact local draft and destination appear before Send test, then one tap closes the receipt', async () => {
  const s = scenario();
  assert.ok(s.paint().includes('Test reply'));
  await s.input(...open);
  assert.deepEqual(s.events, [['prepare', 'fixture', '1798344000123', 'org.fixture', 'Chat A', 3]]);
  const preview = s.paint();
  for (const label of ['Inbox', 'Chat A', text, 'Cancel', 'Send test']) assert.ok(preview.includes(label));
  await s.input('scroll-down', 'click');
  assert.ok(s.paint().includes('Reply submitted'));
  assert.equal(s.layer.outlivesNotification(), true);
  await s.input('click');
  assert.deepEqual(s.events.slice(1), [['submit', ticket], ['close']]);
});

test('Cancel is selected initially and double-tap cancels even with Send test selected', async () => {
  const s = scenario({ origin: 'new-notification-modal' });
  await s.input(...open);
  s.paint();
  await s.input('click', ...open);
  s.paint();
  await s.input('scroll-down', 'double-click');
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'cancel', 'prepare', 'cancel']);
  assert.equal(s.layer.outlivesNotification(), false);
});

test('a rapid confirmation before the first preview paint and then dismissal cannot send', async () => {
  const s = scenario();
  await s.input(...open, 'scroll-down', 'click');
  s.layer.onRemoved();
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'cancel']);
});

test('a display too small to show the fixed reply cancels it', async () => {
  const s = scenario({ viewport: bordered(390, 54) });
  await s.input(...open);
  assert.ok(s.paint().includes('Use a smaller font'));
  await s.input('scroll-down', 'click');
  assert.deepEqual(s.events.map(e => e[0]), ['prepare', 'cancel', 'close']);
});

test('locked and replaced targets give a result without falling back to the original quick action', async () => {
  const blocked = scenario({ prepare: 'Unlock phone first' });
  await blocked.input(...open);
  assert.ok(blocked.paint().includes('Unlock phone first'));
  assert.equal(blocked.events.length, 1);
  const stale = scenario({ submit: 'Notification changed', origin: 'notification-tray' });
  await stale.input(...open);
  stale.paint();
  await stale.input('scroll-down', 'click');
  assert.ok(stale.paint().includes('Notification changed'));
  assert.deepEqual(stale.events.slice(1), [['submit', ticket]]);
});

test('ordinary notification actions retain their original label and index', async () => {
  const s = scenario({ eligible: false });
  assert.ok(s.paint().includes('Answer'));
  await s.input(...open);
  assert.deepEqual(s.events, [['ordinary', 'fixture', 3]]);
});
