/**
 * Pure Web Gamepad API adapter for "Vivero Carnívoro".
 * Supports Standard Gamepad layout (Xbox, PlayStation, Switch Pro, generic USB/BT).
 * Decoupled from browser globals so deadzones, stick math, button edges, and menu
 * repeat navigation are 100% deterministic and unit-testable in Node.
 */

export interface GamepadLike {
  id: string;
  connected: boolean;
  mapping?: string;
  axes: readonly number[];
  buttons: ReadonlyArray<{ pressed: boolean; value?: number }>;
  vibrationActuator?: {
    playEffect?: (
      type: string,
      params: {
        startDelay?: number;
        duration: number;
        weakMagnitude?: number;
        strongMagnitude?: number;
      }
    ) => Promise<unknown> | void;
  };
}

export interface GamepadSnapshot {
  connected: boolean;
  name: string;
  // Normalized sticks with radial deadzone applied (-1..1)
  leftX: number;
  leftY: number;
  rightX: number;
  rightY: number;
  // Held states
  aHeld: boolean;
  bHeld: boolean;
  xHeld: boolean;
  yHeld: boolean;
  ltHeld: boolean;
  rtHeld: boolean;
  // Rising-edge presses (true for exactly 1 tick)
  aPressed: boolean;
  bPressed: boolean;
  xPressed: boolean;
  yPressed: boolean;
  lbPressed: boolean;
  rbPressed: boolean;
  ltPressed: boolean;
  rtPressed: boolean;
  startPressed: boolean;
  // Falling-edge release (for Sarracenia slingshot release)
  aReleased: boolean;
  rtReleased: boolean;
  // D-pad / Left-stick menu navigation edges (with smooth auto-repeat)
  navUp: boolean;
  navDown: boolean;
  navLeft: boolean;
  navRight: boolean;
  // True if any stick or button was used this frame
  anyActivity: boolean;
}

export type NavDirection = 'up' | 'down' | 'left' | 'right';

export interface SpatialRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const GAMEPAD_DEADZONE = 0.14;
const NAV_INITIAL_DELAY = 0.3;
const NAV_REPEAT_INTERVAL = 0.13;
const STICK_NAV_THRESHOLD = 0.34;

/**
 * Applies a smooth radial deadzone so sticks never drift near center while keeping
 * ultra-responsive micro-aim at subtle tilts.
 */
export function applyRadialDeadzone(
  rawX: number,
  rawY: number,
  deadzone = GAMEPAD_DEADZONE
): { x: number; y: number } {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const y = Number.isFinite(rawY) ? rawY : 0;
  const mag = Math.hypot(x, y);
  if (mag <= deadzone) {
    return { x: 0, y: 0 };
  }
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  // Smooth hybrid curve: crisp fine aim at small tilts, fast traversal at full tilt
  const curved = scaled * (0.35 + 0.65 * scaled);
  return {
    x: (x / mag) * curved,
    y: (y / mag) * curved,
  };
}

export interface MagneticTarget {
  x: number;
  y: number;
  radius: number;
  priority: number;
  kind: string;
}

/**
 * Pure, frame-rate independent magnetic aim-assist for joystick play.
 * Gently glides the botanical cursor toward the highest-priority interactive target
 * (rain drops, Pinguicula gnats, 2/2 ready Venus traps, or bugs) within its magnetic radius
 * without ever fighting deliberate stick movement.
 */
export function computeGamepadMagneticAssist(
  cursorX: number,
  cursorY: number,
  targets: readonly MagneticTarget[],
  dt: number
): { x: number; y: number; lockedKind: string | null } {
  if (targets.length === 0 || dt <= 0) {
    return { x: cursorX, y: cursorY, lockedKind: null };
  }

  let best: MagneticTarget | null = null;
  let bestScore = -Infinity;

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const dist = Math.hypot(t.x - cursorX, t.y - cursorY);
    if (dist <= t.radius) {
      const closeness = 1 - dist / Math.max(1, t.radius);
      const score = t.priority * 100 + closeness * 45;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
  }

  if (!best) {
    return { x: cursorX, y: cursorY, lockedKind: null };
  }

  const dx = best.x - cursorX;
  const dy = best.y - cursorY;
  const dist = Math.hypot(dx, dy);
  if (dist <= 1.5) {
    return { x: best.x, y: best.y, lockedKind: best.kind };
  }

  // Smooth exponential pull that caps per-frame step so aiming always feels natural
  const factor = Math.min(0.42, 1 - Math.exp(-8.5 * dt));
  const stepX = dx * factor;
  const stepY = dy * factor;
  return {
    x: cursorX + stepX,
    y: cursorY + stepY,
    lockedKind: best.kind,
  };
}

