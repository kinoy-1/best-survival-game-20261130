// Emberfall Vale — input: keyboard and mouse, kept in one place so the
// game loop never touches a DOM event directly. WASD or arrows to walk,
// mouse to aim, click or Space to gather and to loose arrows, E to tend
// the hearth, 1–4 to build, Q to eat, F for Ember Surge, B for the build
// menu, M to mute, P to pause.

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    aimX: 0, aimY: 0, // world coordinates of the mouse
    mouseX: 0, mouseY: 0, // screen coordinates of the mouse
    mouseDown: false,
    clicked: false, // consumed by the game loop each frame
    pressedKeys: new Set(), // keys pressed since last frame, consumed
    camera: { x: 0, y: 0 },
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function updateAim(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.aimX = input.camera.x + input.mouseX * scaleX;
    input.aimY = input.camera.y + input.mouseY * scaleY;
  }

  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) {
      input[keyMap[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') e.preventDefault();
    if (!e.repeat) input.pressedKeys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) input[keyMap[e.code]] = false;
  });
  canvas.addEventListener('mousemove', updateAim);
  canvas.addEventListener('mousedown', (e) => {
    updateAim(e);
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.consumePressed = function (code) {
    if (input.pressedKeys.has(code)) {
      input.pressedKeys.delete(code);
      return true;
    }
    return false;
  };

  input.endFrame = function () {
    input.pressedKeys.clear();
    input.clicked = false;
  };

  input.setCamera = function (x, y) {
    input.camera.x = x;
    input.camera.y = y;
  };

  return input;
}
