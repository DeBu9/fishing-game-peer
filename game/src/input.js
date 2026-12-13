// Keyboard and mouse, normalised: held keys, fresh presses, and pointer
// position in the game's 1280x720 logical space however the canvas is
// letterboxed into the window.

export class Input {
  constructor(canvas, view) {
    this.canvas = canvas;
    this.view = view; // {scale, ox, oy} maintained by main's resize
    this.held = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.pointer = { x: 640, y: 360, down: false, pressed: false, released: false };
    this.anyGesture = false;

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(e.code);
        this.anyGesture = true;
      }
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
      this.released.add(e.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.pointer.down = false;
    });

    const toLogical = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left - view.ox) / view.scale,
        y: (e.clientY - rect.top - view.oy) / view.scale,
      };
    };
    canvas.addEventListener('pointermove', (e) => {
      const p = toLogical(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const p = toLogical(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.pressed = true;
      this.anyGesture = true;
      canvas.setPointerCapture(e.pointerId);
    });
    const up = (e) => {
      const p = toLogical(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      if (this.pointer.down) this.pointer.released = true;
      this.pointer.down = false;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }

  // The one-button verb (cast / hook / reel) lives on Space and the mouse.
  get actionHeld() { return this.held.has('Space') || this.pointer.down; }
  get actionPressed() { return this.pressed.has('Space') || this.pointer.pressed; }
  get actionReleased() { return this.released.has('Space') || this.pointer.released; }

  get lean() {
    let v = 0;
    if (this.held.has('KeyA') || this.held.has('ArrowLeft')) v -= 1;
    if (this.held.has('KeyD') || this.held.has('ArrowRight')) v += 1;
    return v;
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  // Called at the end of each frame: edges live for exactly one update.
  endFrame() {
    this.pressed.clear();
    this.released.clear();
    this.pointer.pressed = false;
    this.pointer.released = false;
  }
}