export function isButtonPressed(pad: GamepadLike, index: number, threshold = 0.45): boolean {
  const btn = pad.buttons[index];
  if (!btn) return false;
  if (typeof btn.value === 'number' && btn.value >= threshold) return true;
  return Boolean(btn.pressed);
}

function hasAnyPadInput(pad: GamepadLike): boolean {
  for (let i = 0; i < pad.buttons.length; i++) {
    if (isButtonPressed(pad, i, 0.45)) return true;
  }
  const axLen = Math.min(pad.axes.length, 4);
  for (let i = 0; i < axLen; i++) {
    const v = pad.axes[i];
    if (Number.isFinite(v) && Math.abs(v) > GAMEPAD_DEADZONE + 0.08) return true;
  }
  return false;
}

function readDpadDirections(pad: GamepadLike): {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
} {
  let up = isButtonPressed(pad, 12);
  let down = isButtonPressed(pad, 13);
  let left = isButtonPressed(pad, 14);
  let right = isButtonPressed(pad, 15);

  // Fallback for non-standard DirectInput/generic USB gamepads that map D-pad to axes[6]/axes[7] or POV hat axes[9]
  if (!up && !down && !left && !right && (pad.mapping !== 'standard' || pad.buttons.length < 16)) {
    const ax6 = pad.axes[6];
    const ax7 = pad.axes[7];
    if (typeof ax6 === 'number' && Number.isFinite(ax6)) {
      if (ax6 < -0.5) left = true;
      else if (ax6 > 0.5) right = true;
    }
    if (typeof ax7 === 'number' && Number.isFinite(ax7)) {
      if (ax7 < -0.5) up = true;
      else if (ax7 > 0.5) down = true;
    }
    const pov = pad.axes[9];
    if (typeof pov === 'number' && Number.isFinite(pov) && pov <= 1.05 && pov >= -1.05) {
      if (pov < -0.85) up = true;
      else if (pov < -0.55) {
        up = true;
        right = true;
      } else if (pov < -0.25) right = true;
      else if (pov < 0.05) {
        down = true;
        right = true;
      } else if (pov < 0.35) down = true;
      else if (pov < 0.65) {
        down = true;
        left = true;
      } else if (pov < 0.9) left = true;
      else {
        up = true;
        left = true;
      }
    }
  }

  return { up, down, left, right };
}

export function createEmptyGamepadSnapshot(): GamepadSnapshot {
  return {
    connected: false,
    name: '',
    leftX: 0,
    leftY: 0,
    rightX: 0,
    rightY: 0,
    aHeld: false,
    bHeld: false,
    xHeld: false,
    yHeld: false,
    ltHeld: false,
    rtHeld: false,
    aPressed: false,
    bPressed: false,
    xPressed: false,
    yPressed: false,
    lbPressed: false,
    rbPressed: false,
    ltPressed: false,
    rtPressed: false,
    startPressed: false,
    aReleased: false,
    rtReleased: false,
    navUp: false,
    navDown: false,
    navLeft: false,
    navRight: false,
    anyActivity: false,
  };
}

export class GamepadController {
  private prevButtons = new Map<number, boolean>();
  private navHeldDir: NavDirection | null = null;
  private navRepeatTimer = 0;
  private lastConnected = false;
  private activePadIndex = -1;

  public resetEdges(): void {
    this.prevButtons.clear();
    this.navHeldDir = null;
    this.navRepeatTimer = 0;
  }

