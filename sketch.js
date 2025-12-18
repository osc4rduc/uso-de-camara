let handPose;
let video;
let hands = [];

let osc;
let isOn = false;

// BOOM Sonido
let noise, boomEnv, boomFilter;
let subOsc, subEnv;

// NUEVO: Variables para las partículas
let particles = [];
let boomTriggered = false; // Para controlar que explote una sola vez

function preload() {
  handPose = ml5.handPose();
}

function setup() {
  createCanvas(640, 480);

  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  handPose.detectStart(video, gotHands);

  osc = new p5.Oscillator("sine");
  osc.start();
  osc.amp(0);

  setupBoomSound();
}

function setupBoomSound() {
  // ruido explosión
  noise = new p5.Noise("white");
  noise.amp(0);
  noise.start();

  boomFilter = new p5.LowPass();
  noise.disconnect();
  noise.connect(boomFilter);

  boomEnv = new p5.Envelope();
  boomEnv.setADSR(0.001, 0.15, 0, 0.15);
  boomEnv.setRange(2.2, 0);

  // sub-grave
  subOsc = new p5.Oscillator("sine");
  subOsc.freq(60);
  subOsc.amp(0);
  subOsc.start();

  subEnv = new p5.Envelope();
  subEnv.setADSR(0.001, 0.2, 0, 0.25);
  subEnv.setRange(2, 0);
}

function draw() {
  // Dibujar video fondo
  image(video, 0, 0, width, height);

  // --- NUEVO: Manejo de partículas ---
  // Recorremos el array al revés para poder borrar elementos sin errores
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].show();
    if (particles[i].finished()) {
      particles.splice(i, 1); // Eliminar partícula si desapareció
    }
  }

  if (hands.length > 0) {
    let f = hands[0].index_finger_tip;
    let t = hands[0].thumb_tip;

    // Calcular distancia
    let pinch = dist(f.x, f.y, t.x, t.y);

    // Punto medio
    let cx = (f.x + t.x) / 2;
    let cy = (f.y + t.y) / 2;

    // Dibujar círculo principal
    fill(255, 0, 0, 140);
    noStroke();
    circle(cx, cy, pinch);

    // Mapear frecuencia
    let freq = map(pinch, 20, 250, 200, 4000);
    osc.freq(freq);

    if (!isOn) {
      osc.amp(0.3, 0.1);
      isOn = true;
    }

    // --- LÓGICA DE DETONACIÓN ---
    // Si la mano está muy abierta y NO hemos detonado todavía
    if (freq > 3000 && !boomTriggered) {
      triggerBoom(cx, cy); // Pasamos las coordenadas para que explote ahí
      boomTriggered = true; // Bloqueamos para que no explote en bucle
    }

    // Si cerramos la mano un poco (bajamos de 2500hz), reseteamos el gatillo
    // para poder volver a explotar
    if (freq < 2500) {
      boomTriggered = false;
    }
  } else {
    // Si no hay manos
    if (isOn) {
      osc.amp(0, 0.1);
      isOn = false;
    }
    boomTriggered = false; // Resetear si se pierde la mano
  }
}

// Modificamos la función para aceptar coordenadas (x, y)
function triggerBoom(x, y) {
  console.log("💥 BOOM!");

  // 1. Efectos visuales (NUEVO)
  // Crear 50 partículas en el punto X, Y
  for (let i = 0; i < 50; i++) {
    particles.push(new Particle(x, y));
  }

  // 2. Efectos de sonido
  osc.amp(0, 0.05); // apagar sonido normal

  // ruido explosivo
  boomFilter.freq(5000);
  boomEnv.play(noise);

  // subgrave
  subEnv.play(subOsc);
}

function gotHands(results) {
  hands = results;
}

// --- NUEVO: CLASE PARTÍCULA ---
class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    // Velocidad aleatoria en todas direcciones
    this.vx = random(-10, 10);
    this.vy = random(-10, 10);
    this.alpha = 255; // Transparencia inicial
    this.color = color(random(200, 255), random(100, 200), 0); // Colores fuego/oro
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 5; // Desvanecerse poco a poco
  }

  finished() {
    return this.alpha < 0; // Devuelve true si ya es invisible
  }

  show() {
    noStroke();
    fill(red(this.color), green(this.color), blue(this.color), this.alpha);
    circle(this.x, this.y, random(5, 15)); // Tamaño variado
  }
}
