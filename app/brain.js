let ensemble = null;
let percussions = [];
let filter = null;
let phaser = null;
let reverb = null;
let meter = null;
let isPlaying = false;

// Variables pour l'interpolation des paramètres
let targetFilterFreq = 5000;
let currentFilterFreq = 5000;
let targetReverbWet = 0;
let currentReverbWet = 0;
let targetPhaserWet = 0;
let currentPhaserWet = 0;
let smoothing = 0.1;

// Variables pour la rotation des cercles
let rotationAngle = 0;
let targetRotationSpeed = 0;
let currentRotationSpeed = 0;
let rotationSmoothing = 0.05;


function setup() {
  // Créer le filtre passe-bas
  filter = new Tone.Filter({
    type: 'lowpass',
    frequency: 5000,
    rolloff: -24,
    Q: 0
  });
  phaser = new Tone.Phaser({
    frequency: 0.5,
    octaves: 3,
    baseFrequency: 350
  }); 

  // Créer la reverb
  reverb = new Tone.Reverb({
    decay: 3,
    wet: 0
  });

  // Créer l'Ensemble Oscillator et connecter les effets
  ensemble = new EnsembleOscillator();
  ensemble.connect(filter);

  // Créer 4 percussions organiques avec BPM variés (±35 BPM)
  const baseBPM = 60;
  const bpmVariations = [-35, -15, 15, 35];

  for (let i = 0; i < 4; i++) {
    const perc = new OrganicPercussion();
    perc.connect(phaser);
    perc.bpm = baseBPM + bpmVariations[i];
    perc.noiseOffset = i * 100; // Offset différent pour chaque Perlin noise
    percussions.push(perc);
  }

  filter.connect(phaser);
  phaser.connect(reverb);

  // Créer un meter pour mesurer l'amplitude
  meter = new Tone.Meter();
  reverb.connect(meter);
  reverb.toDestination();

  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('p5-container');
  background(244, 243, 241);
}

