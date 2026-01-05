class OrganicPercussion {
  constructor() {
    // Oscillateur tonal (membrane)
    this.osc = new Tone.Oscillator({
      type: 'sine',
      frequency: 150
    });

    this.oscEnv = new Tone.AmplitudeEnvelope({
      attack: 0.001,
      decay: 0.3,
      sustain: 0,
      release: 0.1
    });

    // Générateur de bruit (texture)
    this.noise = new Tone.Noise('brown');

    this.noiseEnv = new Tone.AmplitudeEnvelope({
      attack: 0.001,
      decay: 0.15,
      sustain: 0,
      release: 0.05
    });

    // Filtre résonant
    this.filter = new Tone.Filter({
      type: 'lowpass',
      frequency: 1000,
      Q: 5
    });

    // Mixeur pour oscillateur et bruit
    this.oscGain = new Tone.Gain(0.7);
    this.noiseGain = new Tone.Gain(0.3);

    // Sortie
    this.output = new Tone.Gain(0.5);

    // Connecter
    this.osc.connect(this.oscEnv);
    this.oscEnv.connect(this.oscGain);

    this.noise.connect(this.noiseEnv);
    this.noiseEnv.connect(this.noiseGain);

    this.oscGain.connect(this.filter);
    this.noiseGain.connect(this.filter);
    this.filter.connect(this.output);

    // Démarrer les sources (elles seront contrôlées par les enveloppes)
    this.osc.start();
    this.noise.start();

    // Paramètres par défaut
    this.params = {
      pitch: 150,
      decay: 0.3,
      noise: 0.3,
      tone: 1000,
      resonance: 5,
      attack: 0.001
    };
  }

  connect(destination) {
    this.output.connect(destination);
    return this;
  }

  trigger(time = '+0') {
    // Déclencher les enveloppes
    this.oscEnv.triggerAttackRelease(this.params.decay, time);
    this.noiseEnv.triggerAttackRelease(this.params.decay * 0.5, time);
  }

  // Setters pour les paramètres
  setPitch(value) {
    this.params.pitch = value;
    this.osc.frequency.rampTo(value, 0.01);
  }

  setDecay(value) {
    this.params.decay = value;
    this.oscEnv.decay = value;
    this.noiseEnv.decay = value * 0.5;
  }

  setNoise(value) {
    // value entre 0 et 1
    this.params.noise = value;
    this.oscGain.gain.rampTo(1 - value, 0.01);
    this.noiseGain.gain.rampTo(value, 0.01);
  }

  setTone(value) {
    this.params.tone = value;
    this.filter.frequency.rampTo(value, 0.01);
  }

  setResonance(value) {
    this.params.resonance = value;
    this.filter.Q.rampTo(value, 0.01);
  }

  setAttack(value) {
    this.params.attack = value;
    this.oscEnv.attack = value;
    this.noiseEnv.attack = value;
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
