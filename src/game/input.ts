import type { Facing } from './types';

export class Input {
  private keys = new Set<string>();
  private pressed = new Set<string>();
  mouseDown: boolean = false;
  rightMouseDown: boolean = false;

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'j', 'k', 'l', 'shift'].includes(k)) {
      e.preventDefault();
    }
    if (!this.keys.has(k)) this.pressed.add(k);
    this.keys.add(k);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private onMouseDown = (e: MouseEvent) => {
    if (e.button === 0) { this.mouseDown = true; this.pressed.add('mouse0'); }
    if (e.button === 2) { this.rightMouseDown = true; this.pressed.add('mouse2'); e.preventDefault(); }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.mouseDown = false;
    if (e.button === 2) this.rightMouseDown = false;
  };

  private onContext = (e: MouseEvent) => e.preventDefault();

  private onBlur = () => {
    this.keys.clear();
    this.mouseDown = false;
    this.rightMouseDown = false;
  };

  attach(el: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    el.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    el.addEventListener('contextmenu', this.onContext);
    window.addEventListener('blur', this.onBlur);
    this.el = el;
  }

  private el: HTMLElement | null = null;

  detach(el: HTMLElement) {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    el.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    el.removeEventListener('contextmenu', this.onContext);
    window.removeEventListener('blur', this.onBlur);
  }

  down(...codes: string[]) {
    return codes.some((c) => this.keys.has(c));
  }

  pressedKey(...codes: string[]) {
    return codes.some((c) => this.pressed.has(c));
  }

  consumePresses() {
    this.pressed.clear();
  }

  moveAxis(): Facing {
    if (this.down('a', 'arrowleft')) return -1;
    if (this.down('d', 'arrowright')) return 1;
    return 0 as unknown as Facing;
  }
}
