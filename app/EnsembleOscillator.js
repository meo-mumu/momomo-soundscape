class EnsembleOscillator {
  constructor() {
    this.numVoices = 8;
    this.voices = [];
    this.meters = [];
    this.spread = 0.1; // Detune spread
    this.baseFreq = 432;

    // Accord à la Debussy : pentatonique avec extensions (9ème, 13ème)
    // Intervalles en demi-tons depuis la fondamentale
    this.debussyChord = [
      0,    // Fondamentale (A)
      2,    // 9ème (B)
      4,    // 3ème majeure (C#)
      7,    // 5ème (E)
      9,    // 6ème/13ème (F#)
      11,   // 7ème majeure (G#)
      12,   // Octave (A)
      14    // 9ème haute (B)
    ];

    // Créer les voix
    for (let i = 0; i < this.numVoices; i++) {
      const detune = (i - this.numVoices / 2) * this.spread;

      const voice = new Tone.Synth({
        oscillator: {
          type: 'sine'
        },
        envelope: {
          attack: 0.1,
          decay: 0.2,
          sustain: 0.8,
          release: 1
        }
      });

      voice.detune.value = detune;

      this.voices.push(voice);
    }

    // Créer les meters pour chaque voix
    for (let i = 0; i < this.numVoices; i++) {
      const meter = new Tone.Meter();
      this.meters.push(meter);
    }

    // Effets de traitement
    this.chorus = new Tone.Chorus({
      frequency: 0.5,
      delayTime: 3.5,
      depth: 0.7,
      wet: 0.3
    }).start();

    this.distortion = new Tone.Distortion({
      distortion: 0.2,
      wet: 0.3
    });

    this.output = new Tone.Gain(0.212); // Réduit de 3dB

    // Connecter les voix aux meters ET aux effets
    this.voices.forEach((voice, i) => {
      voice.fan(this.meters[i], this.distortion);
    });

    this.distortion.connect(this.chorus);
    this.chorus.connect(this.output);
  }

  connect(destination) {
    this.output.connect(destination);
    return this;
  }

  triggerAttack(freq) {
    this.baseFreq = freq;
    this.voices.forEach((voice, i) => {
      // Calculer la fréquence pour chaque voix selon l'accord de Debussy
      // Formule: freq * 2^(semitones/12)
      const semitones = this.debussyChord[i];
      const voiceFreq = freq * Math.pow(2, semitones / 12);

      // Légère variation de timing pour créer l'effet d'ensemble
      const delay = i * 0.01;
      voice.triggerAttack(voiceFreq, `+${delay}`);
    });
  }

  triggerRelease() {
    this.voices.forEach((voice, i) => {
      const delay = i * 0.002;
      voice.triggerRelease(`+${delay}`);
    });
  }

  setSpread(value) {
    this.spread = value;
    this.voices.forEach((voice, i) => {
      const detune = (i - this.numVoices / 2) * this.spread;
      voice.detune.rampTo(detune, 0.1);
    });
  }

  setDistortion(value) {
    this.distortion.wet.rampTo(value, 0.1);
  }

  setChorus(value) {
    this.chorus.wet.rampTo(value, 0.1);
  }

  getVoiceLevels() {
    return this.meters.map(meter => meter.getValue());
  }
}