  public poll(dt: number, padsOverride?: ReadonlyArray<GamepadLike | null>): GamepadSnapshot {
    const snap = createEmptyGamepadSnapshot();
    const pads =
      padsOverride ??
      (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function'
        ? (navigator.getGamepads() as ReadonlyArray<GamepadLike | null>)
        : []);

    // Smart multi-slot selection: prefer any connected pad with active input right now
    // (solves virtual/idle devices occupying slot 0 on Windows/Steam/DS4Windows/Android)
    let activePad: GamepadLike | null = null;
    let chosenIdx = -1;

    for (let i = 0; i < pads.length; i++) {
      const candidate = pads[i];
      if (candidate && candidate.connected && hasAnyPadInput(candidate)) {
        activePad = candidate;
        chosenIdx = i;
        break;
      }
    }

    if (!activePad && this.activePadIndex >= 0 && this.activePadIndex < pads.length) {
      const remembered = pads[this.activePadIndex];
      if (remembered && remembered.connected) {
        activePad = remembered;
        chosenIdx = this.activePadIndex;
      }
    }

    if (!activePad) {
      for (let i = 0; i < pads.length; i++) {
        const candidate = pads[i];
        if (candidate && candidate.connected) {
          activePad = candidate;
          chosenIdx = i;
          break;
        }
      }
    }

    if (!activePad) {
      if (this.lastConnected) {
        this.resetEdges();
        this.lastConnected = false;
        this.activePadIndex = -1;
      }
      return snap;
    }

    if (chosenIdx !== this.activePadIndex) {
      this.resetEdges();
      this.activePadIndex = chosenIdx;
    }

    this.lastConnected = true;
    snap.connected = true;
    snap.name = activePad.id || 'Joystick';

    const left = applyRadialDeadzone(activePad.axes[0] ?? 0, activePad.axes[1] ?? 0);
    const right = applyRadialDeadzone(activePad.axes[2] ?? 0, activePad.axes[3] ?? 0);
    snap.leftX = left.x;
    snap.leftY = left.y;
    snap.rightX = right.x;
    snap.rightY = right.y;

    // Standard Gamepad button indices (W3C spec):
    // 0: A/Cross, 1: B/Circle, 2: X/Square, 3: Y/Triangle
    // 4: LB/L1, 5: RB/R1, 6: LT/L2, 7: RT/R2
    // 9: Start/Options, 12: D-Up, 13: D-Down, 14: D-Left, 15: D-Right
    const readEdge = (idx: number): { held: boolean; pressed: boolean; released: boolean } => {
      const held = isButtonPressed(activePad!, idx);
      const prev = this.prevButtons.get(idx) ?? false;
      this.prevButtons.set(idx, held);
      return { held, pressed: held && !prev, released: !held && prev };
    };

    const a = readEdge(0);
    const b = readEdge(1);
    const x = readEdge(2);
    const y = readEdge(3);
    const lb = readEdge(4);
    const rb = readEdge(5);
    const lt = readEdge(6);
    const rt = readEdge(7);
    const start = readEdge(9);
    const dpad = readDpadDirections(activePad);

    snap.aHeld = a.held;
    snap.bHeld = b.held;
    snap.xHeld = x.held;
    snap.yHeld = y.held;
    snap.ltHeld = lt.held;
    snap.rtHeld = rt.held;

    snap.aPressed = a.pressed;
    snap.bPressed = b.pressed;
    snap.xPressed = x.pressed;
    snap.yPressed = y.pressed;
    snap.lbPressed = lb.pressed;
    snap.rbPressed = rb.pressed;
    snap.ltPressed = lt.pressed;
    snap.rtPressed = rt.pressed;
    snap.startPressed = start.pressed;

    snap.aReleased = a.released;
    snap.rtReleased = rt.released;

    // Unified directional menu navigation (D-pad OR Left Stick tilt) with smooth repeat.
    // Pick dominant axis on diagonal stick pushes so horizontal/vertical navigation feels crisp.
    let curDir: NavDirection | null = null;
    if (dpad.up) curDir = 'up';
    else if (dpad.down) curDir = 'down';
    else if (dpad.left) curDir = 'left';
    else if (dpad.right) curDir = 'right';
    else if (Math.abs(left.y) >= Math.abs(left.x)) {
      if (left.y < -STICK_NAV_THRESHOLD) curDir = 'up';
      else if (left.y > STICK_NAV_THRESHOLD) curDir = 'down';
    } else {
      if (left.x < -STICK_NAV_THRESHOLD) curDir = 'left';
      else if (left.x > STICK_NAV_THRESHOLD) curDir = 'right';
    }

    if (curDir !== this.navHeldDir) {
      this.navHeldDir = curDir;
      this.navRepeatTimer = NAV_INITIAL_DELAY;
      if (curDir === 'up') snap.navUp = true;
      else if (curDir === 'down') snap.navDown = true;
      else if (curDir === 'left') snap.navLeft = true;
      else if (curDir === 'right') snap.navRight = true;
    } else if (curDir !== null) {
      this.navRepeatTimer -= dt;
      if (this.navRepeatTimer <= 0) {
        this.navRepeatTimer = NAV_REPEAT_INTERVAL;
        if (curDir === 'up') snap.navUp = true;
        else if (curDir === 'down') snap.navDown = true;
        else if (curDir === 'left') snap.navLeft = true;
        else if (curDir === 'right') snap.navRight = true;
      }
    }

    snap.anyActivity =
      Math.abs(left.x) > 0.05 ||
      Math.abs(left.y) > 0.05 ||
      Math.abs(right.x) > 0.05 ||
      Math.abs(right.y) > 0.05 ||
      a.held ||
      b.held ||
      x.held ||
      y.held ||
      lb.held ||
      rb.held ||
      lt.held ||
      rt.held ||
      start.held ||
      dpad.up ||
      dpad.down ||
      dpad.left ||
      dpad.right;

    return snap;
  }

