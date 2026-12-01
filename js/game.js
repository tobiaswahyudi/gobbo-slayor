const MS_PER_FRAME = 30;

let requestedRedraw = null;
const COMIC_DEBUG = false;

class Game {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");

    this.progress = new GameProgress();
    this.progress.loadProgress();
    if (COMIC_DEBUG) SETUP_CANVAS_TEST_LISTENERS(this.canvas);

    // Game state
    this.isRunning = false;

    // Canvas dimensions
    this.width = GAME_WIDTH;
    this.height = GAME_HEIGHT;

    // Scene management
    this.scene = "menu"; // "menu"|"world"|"zone"|"level"|"comic"

    // Input handling
    this.keys = {};
    this.keysPressed = {}; // For single keypress detection
    this.mouse = {
      x: 0,
      y: 0,
      clicked: false,
    };

    // Initialize modules
    this.mainMenu = new MainMenu(this);
    this.worldMap = new WorldMap(this);
    this.currentZone = WORLD_MAP_LOCATIONS[1];
    this.zoneMap = new ZoneMap(this);
    this.currentLevel = null;
    this.levelManager = null;
    this.comic = new IntroComic(this);

    this.assetsPreloaded = false;
    this.loadedImages = new Map();

    this.fontsLoaded = false;

    this.init();
  }

  init() {
    // Set canvas size
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    this.setupEventListeners();
    // this.ctx.imageSmoothingEnabled = false;
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.mozImageSmoothingEnabled = false;
    this.ctx.webkitImageSmoothingEnabled = false;
    this.ctx.msImageSmoothingEnabled = false;
    this.ctx.textRendering = "geometricPrecision";

    console.log("Game initialized");
  }

  setupEventListeners() {
    // Gamepad events
    document.getElementById("dpad-up").addEventListener("click", () => {
      this.handleKeyPress("ArrowUp");
    });
    document.getElementById("dpad-left").addEventListener("click", () => {
      this.handleKeyPress("ArrowLeft");
    });
    document.getElementById("dpad-right").addEventListener("click", () => {
      this.handleKeyPress("ArrowRight");
    });
    document.getElementById("dpad-down").addEventListener("click", () => {
      this.handleKeyPress("ArrowDown");
    });
    document.getElementById("back-button").addEventListener("click", () => {
      this.handleKeyPress("Escape");
    });
    document.getElementById("restart-button").addEventListener("click", () => {
      this.handleKeyPress("InstaRestart");
    });
    document.getElementById("spell-button").addEventListener("click", () => {
      this.handleKeyPress("Space");
    });
    document.getElementById("undo-button").addEventListener("click", () => {
      this.handleKeyPress("KeyZ");
    });

    // move focus to iframe when itch game loads
    window.addEventListener("load", () => {
      window.focus();
    });

    // Keyboard events
    window.addEventListener("keydown", (e) => {
      if (!this.keys[e.code]) {
        this.keysPressed[e.code] = true; // Single press detection
      }
      this.keys[e.code] = true;
      if (this.handleKeyPress(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
      this.keysPressed[e.code] = false;
      e.preventDefault();

      if (e.code == "KeyR") {
        // On R key up, send a dummy input to re-render level
        this.handleKeyPress("KeyUp");
        this.requestRedraw();
      }
    });

    // Minimal mouse events (mainly for UI)
    this.canvas.addEventListener("mousemove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      // console.log(new Date().getTime);
      this.mouse.x = (e.offsetX / rect.width) * this.width;
      this.mouse.y = (e.offsetY / rect.height) * this.height;

      this.handleMouseMove(this.mouse.x, this.mouse.y);
    });

    this.canvas.addEventListener("click", (e) => {
      this.mouse.clicked = true;
      this.handleMouseClick(this.mouse.x, this.mouse.y);
      e.preventDefault();
    });

    // Prevent context menu
    this.canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });

    // Handle window resize
    window.addEventListener("resize", () => {
      this.handleResize();
    });
  }

  handleResize() {
    // Optional: implement responsive canvas sizing
    // For now, keep fixed size
  }

  start() {
    console.log(this.scene);
    if (!this.isRunning) {
      this.isRunning = true;
      this.render(); // Initial render
      console.log("Game started");

      this.preloadImages().then(() => {
        this.assetsPreloaded = true;
        this.requestRedraw();
      });

      this.preloadFonts().then(() => {
        this.fontsLoaded = true;
        this.requestRedraw();
      });
    }
  }

  // Trigger a redraw when needed (turn-based, event-driven)
  requestRedraw(ignoreTimeout = false) {
    if (this.isRunning) {
      if (requestedRedraw) clearTimeout(requestedRedraw);
      if (ignoreTimeout) {
        this.render();
      } else {
        requestedRedraw = setTimeout(() => {
          this.render();
        }, MS_PER_FRAME);
      }
    }
  }

  // Handle key presses based on current scene
  handleKeyPress(keyCode) {
    switch (this.scene) {
      case "menu":
        this.mainMenu.handleInput(keyCode);
        break;
      case "world":
        if (!this.worldMap.handleInput(keyCode)) return false;
        break;
      case "zone":
        if (!this.zoneMap.handleInput(keyCode)) return false;
        break;
      case "level":
        if (!this.levelManager.handleGameInput(keyCode)) return false;
        break;
      case "comic":
        if (!this.comic.handleInput(keyCode)) return false;
        break;
    }

    this.requestRedraw();
  }

  handleMouseClick(x, y) {
    switch (this.scene) {
      case "menu":
        this.mainMenu.handleMouseMove(x, y);
        this.mainMenu.handleMouseClick();
        this.requestRedraw(true);
        break;
      default:
        break;
    }
  }

  handleMouseMove(x, y) {
    switch (this.scene) {
      case "menu":
        this.mainMenu.handleMouseMove(x, y);
        this.requestRedraw(true);
        break;
      default:
        break;
    }
  }

  render() {
    if (!this.assetsPreloaded) return;
    if (!this.fontsLoaded) return;

    // Clear canvas
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Set default styles
    this.ctx.fillStyle = "#fff";
    this.ctx.strokeStyle = "#fff";
    this.ctx.font = "16px Courier New";

    let anotherRender = false;

    // Render based on current scene
    switch (this.scene) {
      case "menu":
        this.mainMenu.render();
        break;
      case "world":
        anotherRender = this.worldMap.render();
        break;
      case "zone":
        anotherRender = this.zoneMap.render();
        break;
      case "comic":
        anotherRender = COMIC_DEBUG ? COMIC_TEST(this) : this.comic.render();

        if (!anotherRender) {
          this.scene = "world";
          this.worldMap.shakeArrows(500);
          anotherRender = true;
        }
        break;
      case "level":
        anotherRender = this.levelManager.renderGame(this.ctx);
        break;
    }

    if (anotherRender) {
      this.requestRedraw();
    }
  }

  async loadImage(src) {
    if (this.loadedImages.has(src)) {
      return this.loadedImages.get(src);
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.loadedImages.set(src, img);
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  // Preload multiple images
  async preloadImages() {
    try {
      await Promise.all(ALL_ASSETS.map((path) => this.loadImage(path)));
      console.log("All images preloaded");
    } catch (error) {
      console.error("Error preloading images:", error);
    }
  }

  async preloadFonts() {
    try {
      await Promise.all(
        FONTS.map(([fontName, weights]) =>
          Promise.all(
            weights.map((weight) =>
              document.fonts.load(`${weight} 12px ${fontName}`),
            ),
          ),
        ),
      );
      console.log("All fonts preloaded");
    } catch (error) {
      console.error("Error preloading fonts:", error);
    }
  }

  // Draw image utility
  drawImage(src, x, y, width = null, height = null, clip = {}) {
    const { x: clipX, y: clipY, width: clipWidth, height: clipHeight } = clip;
    const img = this.loadedImages.get(src);
    if (!img) {
      console.warn(`Image not loaded: ${src}`);
      return;
    }

    if (Object.keys(clip).length > 0) {
      this.ctx.drawImage(
        img,
        clipX,
        clipY,
        clipWidth,
        clipHeight,
        x,
        y,
        width,
        height,
      );
    } else if (width && height) {
      this.ctx.drawImage(img, x, y, width, height);
    } else {
      this.ctx.drawImage(img, x, y);
    }
  }

  // Utility methods

  DRAW_PARAMS = {
    fill: "#fff",
    stroke: "#000",
    strokeWidth: 0,
  };

  getDrawParams(params = {}) {
    const result = {
      ...this.DRAW_PARAMS,
      ...params,
    };

    result.filled = !!result.fill;

    return result;
  }

  drawText(text, x, y, options = {}) {
    const {
      color = "#fff",
      font = "16px Courier New",
      align = "left",
      baseline = "top",
      lineSpacing = Number(font.match(/(\d+)px/)[1] || 16),
    } = options;

    if (typeof text === "object") {
      for (const line of text) {
        y = this.drawText(line, x, y, {
          ...options,
          lineSpacing: lineSpacing,
        });
      }
      return y;
    } else {
      this.ctx.fillStyle = color;
      this.ctx.font = font;
      this.ctx.textAlign = align;
      this.ctx.textBaseline = baseline;
      this.ctx.fillText(text, x, y);

      return y + lineSpacing;
    }
  }

  drawRect(x, y, width, height, params = {}) {
    const { fill, stroke, strokeWidth, filled } = this.getDrawParams(params);

    this.ctx.strokeStyle = stroke;
    this.ctx.fillStyle = fill;
    this.ctx.lineWidth = strokeWidth;

    if (filled) this.ctx.fillRect(x, y, width, height);
    if (strokeWidth) this.ctx.strokeRect(x, y, width, height);
  }

  drawPath(path, params = {}) {
    const { fill, stroke, strokeWidth, filled } = this.getDrawParams(params);

    this.ctx.strokeStyle = stroke;
    this.ctx.fillStyle = fill;
    this.ctx.lineWidth = strokeWidth;

    if (filled) this.ctx.fill(path);
    if (strokeWidth) this.ctx.stroke(path);
  }

  drawCircle(x, y, radius, color = "#fff", filled = true) {
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);
    this.ctx.strokeStyle = color;
    this.ctx.fillStyle = color;

    if (filled) {
      this.ctx.fill();
    } else {
      this.ctx.stroke();
    }
  }

  // Collision detection utility
  isColliding(rect1, rect2) {
    return (
      rect1.x < rect2.x + rect2.width &&
      rect1.x + rect1.width > rect2.x &&
      rect1.y < rect2.y + rect2.height &&
      rect1.y + rect1.height > rect2.y
    );
  }

  // Distance calculation
  getDistance(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  }
}

// Initialize and start the game when the page loads
window.addEventListener("load", () => {
  const game = new Game();
  game.start();
});
