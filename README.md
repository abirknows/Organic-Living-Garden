# 🌱 Organic Living Garden — Gesture-Controlled Blooming UI

An interactive, gesture-controlled web experience that transforms your webcam feed into a mystical garden bed. Built with **JavaScript**, **HTML5 Canvas**, and **MediaPipe Hands**, this project allows users to plant seeds, grow curved organic stems, and trigger blooming flowers using real-time dual-hand gestures.

---

## ✨ Features

* **🌱 Organic 2D Canvas Physics:**
  * Dynamic curved stems (`quadraticCurveTo`) that taper naturally as they grow toward your hand's position.
  * Natural wind sway animation powered by sine-wave offsets.
  * Multi-layered, custom-shaded petal rendering (Tulips, Sunflowers, and Wild Daisies).
  * Organic leaf nodes that sprout at varying heights along each stem.
  * Floating pollen particles that drift off active blossoms.

* **🙌 Dual-Hand Tracking Mechanics:**
  * **Hand 1 (Primary / Grow Signal):** Tracks hand span (distance between thumb tip and pinky tip). When extended past a configurable threshold, a stem roots into the garden bed soil and grows upward toward your wrist position.
  * **Hand 2 (Secondary / Bloom Signal):** Tracks pinch distance (thumb tip to index tip) to dynamically control the blooming scale and petal expansion of open flowers in real time.

* **🎛️ Live Tuning Controls (HUD Panel):**
  * **Flower Selector:** Switch between Rose Tulips, Sunflowers, and Wild Daisies on the fly.
  * **Grow Threshold:** Fine-tune gesture sensitivity for planting seeds.
  * **Cooldown Slider:** Adjust planting frequency to prevent over-spawning.
  * **Exponential Smoothing (Alpha):** Control gesture tracking responsiveness and eliminate jitter.

---

## 🛠️ Tech Stack & Dependencies

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
* **Rendering Engine:** HTML5 2D Canvas Context (`CanvasRenderingContext2D`)
* **Computer Vision / ML:**
  * [@mediapipe/hands](https://cdn.jsdelivr.net/npm/@mediapipe/hands) — Real-time hand landmark detection.
  * [@mediapipe/camera_utils](https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils) — Frame processing pipeline for camera streams.

---

## 🚀 Quick Start

Since the project uses CDN links for MediaPipe dependencies and plain HTML/JS, **no build step or `npm install` is required**.

### Method 1: Local Server (Recommended)
1. Clone or download the repository:
   ```bash
   git clone [https://github.com/your-username/gesture-garden.git](https://github.com/your-username/gesture-garden.git)
   cd gesture-garden