class EnsembleOscillator {
  constructor() {
    this.numVoices = 8;
    this.voices = [];
    this.meters = [];
    this.spread = 0.1; // Detune spread
    this.baseFreq = 432;

    // 5 accords à la Debussy : pentatonique avec extensions (9ème, 13ème)
    // Intervalles en demi-tons depuis la fondamentale
    this.debussyChords = [
      // Accord 1: Amaj13
      [0, 2, 4, 7, 9, 11, 12, 14],

      // Accord 2: Dmaj9add13
      [5, 7, 9, 12, 14, 16, 17, 19],

      // Accord 3: Emaj9
      [4, 6, 8, 11, 13, 16, 18, 20],

      // Accord 4: Fmaj7#11add9
      [8, 10, 12, 15, 17, 19, 20, 22],

      // Accord 5: Cmaj9add6
      [3, 5, 7, 10, 12, 14, 15, 17]
    ];

    this.currentChordIndex = 0;
    this.playedChords = [];
    this.currentChord = this.debussyChords[0];

    // Offsets Perlin noise pour chaque voix
    this.voiceNoiseOffsets = [];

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
      this.voiceNoiseOffsets.push(i * 100); // Offset différent pour chaque voix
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

    this.output = new Tone.Gain(0.15); // Réduit de 6dB

    // Connecter les voix aux meters ET aux effets
    this.voices.forEach((voice, i) => {
      voice.fan(this.meters[i], this.distortion);
    });

    this.distortion.connect(this.chorus);
    this.chorus.connect(this.output);

    // Paramètres par défaut (alignés avec les plages de brain.js)
    this.params = {
      pitch: 432,      // 50-500 (démarre à 432Hz)
      decay: 0.3,      // 0.05-1.5
      noise: 0.3,      // 0-1
      tone: 1000,      // 300-5000
      resonance: 5,    // 1-15
      attack: 0.01     // 0.001-0.08
    };
  }

  connect(destination) {
    this.output.connect(destination);
    return this;
  }

  triggerAttack(freq) {
    this.baseFreq = freq;
    this.voices.forEach((voice, i) => {
      // Calculer la fréquence pour chaque voix selon l'accord actuel
      // Formule: freq * 2^(semitones/12)
      const semitones = this.currentChord[i];
      const voiceFreq = freq * Math.pow(2, semitones / 12);

      // Légère variation de timing pour créer l'effet d'ensemble
      const delay = i * 0.01;
      voice.triggerAttack(voiceFreq, `+${delay}`);
    });
  }

  // Changer l'accord (sélection aléatoire sans remise)
  changeChord() {
    // Si tous les accords ont été joués, réinitialiser
    if (this.playedChords.length === this.debussyChords.length) {
      this.playedChords = [];
    }

    // Trouver les accords non joués
    const availableIndices = [];
    for (let i = 0; i < this.debussyChords.length; i++) {
      if (!this.playedChords.includes(i)) {
        availableIndices.push(i);
      }
    }

    // Choisir un accord aléatoire parmi les disponibles
    const randomIndex = Math.floor(Math.random() * availableIndices.length);
    this.currentChordIndex = availableIndices[randomIndex];
    this.playedChords.push(this.currentChordIndex);
    this.currentChord = this.debussyChords[this.currentChordIndex];

    // Si l'ensemble joue, mettre à jour les fréquences
    this.voices.forEach((voice, i) => {
      const semitones = this.currentChord[i];
      const voiceFreq = this.baseFreq * Math.pow(2, semitones / 12);
      voice.frequency.rampTo(voiceFreq, 0.5); // Transition douce de 0.5s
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

  // Mettre à jour le volume de chaque voix avec Perlin noise
  updateVoiceVolumes(noiseTime) {
    this.voices.forEach((voice, i) => {
      // Utiliser le noise avec un offset différent pour chaque voix
      const noiseValue = noise(this.voiceNoiseOffsets[i] + noiseTime);

      // Mapper le noise (0-1) vers une plage de volume (0.5-1.0)
      const volume = map(noiseValue, 0, 1, 0.5, 1.0);

      // Appliquer le volume (en dB)
      const volumeDb = 20 * Math.log10(volume);
      voice.volume.rampTo(volumeDb, 0.05);

      // Avancer l'offset
      this.voiceNoiseOffsets[i] += 0.01;
    });
  }

  // Setters pour les paramètres
  setPitch(value) {
    this.params.pitch = value;
    this.baseFreq = value;
    // Mettre à jour les fréquences en temps réel si l'ensemble joue
    this.voices.forEach((voice, i) => {
      const semitones = this.debussyChord[i];
      const voiceFreq = value * Math.pow(2, semitones / 12);
      voice.frequency.rampTo(voiceFreq, 0.01);
    });
  }

  setDecay(value) {
    this.params.decay = value;
    this.voices.forEach(voice => {
      voice.envelope.release = value;
    });
  }

  setNoise(value) {
    // value entre 0 et 1 - contrôle la distortion
    this.params.noise = value;
    this.distortion.wet.rampTo(value, 0.01);
  }

  setTone(value) {
    // value entre 300-5000 - mapper vers spread 0-1
    this.params.tone = value;
    const normalizedSpread = (value - 300) / (5000 - 300);
    this.setSpread(normalizedSpread);
  }

  setResonance(value) {
    // value entre 1-15 - mapper vers chorus wet 0-1
    this.params.resonance = value;
    const normalizedWet = (value - 1) / (15 - 1);
    this.chorus.wet.rampTo(normalizedWet, 0.01);
  }

  setAttack(value) {
    this.params.attack = value;
    this.voices.forEach(voice => {
      voice.envelope.attack = value;
    });
  }

  // Setter général
  set(param, value) {
    switch(param) {
      case 'pitch': this.setPitch(value); break;
      case 'decay': this.setDecay(value); break;
      case 'noise': this.setNoise(value); break;
      case 'tone': this.setTone(value); break;
      case 'resonance': this.setResonance(value); break;
      case 'attack': this.setAttack(value); break;
    }
  }
}
