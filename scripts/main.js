import { Piano } from './modules/pianoClass.js';
import { Melody } from './modules/melodyClass.js';
import { player } from './modules/player.js';
import { computerKeyboardInput } from './modules/computerKeyboardInput.js';
import teacher from './modules/teacher.js';
import { score } from './modules/score.js';

const newGestureButton = document.querySelector('.newGesture-btn');
const playButton = document.querySelector('.play-btn');
const keyboardButton = document.querySelector('.keyboard-btn');
const tonicLetter = document.querySelector('#tonic-letter');
const tonicOctave = document.querySelector('#tonic-octave');

// MIDI 24 (C1) to 108 (C8). Melodies span tonic -5 to tonic +12 semitones, and
// the tonic menus allow MIDI 36-95, so every melody note needs 31-107.
player.piano = new Piano(85, 24);

newGestureButton.addEventListener('click', () => {
  teacher.ignore();
  teacher.clearQuestion();
  teacher.clearFeedback();

  const melody = new Melody();
  if (!melody.isValid) {
    player.melody = null;
    teacher.showMessage(
      'No melody fits these settings. Check at least one gesture.'
    );
    return;
  }
  teacher.setQuestion(melody);
  player.melody = melody;

  player.playMelody();
  const waitTime = Math.round(melody.notes.at(-2).endTime * 1000);

  const waitForGesture = setTimeout(() => {
    teacher.listen();
    clearTimeout(waitForGesture);
  }, waitTime);
});

playButton.addEventListener('click', () => {
  player.playMelody();
});

keyboardButton.addEventListener('click', () => {
  keyboardButton.classList.toggle('hot');
  if (keyboardButton.classList.contains('hot')) {
    computerKeyboardInput.on();
  } else {
    computerKeyboardInput.off();
  }
});

// Melodies span tonic -5 to tonic +12 semitones (see sequences.js); the phone
// layout only shows that part of the keyboard
const updateKeyboardRange = () => {
  score.getTonic();
  player.piano.setVisibleRange(score.tonic - 5, score.tonic + 12);
};

tonicLetter.addEventListener('change', computerKeyboardInput.reset);
tonicOctave.addEventListener('change', computerKeyboardInput.reset);
tonicLetter.addEventListener('change', updateKeyboardRange);
tonicOctave.addEventListener('change', updateKeyboardRange);
updateKeyboardRange();

// Phone layout: settings live in a full-screen panel
const settingsButton = document.querySelector('.settings-btn');
const settingsCloseButton = document.querySelector('.settings-close');
settingsButton.addEventListener('click', () => {
  document.body.classList.add('settings-open');
});
settingsCloseButton.addEventListener('click', () => {
  document.body.classList.remove('settings-open');
});

computerKeyboardInput.connect(player.piano);
