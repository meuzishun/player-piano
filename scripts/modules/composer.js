// The composer looks at the gestures selected, the number of gestures needed, and whether or not they should match ends
// TODO: Give more options for choices... matched ends is one.  What about matched starts?  No repeats?
import { pitchSequences } from './sequences.js';

const MAX_GESTURES = 8;

const composer = {
  gestureBoxes: document.querySelectorAll('.gesture-box'),
  numberOfGestures: document.querySelector('#gesture-num'),
  matchedBox: document.querySelector('#matched-checkbox'),
  gatherGestures: function () {
    this.possibleGestures = [];
    this.gestureBoxes.forEach((box) => {
      if (box.checked) {
        let gestures = pitchSequences[box.dataset.mode][box.dataset.gesture];
        gestures.forEach((gesture) => this.possibleGestures.push(gesture));
      }
    });
  },
  readNumberOfGestures: function () {
    const n = parseInt(this.numberOfGestures.value, 10);
    const clamped = Number.isNaN(n) ? 1 : Math.min(Math.max(n, 1), MAX_GESTURES);
    this.numberOfGestures.value = clamped;
    return clamped;
  },
  pickRandomGesture: function (pool) {
    let len = pool.length;
    let randomIndex = Math.floor(Math.random() * len);
    return pool[randomIndex];
  },
  // Gestures allowed to follow a gesture ending on lastPitch
  // (null lastPitch = first gesture, anything goes)
  candidatesAfter: function (lastPitch, matched) {
    if (lastPitch === null) {
      return this.possibleGestures;
    }
    return this.possibleGestures.filter((gesture) =>
      matched ? gesture[0] === lastPitch : gesture[0] !== lastPitch
    );
  },
  // Picks gestures one at a time, only choosing a gesture if a full chain of the
  // requested length can still be completed after it. Returns false if the
  // selected gestures can't make a chain that long (e.g. none checked, or
  // "Matched Ends" with gestures whose ends never meet).
  pickRandomGestures: function () {
    this.gatherGestures();
    const numberOfGestures = this.readNumberOfGestures();
    const matched = this.matchedBox.checked;
    this.chosenGestures = [];

    // canFinish(lastPitch, remaining): can `remaining` more gestures follow?
    const memo = new Map();
    const canFinish = (lastPitch, remaining) => {
      if (remaining === 0) {
        return true;
      }
      const memoKey = `${lastPitch}:${remaining}`;
      if (!memo.has(memoKey)) {
        memo.set(
          memoKey,
          this.candidatesAfter(lastPitch, matched).some((gesture) =>
            canFinish(gesture.at(-1), remaining - 1)
          )
        );
      }
      return memo.get(memoKey);
    };

    let lastPitch = null;
    for (let remaining = numberOfGestures; remaining > 0; remaining--) {
      const viable = this.candidatesAfter(lastPitch, matched).filter(
        (gesture) => canFinish(gesture.at(-1), remaining - 1)
      );
      if (viable.length === 0) {
        this.chosenGestures = [];
        return false;
      }
      const choice = this.pickRandomGesture(viable);
      this.chosenGestures.push(choice);
      lastPitch = choice.at(-1);
    }
    return true;
  },
};

export { composer, MAX_GESTURES };
