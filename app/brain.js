let ensemble = null;
let percussions = [];
let filter = null;
let phaser = null;
let reverb = null;
let meter = null;
let fft = null;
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

// Variable pour l'animation du noise
let noiseTime = 0;

// Auto-clics aléatoires
let autoClickEnabled = false;
let nextClickTime = 0;

// Changement d'accord automatique
let lastChordChangeTime = 0;
let chordChangeBeatInterval = 4; // Changer d'accord tous les 32 temps
let baseBPM = 60; // BPM de référence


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

  // Créer un FFT pour analyser les fréquences jusqu'à 1000 Hz
  fft = new Tone.FFT(1024);
  reverb.connect(fft);

  reverb.toDestination();

  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('p5-container');
  background(244, 243, 241);
}

function draw() {
  background(244, 243, 241);

  // Auto-clics aléatoires
  if (autoClickEnabled && millis() > nextClickTime) {
    mousePressed();
    // Programmer le prochain clic entre 3 et 8 secondes
    nextClickTime = millis() + random(3000, 8000);
  }

  // Changement d'accord automatique tous les 32 temps
  if (isPlaying) {
    const beatDuration = (60 / baseBPM) * 1000; // Durée d'un temps en ms
    const chordChangeInterval = beatDuration * chordChangeBeatInterval / Math.random(0.8, 1.2); // Ajouter une légère variation

    if (millis() - lastChordChangeTime > chordChangeInterval) {
      ensemble.changeChord();
      lastChordChangeTime = millis();
      console.log('Changement d\'accord, index:', ensemble.currentChordIndex);
    }

    // Mettre à jour les volumes des voix avec Perlin noise
    ensemble.updateVoiceVolumes(noiseTime);
  }

  // Analyser les fréquences < 1000 Hz via FFT
  let freqLevel = 0;
  if (fft) {
    const values = fft.getValue();
    // Pour un FFT 1024, on a 512 bins jusqu'à Nyquist (22050 Hz)
    // Chaque bin ≈ 43 Hz, donc pour 1000 Hz on prend ~23 bins
    const freq1000Range = Math.floor(512 * (1000 / 22050));
    let freqSum = 0;
    for (let i = 0; i < freq1000Range; i++) {
      freqSum += values[i];
    }
    freqLevel = (freqSum / freq1000Range + 100) / 100; // Normaliser approximativement 0-1
    freqLevel = constrain(freqLevel, 0, 1);
  }

  // Dessiner la matrice de 10000 points (100x100)
  const cols = 100;
  const rows = 100;
  const spacingX = width / (cols + 1);
  const spacingY = height / (rows + 1);
  const pointDiameter = 5;

  // Couleur de base (aubergine-bleu pastel)
  const baseR = (60 + 150) / 2;  // 105
  const baseG = (40 + 180) / 2;  // 110
  const baseB = (80 + 200) / 2;  // 140

  // Couleur bleu foncé
  const electricR = 20;
  const electricG = 60;
  const electricB = 160;

  // Interpoler entre les couleurs selon le niveau de reverb
  const pointR = lerp(baseR, electricR, currentReverbWet);
  const pointG = lerp(baseG, electricG, currentReverbWet);
  const pointB = lerp(baseB, electricB, currentReverbWet);

  // Créer un tableau de tous les points avec leurs distances à la souris
  const points = [];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = (i + 1) * spacingX;
      const y = (j + 1) * spacingY;
      const distance = dist(x, y, mouseX, mouseY);
      points.push({ x, y, distance });
    }
  }

  // Trier par distance
  points.sort((a, b) => a.distance - b.distance);

  // Définir le rayon d'influence autour de la souris
  const maxInfluenceRadius = 400;

  // Incrémenter le temps du noise pour l'animation
  noiseTime += 0.02;

  // Dessiner les points
  noStroke();

  for (const point of points) {
    let diameter = pointDiameter;

    // Calculer l'influence basée sur la distance (plus proche = plus fort)
    if (point.distance < maxInfluenceRadius) {
      // Normaliser la distance (1 au centre, 0 au bord du rayon)
      const influence = 1 - (point.distance / maxInfluenceRadius);

      // Appliquer l'effet de taille avec gradient selon la distance
      diameter = pointDiameter + freqLevel * influence * 60; // Jusqu'à 65px au centre
    }

    // Calculer l'alpha via Perlin noise en 3D (x, y, temps)
    const noiseScale = 0.003; // Échelle du noise spatial
    const noiseValue = noise(
      point.x * noiseScale,
      point.y * noiseScale,
      noiseTime
    );

    // Mapper le noise (0-1) vers une plage d'alpha (10-255 pour contraste maximal)
    const alpha = map(noiseValue, 0, 1, 10, 255);

    fill(pointR, pointG, pointB, alpha);
    circle(point.x, point.y, diameter);
  }

  // Interpolation continue des paramètres audio
  currentFilterFreq = lerp(currentFilterFreq, targetFilterFreq, smoothing);
  currentReverbWet = lerp(currentReverbWet, targetReverbWet, smoothing);
  currentPhaserWet = lerp(currentPhaserWet, targetPhaserWet, smoothing);


  // Appliquer les valeurs interpolées aux effets
  filter.frequency.value = currentFilterFreq;
  reverb.wet.value = currentReverbWet;
  phaser.wet.value = currentPhaserWet;


  phaser.baseFrequency.value = (mouseX / mouseY) * 15; // Valeur initiale
  phaser.frequency = (mouseX / mouseY) * 5; // Valeur initiale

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
    { name: 'tone', min: 300, max: 5000 },
    { name: 'resonance', min: 1, max: 15 },
    { name: 'attack', min: 0.001, max: 0.08 }
  ];
  const angleStep = TWO_PI / params.length;

  // Dessiner les barres d'intensité pour tous les paramètres
  if (percussions.length > 0) {
    const perc = percussions[0]; // Prendre la première percussion comme référence

    params.forEach((param, i) => {
      const angle = i * angleStep - HALF_PI;
      const currentValue = perc.params[param.name];
      const normalizedValue = map(currentValue, param.min, param.max, 0, 1);
      const barLength = normalizedValue * radius;

      const x1 = centerX;
      const y1 = centerY;
      const x2 = centerX + cos(angle) * barLength;
      const y2 = centerY + sin(angle) * barLength;

      // Couleur en fonction de l'intensité
      const intensity = map(normalizedValue, 0, 1, 80, 180);
      stroke(intensity, intensity, intensity);
      strokeWeight(3);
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
    { name: 'tone', min: 300, max: 5000 },
    { name: 'resonance', min: 1, max: 15 },
    { name: 'attack', min: 0.001, max: 0.08 }
  ];

  const angleStep = TWO_PI / params.length;
  const normalizedAngle = (angle + TWO_PI) % TWO_PI;

  // Calculer l'influence pour CHAQUE paramètre en fonction de la position angulaire
  params.forEach((param, i) => {
    const paramAngle = i * angleStep;

    // Calculer la différence angulaire (la plus courte distance)
    let angleDiff = Math.abs(normalizedAngle - paramAngle);
    if (angleDiff > PI) {
      angleDiff = TWO_PI - angleDiff;
    }

    // Influence maximale si aligné avec le paramètre, minimale si à l'opposé
    // Utiliser une fonction cosinus pour une transition douce
    const influence = (Math.cos(angleDiff * 2) + 1) / 2; // 0 à 1

    // Calculer la valeur : au centre = min, vers l'extérieur dans la direction = max
    const value = map(intensity * influence, 0, 1, param.min, param.max);

    // Appliquer à toutes les percussions
    percussions.forEach(perc => {
      perc.set(param.name, value);
    });

    // Appliquer à l'ensemble oscillator (sauf pitch)
    if (param.name !== 'pitch') {
      ensemble.set(param.name, value);
    }
  });

  // Contrôle de la reverb et phaser depuis l'axe X (horizontal)
  const centerXPos = width / 2;
  const distanceFromCenter = Math.abs(mouseX - centerXPos);
  const maxDistance = width / 2;

  // Reverb augmente avec la distance du centre (0 au centre, 1 sur les bords)
  targetReverbWet = map(distanceFromCenter, 0, maxDistance, 0, 1);

  // Phaser : au centre = 0, vers la gauche = augmente jusqu'à 1
  if (mouseX < centerXPos) {
    targetPhaserWet = map(mouseX, centerXPos, 0, 0, 1);
  } else {
    targetPhaserWet = 0;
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
    lastChordChangeTime = millis(); // Initialiser le timer de changement d'accord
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
