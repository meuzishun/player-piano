// The player can of course play notes, melodies, chords, progressions, etc... but also schedules a melody (sequence of notes with MIDI pitch numbers and beat durations) by giving each note a start and end time relative to a GO point

const player = {
  piano: null,
  melody: null,
  showAnswer: document.querySelector('#show-answer-checkbox'),
  bpm: document.querySelector('#tempo-field'),
  // Reads the tempo field, clamped to its min/max (falls back to 72 if empty or invalid)
  readBpm() {
    const min = +this.bpm.min;
    const max = +this.bpm.max;
    const bpm = parseFloat(this.bpm.value);
    const clamped = Number.isFinite(bpm) ? Math.min(Math.max(bpm, min), max) : 72;
    this.bpm.value = clamped;
    return clamped;
  },
  bpmToMilliseconds() {
    const bpm = this.readBpm();
    if (this.melody.score.meter === 'simple') {
      this.beatLength = 60 / bpm;
    }
    if (this.melody.score.meter === 'compound') {
      this.beatLength = 20 / bpm;
    }
  },
  schedule() {
    this.bpmToMilliseconds();
    let start = 0;
    //TODO: Use .reduce here... simpler
    this.melody.notes.forEach((note) => {
      note.realDuration = note.duration * this.beatLength;
      note.startTime = start;
      note.endTime = start + note.realDuration;
      start = note.endTime;
    });
  },
  playNote: function (note, now) {
    const key = this.piano.keys[note.pitch];

    if (this.showAnswer.checked) {
      this.lightNote(note, key);
    }

    key.playPitch(now + note.startTime);
    key.silencePitch(now + note.endTime);
  },
  playMelody: function () {
    if (!this.melody || this.melody.notes.length === 0) {
      return;
    }
    const now = this.piano.audioCtx.currentTime;
    this.schedule();
    this.melody.notes.forEach((note) => this.playNote(note, now));
  },
  lightNote: function (note, key) {
    const startTime = note.startTime * 1000;
    const endTime = note.endTime * 1000;

    let startTimer = setTimeout(function () {
      key.pressedColor();
      clearTimeout(startTimer);
    }, startTime);

    let endTimer = setTimeout(function () {
      key.liftedColor();
      clearTimeout(endTimer);
    }, endTime);
  },
};

export { player };