  public rumble(
    durationMs: number,
    strongMagnitude: number,
    weakMagnitude: number,
    enabled: boolean
  ): void {
    if (!enabled) return;
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    try {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i] as unknown as GamepadLike | null;
        if (pad?.connected && pad.vibrationActuator?.playEffect) {
          void pad.vibrationActuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration: Math.max(20, Math.min(350, durationMs)),
            strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
            weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
          });
          break;
        }
      }
    } catch {
      // Ignore browsers without dual-rumble actuator support
    }
  }
}

/**
 * Pure 2D spatial focus picker (decoupled from DOM so unit tests verify Up/Down/Left/Right math).
 * Picks the best aligned element in the requested direction; falls back cleanly to linear wrap
 * on left/right or opposite-edge wrap on up/down when at the boundary of a menu.
 */
export function pickSpatialFocusCandidate(
  currentIndex: number,
  rects: readonly SpatialRect[],
  direction: NavDirection,
  allowWrap = true
): number {
  const n = rects.length;
  if (n === 0) return -1;
  if (n === 1) return allowWrap ? 0 : -1;
  if (currentIndex < 0 || currentIndex >= n) return 0;

  const cur = rects[currentIndex];
  const curCx = cur.left + cur.width * 0.5;
  const curCy = cur.top + cur.height * 0.5;
  const curRight = cur.left + cur.width;
  const curBottom = cur.top + cur.height;

  let bestIdx = -1;
  let bestScore = Infinity;

  for (let i = 0; i < n; i++) {
    if (i === currentIndex) continue;
    const r = rects[i];
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const dx = cx - curCx;
    const dy = cy - curCy;

    let primary = 0;
    let perp = 0;
    let aligned = false;

    if (direction === 'up') {
      if (dy >= -4) continue;
      primary = -dy;
      perp = Math.abs(dx);
      aligned = r.left < curRight && r.left + r.width > cur.left;
    } else if (direction === 'down') {
      if (dy <= 4) continue;
      primary = dy;
      perp = Math.abs(dx);
      aligned = r.left < curRight && r.left + r.width > cur.left;
    } else if (direction === 'left') {
      if (dx >= -4) continue;
      const sameRow = r.top < curBottom && r.top + r.height > cur.top;
      if (!sameRow && Math.abs(dy) > Math.max(cur.height, r.height) * 0.75) continue;
      primary = -dx;
      perp = Math.abs(dy);
      aligned = sameRow;
    } else {
      if (dx <= 4) continue;
      const sameRow = r.top < curBottom && r.top + r.height > cur.top;
      if (!sameRow && Math.abs(dy) > Math.max(cur.height, r.height) * 0.75) continue;
      primary = dx;
      perp = Math.abs(dy);
      aligned = sameRow;
    }

    const score = primary + perp * (aligned ? 0.35 : 2.3);
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  if (bestIdx !== -1) {
    return bestIdx;
  }

  if (!allowWrap) {
    return -1;
  }

  // Boundary wrap: left/right step sequentially across all controls so nothing is ever unreachable;
  // up/down wrap cleanly to the opposite vertical edge.
  if (direction === 'right') return (currentIndex + 1) % n;
  if (direction === 'left') return (currentIndex - 1 + n) % n;
  if (direction === 'down') return 0;
  return n - 1;
}

export function getActiveMenuScope(): ParentNode | null {
  if (typeof document === 'undefined') return null;
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(
    (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }
  );
  if (dialogs.length > 0) {
    return dialogs[dialogs.length - 1];
  }
  return document;
}

export function hasOpenMenuDialog(): boolean {
  if (typeof document === 'undefined') return false;
  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
  for (let i = 0; i < dialogs.length; i++) {
    const r = dialogs[i].getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return true;
  }
  return false;
}

function getMenuFocusables(scope: ParentNode): HTMLElement[] {
  const rawNodes = Array.from(
    scope.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [role="tab"]:not([disabled]), a[href]'
    )
  );
  return rawNodes.filter((el) => {
    if (el.tagName === 'CANVAS') return false;
    if (el.tabIndex < 0) return false;
    if (el.hasAttribute('data-botany-kind')) return false;
    if (el.closest('[data-testid="botany-glossary-tooltip"]')) return false;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none' || style.pointerEvents === 'none') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

export function clearGamepadFocusHighlight(): void {
  if (typeof document === 'undefined') return;
  const prev = document.querySelectorAll<HTMLElement>('[data-gamepad-focus="1"]');
  for (let i = 0; i < prev.length; i++) {
    delete prev[i].dataset.gamepadFocus;
  }
}

export function applyGamepadFocus(el: HTMLElement | null): boolean {
  if (!el || typeof document === 'undefined') return false;
  clearGamepadFocusHighlight();
  el.dataset.gamepadFocus = '1';
  el.focus({ preventScroll: true });
  el.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
  return true;
}

export function focusDefaultMenuControl(): boolean {
  const scope = getActiveMenuScope();
  if (!scope) return false;
  const focusables = getMenuFocusables(scope);
  if (focusables.length === 0) return false;

  const preferred =
    focusables.find((el) => el.dataset.gamepadDefault === 'true') ??
    focusables.find((el) => el.dataset.start === 'true') ??
    focusables.find(
      (el) =>
        !el.getAttribute('aria-label')?.toLowerCase().includes('sonido') &&
        !el.getAttribute('aria-label')?.toLowerCase().includes('cerrar')
    ) ??
    focusables[0];

  return applyGamepadFocus(preferred);
}

/**
 * Ensures the active menu scope has a valid visible gamepad focus without clobbering
 * an existing valid focus when React re-renders (e.g. gamepadConnected flipping true).
 */
export function ensureMenuGamepadFocus(): boolean {
  const scope = getActiveMenuScope();
  if (!scope) return false;
  const focusables = getMenuFocusables(scope);
  if (focusables.length === 0) return false;

  const existing = scope.querySelector<HTMLElement>('[data-gamepad-focus="1"]');
  if (existing && focusables.includes(existing)) {
    return true;
  }
  return focusDefaultMenuControl();
}

export function nudgeFocusedRangeInput(delta: -1 | 1): boolean {
  if (typeof document === 'undefined') return false;
  const active =
    document.querySelector<HTMLElement>('[data-gamepad-focus="1"]') ??
    document.activeElement;
  if (!(active instanceof HTMLInputElement) || active.type !== 'range') return false;

  const min = active.min !== '' ? Number(active.min) : 0;
  const max = active.max !== '' ? Number(active.max) : 1;
  const step = active.step !== '' && active.step !== 'any' ? Math.max(Number(active.step), (max - min) * 0.1) : (max - min) * 0.1;
  const current = Number(active.value);
  const next = Math.max(min, Math.min(max, Math.round((current + delta * step) * 100) / 100));
  if (next === current) return true;

  const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (nativeSetter) {
    nativeSetter.call(active, String(next));
  } else {
    active.value = String(next);
  }
  active.dispatchEvent(new Event('input', { bubbles: true }));
  active.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

export function cycleActiveDialogTab(delta: -1 | 1): boolean {
  const scope = getActiveMenuScope();
  if (!scope) return false;
  const tabs = Array.from(scope.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])')).filter(
    (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }
  );
  if (tabs.length < 2) return false;
  const currentIdx = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
  const nextIdx =
    currentIdx === -1
      ? 0
      : (currentIdx + delta + tabs.length) % tabs.length;
  tabs[nextIdx].click();
  applyGamepadFocus(tabs[nextIdx]);
  return true;
}

export function scrollActiveMenu(deltaY: number): void {
  const scope = getActiveMenuScope();
  if (!scope || Math.abs(deltaY) < 0.5) return;
  const root = scope instanceof HTMLElement ? scope : document.body;
  const scrollables = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((el) => {
    const style = getComputedStyle(el);
    return (
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight + 8
    );
  });
  const target = scrollables[0] ?? root;
  target.scrollTop += deltaY;
}

function toRects(els: readonly HTMLElement[]): SpatialRect[] {
  return els.map((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  });
}

/**
 * Spatial 2D menu focus mover for D-pad and Left Stick.
 * Respects sticky header / scrollable body / sticky footer zones (`data-menu-zone`)
 * so scrolled-below-fold controls (like expanded Relics & Mutators) are ALWAYS reachable
 * before transitioning into the sticky footer or header.
 */
export function moveDomFocus(direction: NavDirection): boolean {
  if (typeof document === 'undefined') return false;

  if ((direction === 'left' || direction === 'right') && nudgeFocusedRangeInput(direction === 'right' ? 1 : -1)) {
    return true;
  }

  const scope = getActiveMenuScope();
  if (!scope) return false;
  const focusables = getMenuFocusables(scope);
  if (focusables.length === 0) return false;

  const active =
    scope.querySelector<HTMLElement>('[data-gamepad-focus="1"]') ??
    (document.activeElement as HTMLElement | null);
  const currentIdx = active ? focusables.indexOf(active) : -1;

  if (currentIdx === -1) {
    return focusDefaultMenuControl();
  }

  // Zone-aware navigation when the dialog declares header/body/footer zones
  const zones = Array.from(scope.querySelectorAll<HTMLElement>('[data-menu-zone]'));
  if (zones.length >= 2 && active) {
    const currentZone = active.closest<HTMLElement>('[data-menu-zone]');
    const currentZoneIdx = currentZone ? zones.indexOf(currentZone) : -1;
    if (currentZone && currentZoneIdx !== -1) {
      const zoneFocusables = getMenuFocusables(currentZone);
      const localIdx = zoneFocusables.indexOf(active);
      if (localIdx !== -1) {
        const localNext = pickSpatialFocusCandidate(
          localIdx,
          toRects(zoneFocusables),
          direction,
          false
        );
        if (localNext !== -1) {
          return applyGamepadFocus(zoneFocusables[localNext]);
        }

        // At zone boundary: left/right step sequentially within full list; up/down cross cleanly between zones
        if (direction === 'right') {
          return applyGamepadFocus(focusables[(currentIdx + 1) % focusables.length]);
        }
        if (direction === 'left') {
          return applyGamepadFocus(focusables[(currentIdx - 1 + focusables.length) % focusables.length]);
        }
        const zoneStep = direction === 'down' ? 1 : -1;
        for (let step = 1; step <= zones.length; step++) {
          const nextZoneIdx = (currentZoneIdx + zoneStep * step + zones.length) % zones.length;
          const nextZoneFocusables = getMenuFocusables(zones[nextZoneIdx]);
          if (nextZoneFocusables.length > 0) {
            const target =
              direction === 'down'
                ? nextZoneFocusables[0]
                : nextZoneFocusables[nextZoneFocusables.length - 1];
            return applyGamepadFocus(target);
          }
        }
      }
    }
  }

  const nextIdx = pickSpatialFocusCandidate(currentIdx, toRects(focusables), direction, true);
  if (nextIdx < 0 || nextIdx >= focusables.length) return false;
  return applyGamepadFocus(focusables[nextIdx]);
}