function draw() {
  background(244, 243, 241);

  // Interpolation continue des paramètres audio
  currentFilterFreq = lerp(currentFilterFreq, targetFilterFreq, smoothing);
  currentReverbWet = lerp(currentReverbWet, targetReverbWet, smoothing);
  currentPhaserWet = lerp(currentPhaserWet, targetPhaserWet, smoothing);

  // Appliquer les valeurs interpolées aux effets
  filter.frequency.value = currentFilterFreq;
  reverb.wet.value = currentReverbWet;
  phaser.wet.value = currentPhaserWet;

  // Dessiner le cercle vert pastel au centre
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = 450;

  noFill();
  stroke(150, 200, 170); // Vert pastel mate
  strokeWeight(2);
  circle(centerX, centerY, radius * 2);

  // Dessiner la croix pour filtre et reverb (plus grande que le cercle)
  const crossExtension = 100;
  stroke(200, 150, 200); // Violette rose pastel mate
  strokeWeight(2);
  // Ligne verticale (filtre)
  line(centerX, centerY - radius - crossExtension, centerX, centerY + radius + crossExtension);
  // Ligne horizontale (reverb)
  line(centerX - radius - crossExtension, centerY, centerX + radius + crossExtension, centerY);

  // Afficher les labels pour filtre et reverb
  fill(200, 150, 200);
  noStroke();
  textFont('Courier New');
  textSize(16);
  textStyle(BOLD);
  textAlign(CENTER, CENTER);
  // Filter (en haut)
  text('filter', centerX, centerY - radius - crossExtension - 20);
  // Reverb (à droite)
  text('reverb', centerX + radius + crossExtension + 40, centerY);

  // Afficher les paramètres autour du cercle
  const params = [
    { name: 'pitch', min: 50, max: 500 },
    { name: 'decay', min: 0.05, max: 1.5 },
    { name: 'noise', min: 0, max: 1 },
    { name: 'tone', min: 300, max: 5000 },
    { name: 'resonance', min: 1, max: 15 },
    { name: 'attack', min: 0.001, max: 0.08 }
  ];
  const angleStep = TWO_PI / params.length;

  // Dessiner les barres d'intensité
  if (percussions.length > 0) {
    const perc = percussions[0]; // Prendre la première percussion comme référence
    stroke(120, 120, 120); // Gris
    strokeWeight(3);

    params.forEach((param, i) => {
      const angle = i * angleStep - HALF_PI;
      const currentValue = perc.params[param.name];
      const normalizedValue = map(currentValue, param.min, param.max, 0, 1);
      const barLength = normalizedValue * radius;

      const x1 = centerX;
      const y1 = centerY;
      const x2 = centerX + cos(angle) * barLength;
      const y2 = centerY + sin(angle) * barLength;

      line(x1, y1, x2, y2);
    });
  }

  // Afficher les noms des paramètres
  fill(60, 60, 60); // Gris foncé
  noStroke();
  textFont('Courier New');
  textSize(16);
  textAlign(CENTER, CENTER);

  params.forEach((param, i) => {
    const angle = i * angleStep - HALF_PI; // Commencer en haut
    const x = centerX + cos(angle) * (radius + 40);
    const y = centerY + sin(angle) * (radius + 40);
    text(param.name, x, y);
  });
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function mouseMoved() {
  // Contrôle des percussions via position de la souris par rapport au centre
  const centerX = width / 2;
  const centerY = height / 2;

  // Calculer l'angle et la distance depuis le centre
  const dx = mouseX - centerX;
  const dy = mouseY - centerY;
  const angle = atan2(dy, dx) + HALF_PI; // Ajuster pour commencer en haut
  const distance = dist(mouseX, mouseY, centerX, centerY);
  const maxRadius = 450;

  // Normaliser la distance (0 à 1)
  const intensity = constrain(distance / maxRadius, 0, 1);

  // Paramètres et leurs plages
  const params = [
    { name: 'pitch', min: 50, max: 500 },
    { name: 'decay', min: 0.05, max: 1.5 },
    { name: 'noise', min: 0, max: 1 },
    { name: 'tone', min: 300, max: 5000 },
    { name: 'resonance', min: 1, max: 15 },
    { name: 'attack', min: 0.001, max: 0.08 }
  ];

  // Trouver le paramètre le plus proche de l'angle
  const angleStep = TWO_PI / params.length;
  const normalizedAngle = (angle + TWO_PI) % TWO_PI;
  const paramIndex = Math.floor(normalizedAngle / angleStep);
  const param = params[paramIndex];

  // Calculer la valeur en fonction de l'intensité
  const value = map(intensity, 0, 1, param.min, param.max);

  // Appliquer à toutes les percussions
  percussions.forEach(perc => {
    perc.set(param.name, value);
  });

  // Contrôle du phaser et reverb depuis l'axe X (horizontal)
  const centerXPos = width / 2;

  if (mouseX > centerXPos) {
    // Droite : reverb de 0 à 1
    targetReverbWet = map(mouseX, centerXPos, width, 0, 1);
    targetPhaserWet = 0; // Pas de phaser
  } else {
    // Gauche : phaser de 0 à 1
    targetPhaserWet = map(mouseX, centerXPos, 0, 0, 1);
    targetReverbWet = 0; // Pas de reverb
  }
}

function mousePressed() {
  // Démarrer le contexte audio au premier clic
  if (Tone.context.state !== 'running') {
    Tone.start();
    console.log('Audio context started');
  }


  // Toggle le son continu sur tout l'écran
  if (isPlaying) {
    ensemble.triggerRelease();
    isPlaying = false;
    console.log('Stopping Ensemble Oscillator and Percussions');
  } else {
    ensemble.triggerAttack(432);
    isPlaying = true;
    // Démarrer toutes les percussions
    percussions.forEach((perc, i) => {
      scheduleNextPercussion(perc);
    });
    console.log('Playing Ensemble Oscillator and 4 Percussions');
  }
}

function scheduleNextPercussion(perc) {
  // Calculer le délai basé sur le BPM et le Perlin noise
  const baseDelay = (60 / perc.bpm) * 1000; // Convertir BPM en ms
  const noiseValue = noise(perc.noiseOffset);
  const variation = (noiseValue - 0.5) * 0.2; // ±10% de variation
  const delay = baseDelay * (1 + variation);
  perc.noiseOffset += 0.1; // Avancer dans le bruit

  setTimeout(() => {
    if (isPlaying) {
      perc.trigger();
      scheduleNextPercussion(perc); // Programmer le suivant seulement si on joue
    }
  }, delay);
}

console.log('Brain initialized');
console.log('Tone.js version:', Tone.version);
