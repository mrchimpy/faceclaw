const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('./helpers/load-typescript.cjs');
const { NotificationModalQueue } = require('../.test-build/app/ui/shell/notification-modal-queue.js');

function fixture() {
  const active = new Map();
  const canceled = [];
  const service = {
    getActiveNotificationsJson: () => JSON.stringify([...active.values()]),
    dismissNotification: key => canceled.push(key),
  };
  const load = loader({
    global: { isAndroid: true },
    com: { faceclaw: { app: { FaceclawMediaNotificationListenerService: service } } },
  }, {
    '../graphics/image': {}, './frame-timings': { spanCurrent: (_label, run) => run() },
    '../util/array-util': {}, './notification-sources': { rememberNotificationSources() {} },
    './image-files': { PHOTO_TONE: { gamma: 1 } },
  });
  const { readActiveNotifications } = load('app/native/notification-icons.ts');
  const find = key => readActiveNotifications().find(n => n.key === key);
  const queue = new NotificationModalQueue({ open: find, isAvailable: find, sleep() {} });
  return { canceled, find, queue, post(row) {
    active.set(row.key, row);
    if (find(row.key)) queue.post(row.key, false);
  } };
}

const summary = { key: 'summary', groupSummary: true, title: ' ', lines: ['  '], actions: [] };
const message = { key: 'child', title: 'Sender', text: 'Test', category: 'msg', actions: [
  { index: 3, title: 'Answer', enabled: true, voiceReply: true },
  { index: 7, title: 'Read', enabled: true, markAsRead: true },
] };

test('an empty group summary never obscures the message, regardless of app or post order', () => {
  for (const packageName of ['org.fixture.chat', 'org.fixture.sms']) {
    for (const order of [[summary, message], [message, summary]]) {
      const f = fixture();
      for (const row of order) f.post({ ...row, packageName });
      const live = f.queue.activeModal();
      assert.equal(live.key, message.key);
      assert.equal(live.actions[0].index, 3);
      assert.equal(live.actions[0].voiceReply, true);
      assert.equal(live.actions[1].index, 7);
      assert.equal(live.actions[1].markAsRead, true);
      assert.equal(f.find(summary.key), undefined);
      assert.deepEqual(f.queue.queuedKeys(), []);
      assert.deepEqual(f.canceled, []);
    }
  }
});

test('empty message placeholders can gain content and separate conversations stay separate', () => {
  const f = fixture();
  f.post({ key: message.key, category: 'msg', text: '\t' });
  assert.equal(f.queue.activeModal(), undefined);
  f.post(message);
  f.post({ ...message, key: 'second', title: 'Another contact' });
  assert.equal(f.queue.activeModal().key, 'child');
  assert.deepEqual(f.queue.queuedKeys(), ['second']);
  f.queue.closed(f.queue.activeModal());
  assert.equal(f.queue.activeModal().title, 'Another contact');
  assert.deepEqual(f.canceled, []);
});

test('retain meaningful, media-only, action-only, urgent and unrelated posts', () => {
  const f = fixture();
  for (const content of [
    { text: 'Body only' }, { title: 'Title only' }, { lines: ['Some text'] },
    { bigText: 'Expanded' }, { infoText: 'Info' }, { subText: 'Subtitle' },
    { summaryText: 'Two conversations' }, { customText: ['Custom'] },
    { hasPicture: true }, { hasCustomView: true }, { hasLargeIcon: true },
    { actions: [{ title: 'Open', enabled: true, index: 0 }] },
    { category: 'alarm' }, { category: 'call' }, { category: 'service', groupSummary: false },
  ]) {
    f.post({ ...summary, ...content });
    assert.ok(f.find(summary.key), JSON.stringify(content));
  }
});
