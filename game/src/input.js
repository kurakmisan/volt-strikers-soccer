// VOLT STRIKERS — input: keyboard movement + shooting/passing, mouse clicks on
// menus and on teammates to pass, penalty aiming. Pure state updates; the loop
// in main.js reads the held-key set each frame.
export function createInput() {
  return {
    keys: new Set(),
    mx: 0, my: 0,           // movement vector -1..1 (from WASD/arrows)
    sprint: false,
    shootHeld: false,
    mouseX: 0, mouseY: 0,
    clicked: null,          // {x, y} consumed by main.js once per frame
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  Space: 'shoot',
};

export function keyDown(input, code) {
  const action = KEYMAP[code];
  if (action) {
    input.keys.add(action);
    if (action === 'shoot') input.shootHeld = true;
    if (action === 'sprint') input.sprint = true;
    recomputeMove(input);
    return action;
  }
  return code; // pass through for menu keys (KeyP, KeyR, KeyM, Enter, Escape, KeyX, Tab)
}

export function keyUp(input, code) {
  const action = KEYMAP[code];
  if (action) {
    input.keys.delete(action);
    if (action === 'shoot') input.shootHeld = false;
    if (action === 'sprint') input.sprint = false;
    recomputeMove(input);
  }
}

function recomputeMove(input) {
  const k = input.keys;
  input.mx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0);
  input.my = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
}

export function mouseMove(input, x, y) {
  input.mouseX = x;
  input.mouseY = y;
}

export function mouseClick(input, x, y) {
  input.clicked = { x, y };
}
