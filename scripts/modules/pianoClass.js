import { Key } from '../modules/keyClass.js';

class Piano {
  constructor(numOfKeys, startKey) {
    this.audioCtx = new AudioContext();
    this.powerBtn = document.querySelector('.power-btn');
    this.volumeSldr = document.querySelector('.volume-slider');
    this.container = document.querySelector('.keyboard-container');
    this.entireContainer = document.querySelector('.piano-container');
    this.numOfKeys = numOfKeys;
    this.startKey = startKey;
    this.numberOfAudioFiles = 0;
    this.keys = {};
    this.pairs = [];
    this.init();
  }

  powerToggle() {
    this.powerBtn.classList.contains('on')
      ? this.audioCtx.resume()
      : this.audioCtx.suspend();
  }

  buildMasterGain() {
    this.masterGain = this.audioCtx.createGain();
    this.masterGain.connect(this.audioCtx.destination);
    this.updateMasterGain();
    this.powerBtn.addEventListener('click', () => {
      this.powerBtn.classList.toggle('on');
      this.powerToggle();
    });
    this.volumeSldr.addEventListener('change', () => {
      this.updateMasterGain();
    });
  }

  updateMasterGain() {
    this.masterGain.gain.value = Math.pow(this.volumeSldr.value / 100, 2);
  }

  buildKeys() {
    const endingKey = this.startKey + this.numOfKeys;
    for (let i = this.startKey; i < endingKey; i++) {
      const key = new Key(i, this);
      this.keys[i] = key;
    }
  }

  createContainer() {
    const pairContainer = document.createElement('div');
    pairContainer.classList.add('key-pair-container');
    return pairContainer;
  }

  addKeys() {
    const keys = Object.values(this.keys);
    keys.forEach((key) => {
      let pairContainer;
      if (key.element.classList.contains('white-key')) {
        pairContainer = this.createContainer();
        this.pairs.push(pairContainer);
      }
      if (key.element.classList.contains('black-key')) {
        pairContainer = this.pairs[this.pairs.length - 1];
      }
      pairContainer.appendChild(key.element);
      this.container.appendChild(pairContainer);
    });
  }

  // Finds the piano Key under a screen point (black keys sit on top of white keys)
  keyAtPoint(x, y) {
    const element = document.elementFromPoint(x, y);
    const keyElement = element && element.closest('.key');
    if (!keyElement || !this.container.contains(keyElement)) {
      return null;
    }
    return keyElement.creator;
  }

  // True if any active pointer other than pointerId is holding key
  isHeldByOtherPointer(key, pointerId) {
    for (const [id, heldKey] of this.activePointers) {
      if (id !== pointerId && heldKey === key) {
        return true;
      }
    }
    return false;
  }

  // Moves pointerId from whatever key it holds to newKey (null = no key)
  movePointerTo(pointerId, newKey) {
    const oldKey = this.activePointers.get(pointerId) || null;
    if (oldKey === newKey) {
      return;
    }

    if (newKey) {
      this.activePointers.set(pointerId, newKey);
    } else {
      this.activePointers.delete(pointerId);
    }

    if (oldKey && !this.isHeldByOtherPointer(oldKey, pointerId)) {
      oldKey.liftedKey();
    }
    if (newKey && !this.isHeldByOtherPointer(newKey, pointerId)) {
      newKey.pressedKey();
    }
  }

  // Mouse, touch and pen input. Each pointer (finger) is tracked separately, so
  // chords work and sliding a finger across the keys plays each key in turn.
  addPointerControl() {
    this.activePointers = new Map();

    this.container.addEventListener('pointerdown', (evt) => {
      if (evt.pointerType === 'mouse' && evt.button !== 0) {
        return;
      }
      evt.preventDefault();
      // Touch pointers are implicitly captured by the element first touched;
      // release so the pointer can slide onto other keys
      if (evt.target.hasPointerCapture(evt.pointerId)) {
        evt.target.releasePointerCapture(evt.pointerId);
      }
      this.movePointerTo(evt.pointerId, this.keyAtPoint(evt.clientX, evt.clientY));
    });

    document.addEventListener('pointermove', (evt) => {
      if (!this.activePointers.has(evt.pointerId)) {
        return;
      }
      this.movePointerTo(evt.pointerId, this.keyAtPoint(evt.clientX, evt.clientY));
    });

    const release = (evt) => this.movePointerTo(evt.pointerId, null);
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);

    // iOS Safari can still double-tap zoom despite touch-action: none, so cancel
    // the browser's own touch handling. Pointer events fire before these, so
    // key presses are unaffected. Must be non-passive to allow preventDefault.
    const cancelTouch = (evt) => evt.preventDefault();
    this.container.addEventListener('touchstart', cancelTouch, { passive: false });
    this.container.addEventListener('touchend', cancelTouch, { passive: false });

    // Stop long-press from opening a context menu on the keys
    this.container.addEventListener('contextmenu', (evt) => evt.preventDefault());
  }

  // Marks key pairs outside low..high (MIDI, inclusive) with .out-of-range, plus
  // one white key of padding on each side. CSS decides whether to hide them
  // (the phone layout does; the desktop layout shows the full keyboard).
  setVisibleRange(low, high) {
    const whiteIndexes = this.pairs.map((pair) => pair.firstElementChild.creator.midi);
    // Each pair is a white key plus the black key above it, so a pair "covers"
    // from its white key up to the next pair's white key
    let first = whiteIndexes.findIndex((midi, i) => (whiteIndexes[i + 1] ?? Infinity) > low);
    let last = whiteIndexes.findLastIndex((midi) => midi <= high);
    first = Math.max(first - 1, 0);
    last = Math.min(last + 1, this.pairs.length - 1);
    this.pairs.forEach((pair, i) => {
      pair.classList.toggle('out-of-range', i < first || i > last);
    });
  }

  init() {
    this.audioCtx.suspend();
    this.buildMasterGain();
    this.buildKeys();
    this.addKeys();
    this.addPointerControl();
    document
      .querySelector(':root')
      .style.setProperty('--num_of_keyContainers', this.pairs.length);
  }
}

export { Piano };
