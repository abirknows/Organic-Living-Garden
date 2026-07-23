    const videoElement = document.getElementById('webcam');
    const canvasElement = document.getElementById('canvas');
    const canvasCtx = canvasElement.getContext('2d');

    const threshInput = document.getElementById('threshold');
    const coolInput = document.getElementById('cooldown');
    const smoothInput = document.getElementById('smoothing');
    const flowerTypeSelect = document.getElementById('flower-type');

    let smoothedGrowSignal = 0;
    let smoothedBloomSignal = 0;
    let lastFlowerTime = 0;
    let flowers = [];
    let pollens = [];

    function resizeCanvas() {
      canvasElement.width = window.innerWidth;
      canvasElement.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // MediaPipe Hand Tracking
    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    hands.onResults(onResults);

    const camera = new Camera(videoElement, {
      onFrame: async () => { await hands.send({ image: videoElement }); },
      width: 1280, height: 720
    });
    camera.start();

    function getDistance(p1, p2) {
      return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    }

    function onResults(results) {
      canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

      drawSoilBed();
      updatePollens();

      let currentGrowSignal = 0;
      let currentBloomSignal = 0;

      // Multi-Hand Tracking
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
          const landmarks = results.multiHandLandmarks[i];
          const thumbTip = landmarks[4];
          const indexTip = landmarks[8];

          const pinchDist = getDistance(thumbTip, indexTip);
          const handSpan = getDistance(landmarks[4], landmarks[20]);

          if (i === 0) {
            currentGrowSignal = handSpan;
            drawHUDLine(
              thumbTip.x * canvasElement.width, thumbTip.y * canvasElement.height,
              indexTip.x * canvasElement.width, indexTip.y * canvasElement.height,
              `Grow: ${smoothedGrowSignal.toFixed(2)}`, '#79d7a2'
            );
          } else if (i === 1) {
            currentBloomSignal = pinchDist;
            drawHUDLine(
              thumbTip.x * canvasElement.width, thumbTip.y * canvasElement.height,
              indexTip.x * canvasElement.width, indexTip.y * canvasElement.height,
              `Bloom: ${smoothedBloomSignal.toFixed(2)}`, '#ff80ab'
            );
          }
        }
      }

      const alpha = parseFloat(smoothInput.value);
      smoothedGrowSignal += alpha * (currentGrowSignal - smoothedGrowSignal);
      smoothedBloomSignal += alpha * (currentBloomSignal - smoothedBloomSignal);

      const threshold = parseFloat(threshInput.value);
      const cooldownPeriod = parseInt(coolInput.value);
      const now = Date.now();

      // Plant seed when gesture threshold met
      if (smoothedGrowSignal > threshold && (now - lastFlowerTime > cooldownPeriod)) {
        if (results.multiHandLandmarks && results.multiHandLandmarks[0]) {
          const wrist = results.multiHandLandmarks[0][0];
          const targetX = wrist.x * canvasElement.width;
          const soilY = canvasElement.height - 40;

          flowers.push({
            soilX: targetX,
            soilY: soilY,
            targetY: wrist.y * canvasElement.height,
            height: 0,
            maxHeight: soilY - (wrist.y * canvasElement.height),
            curveOffset: (Math.random() - 0.5) * 100,
            type: flowerTypeSelect.value,
            phase: Math.random() * Math.PI * 2,
            leaves: [Math.random() * 0.4 + 0.2, Math.random() * 0.3 + 0.6] // Leaf heights along stem
          });
          lastFlowerTime = now;
        }
      }

      renderFlowers();
    }

    // --- SOIL & GROUND RENDERING ---
    function drawSoilBed() {
      const h = canvasElement.height;
      const w = canvasElement.width;

      const grad = canvasCtx.createLinearGradient(0, h - 60, 0, h);
      grad.addColorStop(0, 'rgba(15, 25, 18, 0.95)');
      grad.addColorStop(1, '#070c09');
      canvasCtx.fillStyle = grad;
      canvasCtx.fillRect(0, h - 60, w, 60);

      // Organic Grass Blades
      canvasCtx.beginPath();
      for (let x = 0; x < w; x += 12) {
        const bladeHeight = 15 + Math.sin(x * 0.05) * 8;
        canvasCtx.moveTo(x, h - 60);
        canvasCtx.quadraticCurveTo(x + 4, h - 60 - bladeHeight, x + 8, h - 60);
      }
      canvasCtx.fillStyle = '#2d5a3f';
      canvasCtx.fill();
    }

    // --- POLLEN / DUST PARTICLES ---
    function spawnPollen(x, y, color) {
      if (pollens.length > 50) return;
      pollens.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -Math.random() * 0.8 - 0.2,
        size: Math.random() * 2 + 1,
        color: color,
        life: 1.0
      });
    }

    function updatePollens() {
      pollens.forEach((p, i) => {
        p.x += p.vx + Math.sin(Date.now() * 0.002) * 0.3;
        p.y += p.vy;
        p.life -= 0.006;

        canvasCtx.save();
        canvasCtx.beginPath();
        canvasCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        canvasCtx.fillStyle = p.color;
        canvasCtx.globalAlpha = Math.max(0, p.life);
        canvasCtx.shadowColor = p.color;
        canvasCtx.shadowBlur = 6;
        canvasCtx.fill();
        canvasCtx.restore();

        if (p.life <= 0) pollens.splice(i, 1);
      });
    }

    // --- ORGANIC STEM & FLOWER RENDERING ---
    function renderFlowers() {
      const time = Date.now() * 0.002;

      flowers.forEach((flower) => {
        if (flower.height < flower.maxHeight) {
          flower.height += 3.5;
        }

        const progress = Math.min(1, flower.height / Math.max(1, flower.maxHeight));
        const sway = Math.sin(time + flower.phase) * 10 * progress;
        
        const currentY = flower.soilY - flower.height;
        const currentX = flower.soilX + progress * flower.curveOffset + sway;
        const ctrlX = flower.soilX + flower.curveOffset * 0.5 + sway * 0.5;
        const ctrlY = flower.soilY - flower.height * 0.5;

        // 1. Draw Organic Tapered Stem
        canvasCtx.save();
        canvasCtx.beginPath();
        canvasCtx.moveTo(flower.soilX, flower.soilY);
        canvasCtx.quadraticCurveTo(ctrlX, ctrlY, currentX, currentY);
        
        const stemGrad = canvasCtx.createLinearGradient(flower.soilX, flower.soilY, currentX, currentY);
        stemGrad.addColorStop(0, '#1b4d2e');
        stemGrad.addColorStop(1, '#4caf50');
        
        canvasCtx.strokeStyle = stemGrad;
        canvasCtx.lineWidth = 4 * (1 - progress * 0.3); // Organic taper
        canvasCtx.lineCap = 'round';
        canvasCtx.stroke();

        // 2. Draw Leaf Nodes along the stem
        flower.leaves.forEach(leafPos => {
          if (progress > leafPos) {
            const lx = flower.soilX + leafPos * flower.curveOffset + sway * leafPos;
            const ly = flower.soilY - flower.height * leafPos;
            drawLeaf(lx, ly, leafPos > 0.4 ? 1 : -1);
          }
        });
        canvasCtx.restore();

        // 3. Draw Realistic Layered Flower Heads
        if (progress > 0.35) {
          const bloomScale = (0.4 + smoothedBloomSignal * 1.6) * progress;

          if (flower.type === 'tulip') {
            drawRealisticTulip(currentX, currentY, bloomScale);
            if (Math.random() < 0.08) spawnPollen(currentX, currentY - 20, '#ff80ab');
          } else if (flower.type === 'sunflower') {
            drawRealisticSunflower(currentX, currentY, bloomScale);
            if (Math.random() < 0.08) spawnPollen(currentX, currentY, '#ffeb3b');
          } else {
            drawRealisticDaisy(currentX, currentY, bloomScale);
            if (Math.random() < 0.08) spawnPollen(currentX, currentY, '#ffffff');
          }
        }
      });
    }

    // --- LEAF GEOMETRY ---
    function drawLeaf(x, y, dir) {
      canvasCtx.save();
      canvasCtx.translate(x, y);
      canvasCtx.scale(dir, 1);
      
      canvasCtx.beginPath();
      canvasCtx.moveTo(0, 0);
      canvasCtx.quadraticCurveTo(15, -10, 25, -5);
      canvasCtx.quadraticCurveTo(12, 5, 0, 0);
      
      canvasCtx.fillStyle = '#2e7d32';
      canvasCtx.fill();
      canvasCtx.restore();
    }

    // --- REALISTIC TULIP (Layered Shaded Petals) ---
    function drawRealisticTulip(x, y, scale) {
      canvasCtx.save();
      canvasCtx.translate(x, y);
      
      const w = 28 * scale;
      const h = 44 * scale;

      // Outer Back Petals (Darker Shade)
      canvasCtx.fillStyle = '#c2185b';
      canvasCtx.beginPath();
      canvasCtx.moveTo(0, 0);
      canvasCtx.bezierCurveTo(-w * 1.2, -h * 0.4, -w, -h * 0.9, 0, -h);
      canvasCtx.bezierCurveTo(w, -h * 0.9, w * 1.2, -h * 0.4, 0, 0);
      canvasCtx.fill();

      // Front Left Petal
      const gradLeft = canvasCtx.createRadialGradient(-w * 0.3, -h * 0.5, 2, -w * 0.3, -h * 0.5, w);
      gradLeft.addColorStop(0, '#ff80ab');
      gradLeft.addColorStop(1, '#e91e63');
      canvasCtx.fillStyle = gradLeft;
      canvasCtx.beginPath();
      canvasCtx.moveTo(0, 0);
      canvasCtx.bezierCurveTo(-w * 1.1, -h * 0.3, -w * 0.7, -h * 0.95, 0, -h * 0.75);
      canvasCtx.bezierCurveTo(-w * 0.2, -h * 0.4, 0, 0, 0, 0);
      canvasCtx.fill();

      // Front Right Petal (Overlapping)
      const gradRight = canvasCtx.createRadialGradient(w * 0.3, -h * 0.5, 2, w * 0.3, -h * 0.5, w);
      gradRight.addColorStop(0, '#ff4081');
      gradRight.addColorStop(1, '#c2185b');
      canvasCtx.fillStyle = gradRight;
      canvasCtx.beginPath();
      canvasCtx.moveTo(0, 0);
      canvasCtx.bezierCurveTo(w * 1.1, -h * 0.3, w * 0.7, -h * 0.95, 0, -h * 0.75);
      canvasCtx.bezierCurveTo(w * 0.2, -h * 0.4, 0, 0, 0, 0);
      canvasCtx.fill();

      canvasCtx.restore();
    }

    // --- REALISTIC SUNFLOWER (Multi-Layer Petals & Seed Core) ---
    function drawRealisticSunflower(x, y, scale) {
      canvasCtx.save();
      canvasCtx.translate(x, y);

      const petalCount = 16;
      const length = 36 * scale;

      // Layer 1: Back Petals (Darker Orange)
      for (let i = 0; i < petalCount; i++) {
        canvasCtx.save();
        canvasCtx.rotate((i * Math.PI * 2) / petalCount + 0.1);
        canvasCtx.fillStyle = '#f57c00';
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, 0);
        canvasCtx.bezierCurveTo(-6 * scale, -length * 0.5, 0, -length * 1.1, 0, -length * 1.1);
        canvasCtx.bezierCurveTo(0, -length * 1.1, 6 * scale, -length * 0.5, 0, 0);
        canvasCtx.fill();
        canvasCtx.restore();
      }

      // Layer 2: Front Petals (Bright Yellow)
      for (let i = 0; i < petalCount; i++) {
        canvasCtx.save();
        canvasCtx.rotate((i * Math.PI * 2) / petalCount);
        const grad = canvasCtx.createLinearGradient(0, 0, 0, -length);
        grad.addColorStop(0, '#ffb300');
        grad.addColorStop(1, '#ffee58');
        canvasCtx.fillStyle = grad;
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, 0);
        canvasCtx.bezierCurveTo(-6 * scale, -length * 0.5, 0, -length, 0, -length);
        canvasCtx.bezierCurveTo(0, -length, 6 * scale, -length * 0.5, 0, 0);
        canvasCtx.fill();
        canvasCtx.restore();
      }

      // Realistic Textured Seed Center
      const coreRadius = 13 * scale;
      const coreGrad = canvasCtx.createRadialGradient(0, 0, 2, 0, 0, coreRadius);
      coreGrad.addColorStop(0, '#5d4037');
      coreGrad.addColorStop(0.8, '#3e2723');
      coreGrad.addColorStop(1, '#1b0000');
      
      canvasCtx.beginPath();
      canvasCtx.arc(0, 0, coreRadius, 0, Math.PI * 2);
      canvasCtx.fillStyle = coreGrad;
      canvasCtx.fill();

      canvasCtx.restore();
    }

    // --- REALISTIC DAISY ---
    function drawRealisticDaisy(x, y, scale) {
      canvasCtx.save();
      canvasCtx.translate(x, y);

      const petalCount = 14;
      const length = 32 * scale;

      for (let i = 0; i < petalCount; i++) {
        canvasCtx.save();
        canvasCtx.rotate((i * Math.PI * 2) / petalCount);
        
        const grad = canvasCtx.createLinearGradient(0, 0, 0, -length);
        grad.addColorStop(0, '#e0e0e0');
        grad.addColorStop(0.6, '#ffffff');
        grad.addColorStop(1, '#f5f5f5');

        canvasCtx.fillStyle = grad;
        canvasCtx.beginPath();
        canvasCtx.moveTo(0, 0);
        canvasCtx.bezierCurveTo(-5 * scale, -length * 0.5, 0, -length, 0, -length);
        canvasCtx.bezierCurveTo(0, -length, 5 * scale, -length * 0.5, 0, 0);
        canvasCtx.fill();
        canvasCtx.restore();
      }

      // Yellow Center Disk
      canvasCtx.beginPath();
      canvasCtx.arc(0, 0, 9 * scale, 0, Math.PI * 2);
      canvasCtx.fillStyle = '#fbc02d';
      canvasCtx.fill();

      canvasCtx.restore();
    }

    function drawHUDLine(x1, y1, x2, y2, label, color) {
      canvasCtx.save();
      canvasCtx.beginPath();
      canvasCtx.moveTo(x1, y1);
      canvasCtx.lineTo(x2, y2);
      canvasCtx.strokeStyle = color;
      canvasCtx.lineWidth = 2;
      canvasCtx.stroke();

      canvasCtx.fillStyle = color;
      canvasCtx.font = '12px system-ui';
      canvasCtx.fillText(label, (x1 + x2) / 2 + 10, (y1 + y2) / 2);
      canvasCtx.restore();
    }

    threshInput.oninput = (e) => document.getElementById('thresh-val').textContent = e.target.value;
    coolInput.oninput = (e) => document.getElementById('cool-val').textContent = e.target.value;
    smoothInput.oninput = (e) => document.getElementById('smooth-val').textContent = e.target.value;