# Projet Creative Coding : Générateur d'événements sonores par algorithme génétique

## Contexte
Application web de creative coding combinant synthèse audio et visualisation générative. L'objectif est de créer un système d'évolution artificielle qui génère des séquences sonores évoluant au fil des générations.

## Stack technique
- **Audio** : Tone.js (synthèse, filtres, effets, scheduling)
- **Visuel** : p5.js (interface, visualisation des chromosomes et fitness)
- **Architecture** : ES6 modules, classes

## Architecture du système génétique

### Gene
Représente un événement sonore unique avec les paramètres :
- `pitch` (MIDI 36-84)
- `duration` (0.1 - 1s)
- `velocity` (0-1)
- `pan` (-1 à 1)
- `filterFreq` (200-2200 Hz)
- `attack`, `release` (enveloppe)

Méthodes : `clone()`, `mutate(rate, intensity)`

### Chromosome
Séquence de gènes formant une phrase musicale.
- Longueur variable (4-16 gènes)
- Propriété `fitness` calculée

Méthodes :
- `crossover(parentA, parentB)` — point de croisement
- `uniformCrossover(parentA, parentB)` — mélange uniforme
- `mutate(rate, intensity)` — mutation paramétrique
- `structuralMutation()` — ajout/suppression/swap de gènes

### GeneticEventManager
Gère la population et l'évolution.
- Population de 8-16 chromosomes
- Élitisme (top 20% préservé)
- Sélection par tournoi ou roulette
- Injection de diversité pour éviter convergence

### Critères de fitness
- Variance mélodique (ni monotone ni chaotique)
- Consonance harmonique (intervalles)
- Densité rythmique cible
- Cohérence dynamique
- Option : fitness interactif (notation utilisateur)

## Interface p5.js

### Visualisation
- Représentation graphique des chromosomes (barres, cercles, ou grille)
- Mapping visuel : pitch → Y, duration → largeur, velocity → opacité, pan → X
- Affichage du fitness par chromosome
- Courbe d'évolution du fitness moyen/max par génération

### Contrôles
- Play/Pause
- Bouton "Evolve" (génération suivante)
- Sliders : mutation rate, mutation intensity, population size
- Mode auto-evolve (évolue après chaque playback)
- Mode interactif (noter les chromosomes avant évolution)

## Intégration Tone.js

### Synth
MonoSynth ou PolySynth avec :
- Oscillateur configurable (saw, square, sine)
- Filtre lowpass modulé par le gène
- Enveloppe ADSR dynamique selon les paramètres du gène

### Playback
- Séquencer les gènes via `Tone.Transport.schedule()`
- Panner par événement
- Callback à la fin pour trigger l'évolution ou l'UI

## Structure fichiers suggérée
```
/src
  /audio
    synth.js          # Config Tone.js
    sequencer.js      # Playback des chromosomes
  /genetic
    gene.js
    chromosome.js
    population.js
    fitness.js        # Fonctions d'évaluation
  /ui
    sketch.js         # p5.js main
    controls.js       # Sliders, boutons
    visualizer.js     # Rendu des chromosomes
  main.js             # Entry point
index.html
```

## Comportement attendu
1. Initialisation : générer population aléatoire
2. Afficher tous les chromosomes visuellement
3. User clique "Play" → joue le meilleur chromosome
4. User clique "Evolve" → sélection, crossover, mutation
5. Afficher nouvelle génération, répéter
6. Mode auto : boucle play → evolve automatiquement

## Priorités
1. Core génétique fonctionnel (Gene, Chromosome, Population)
2. Playback audio basique
3. Visualisation p5.js minimale
4. Contrôles UI
5. Fitness avancé et tuning

## Notes
- Code modulaire et commenté
- Interface épurée, minimaliste
- Privilégier la lisibilité du code