const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { NotificationModalQueue } = require('../.test-build/app/ui/shell/notification-modal-queue.js');
const { NotificationPopupTimeout } = require('../.test-build/app/ui/shell/notification-popup-timeout.js');

function load(file, modules) {
  const context = { exports: {}, require: name => modules[name] ?? {}, console };
  const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  vm.runInNewContext(ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, context, { filename: file });
  return context.exports;
}

// Run the production screen and popup timeout paths with rendering stubbed.
function environment() {
  const layers = load('app/ui/layers.ts', {});
  class Detail {
    reviewing = true;
    replyInProgress() { return this.reviewing; }
    cancelReply() { this.reviewing = false; }
    onRemoved() { this.cancelReply(); }
    outlivesNotification() { return false; }
  }
  const notifications = { SingleNotificationLayer: Detail, NotificationsListLayer: class {} };
  let expire;
  class Timeout extends NotificationPopupTimeout {
    constructor(delay, callback) {
      super(delay, callback, (run) => { expire = run; return () => { expire = null; }; });
    }
  }
  const { shell } = load('app/ui/shell/shell.ts', {
    '../layers': layers, '../menu': { MenuLayer: class {} },
    './chrome-layer': { ShellChromeLayer: class {} },
    '../notifications': notifications,
    '../dashboard-settings': { newNotificationDisplaySetting: { get: () => '15s' }, newNotificationDisplayTimeoutMs: () => 15000 },
    './notification-popup-timeout': { NotificationPopupTimeout: Timeout },
    './notification-modal-queue': { NotificationModalQueue },
    './modal-layer': { ShellModalLayer: class {
      constructor(_layer, _actions, hooks) { this.onRemoved = hooks.removed; }
    } },
  });
  shell.config.getScreenTimeoutMs = () => 15000;
  const { createNotificationsAppWindow } = load('app/apps/notifications/notifications-app.ts', {
    '../../ui/notifications': notifications,
    '../../native/notification-icons': { onAndroidNotificationsChanged: () => () => {} },
    '../../ui/shell/in-process-window': {
      YieldAtRootLayer: class {},
      createInProcessWindow: (options) => ({
        window: options, stack: new layers.LayerStack(options.baseLayer, {}), requestRender() {},
      }),
    },
  });
  const app = createNotificationsAppWindow({}, () => {});
  shell.registerWindow(app.window);
  return { shell, app, Detail, expire: () => expire() };
}

test('the active review holds off both popup and glasses idle timers until dismissal', () => {
  const { shell, expire } = environment();
  shell.openNotificationModal('fixture', false);
  const popup = shell.notificationModals.activeModal();
  const now = Date.now();
  for (let i = 1; i <= 10; i++) {
    expire();
    assert.equal(shell.notificationModals.activeModal(), popup);
    assert.equal(shell.applyScreenTimeout(now + i * 15000), false);
  }
  shell.notificationRemoved('fixture');
  assert.equal(popup.content.reviewing, false);
  assert.equal(shell.notificationModals.activeModal(), undefined);
  assert.equal(shell.applyScreenTimeout(now + 170000), true);
});

test('a notification detail holds the screen only while a reply is active and explicit sleep still cancels', () => {
  for (const sleep of [true, false]) {
    const { shell, app, Detail } = environment();
    const view = new Detail();
    app.stack.push(view);
    const now = Date.now();
    assert.equal(shell.applyScreenTimeout(now + 120000), false);
    assert.equal(view.reviewing, true);
    if (sleep) shell.sleep();
    else {
      view.cancelReply();
      assert.equal(shell.applyScreenTimeout(now + 136000), true);
    }
    assert.equal(view.reviewing, false);
    assert.equal(shell.screenOn, false);
  }
});
