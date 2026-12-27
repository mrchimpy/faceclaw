import { NotificationsListLayer, SingleNotificationLayer } from "../../ui/notifications";
import { NOTIFICATIONS_SETTINGS_SECTION } from "../../ui/dashboard/settings-menus";
import { onAndroidNotificationsChanged } from "../../native/notification-icons";
import {
  createInProcessWindow,
  YieldAtRootLayer,
  type InProcessAppOptions,
  type InProcessWindow,
} from "../../ui/shell/in-process-window";

export const NOTIFICATIONS_WINDOW_ID = "notifications";
export const NOTIFICATIONS_SURFACE_ID = "window:notifications";

/**
 * The Notifications app: the Android-notification list (previously a
 * dashboard page) in its own in-process window; selecting a notification
 * opens the detail view with its quick actions. `openSettings` opens a
 * Settings section (the menu's "Settings" goes to Notifications).
 */
export function createNotificationsAppWindow(
  options: InProcessAppOptions,
  openSettings: (section: string) => void,
): InProcessWindow {
  // Newly posted notifications repaint the list while the window is open.
  let offNotificationsChanged: (() => void) | null = null;
  const cancelReply = () => {
    if (created.stack.topMatches((layer) => {
      if (!(layer instanceof SingleNotificationLayer) || !layer.replyInProgress()) return false;
      layer.cancelReply();
      return true;
    })) created.requestRender();
  };
  const created = createInProcessWindow({
    // Recording and review both need time with no gestures. Explicit sleep,
    // loss of focus and notification removal still discard the draft.
    keepsScreenOn: (): boolean => created.stack.topMatches(
      (layer) => layer instanceof SingleNotificationLayer && layer.replyInProgress(),
    ),
    onAppMenuOpened: cancelReply,
    onSystemMenuOpened: cancelReply,
    setScreenOn: (on) => { if (!on) cancelReply(); },
    onForegroundChanged: (foreground) => { if (!foreground) cancelReply(); },
    appId: "notifications",
    windowId: NOTIFICATIONS_WINDOW_ID,
    title: "Notifications",
    iconLetter: "N",
    icon: "bell",
    closeable: true,
    menuItems: () => [{
      label: "Settings",
      onSelect: (ctx) => {
        ctx.stack.pop();
        openSettings(NOTIFICATIONS_SETTINGS_SECTION);
      },
    }],
    actions: options.actions,
    baseLayer: new YieldAtRootLayer(new NotificationsListLayer()),
    submitFrame: options.submitFrame,
    setSurfaceVisible: options.setSurfaceVisible,
    removeSurface: options.removeSurface,
    onClosed: () => {
      offNotificationsChanged?.();
      options.onClosed();
    },
  });
  created.window.setInputFocus = (focused) => { if (!focused) cancelReply(); };
  offNotificationsChanged = onAndroidNotificationsChanged(() => created.requestRender());
  return created;
}
