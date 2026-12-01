const MENU_TITLE_POS = {
  top: 32,
  left: 12,
  width: 192 * 1.5,
  height: 64 * 1.5,
};

const MENU_CREDITS_POS = {
  top: 32 * 5 - 16,
  left: 64,
  width: 128 * 1.5,
  height: 64 * 1.5,
};

const MENU_TITLE_SHADOW = {
  x: -2,
  y: 2,
};

const MENU_BUTTONS_POS = {
  top: 360,
  left: 16,
  gap: 16,
  width: 256,
  height: 64,
};

const makeMenuButtons = (game) => [
  {
    text: "Start Game",
    handler: () => {
      console.log("lets go ");
      game.scene = "comic";
    },
  },
  {
    text: "Reset Progress (!)",
    handler: () => {
      game.progress = new GameProgress();
      game.progress.saveProgress();
    },
  },
  // {
  //   text: "Options",
  //   handler: () => {},
  // },
  // {
  //   text: "Credits",
  //   handler: () => {},
  // },
];

class CanvasButton {
  constructor(game, x, y, params) {
    this.game = game;
    this.params = {
      strokeWeight: 2,
      stroke: "#000000",
      fill: "#dddddd",
      hoverStrokeWeight: 4,
      hoverStroke: "#444444",
      hoverFill: "#ffffff",
      text: "",
      textSize: 18,
      textColor: "#000000",
      hoverTextColor: "#444444",
      width: 64,
      height: 64,
      offset: {
        x: 0,
        y: 0,
      },
      normalSprite: undefined,
      hoverSprite: undefined,
      ...params,
    };
    this.x = x;
    this.y = y;
    this.handler = params.handler;
  }

  isHovered(mouseX, mouseY) {
    return (
      mouseX >= this.x &&
      mouseY >= this.y &&
      mouseX <= this.x + this.params.width &&
      mouseY <= this.y + this.params.height
    );
  }

  render(hovered = false) {
    this.game.drawRect(this.x, this.y, this.params.width, this.params.height, {
      fill: hovered ? this.params.hoverFill : this.params.fill,
      stroke: hovered ? this.params.hoverStroke : this.params.stroke,
      strokeWidth: hovered
        ? this.params.hoverStrokeWeight
        : this.params.strokeWeight,
    });

    this.game.drawText(
      this.params.text,
      this.x + this.params.width * 0.5,
      this.y + this.params.height * 0.5 - this.params.textSize * 0.3,
      {
        color: hovered ? this.params.hoverTextColor : this.params.textColor,
        font: `500 ${this.params.textSize}px Edu-SA`,
        align: "center",
      },
    );
  }
}

class MainMenu {
  constructor(game) {
    this.game = game;

    this.buttons = [];
    this.selectedButtonIndex = undefined;

    let y = MENU_BUTTONS_POS.top;

    const menuButtons = makeMenuButtons(game);
    menuButtons.forEach((btn) => {
      this.buttons.push(
        new CanvasButton(game, MENU_BUTTONS_POS.left, y, {
          width: MENU_BUTTONS_POS.width,
          height: MENU_BUTTONS_POS.height,
          ...btn,
        }),
      );
      y += MENU_BUTTONS_POS.gap + MENU_BUTTONS_POS.height;
    });
  }

  handleInput(keyCode) {
    switch (keyCode) {
      case "ArrowUp":
      case "KeyW":
        this.moveSelection(-1);
        return false;
      case "ArrowDown":
      case "KeyS":
        this.moveSelection(1);
        return false;
      case "Space":
        this.handleMouseClick();
        return false;
      default:
        return false;
    }
  }

  moveSelection(delta) {
    // console.log(`move selection ${delta} from ${this.selectedButtonIndex}`)
    if (this.selectedButtonIndex == undefined) {
      this.selectedButtonIndex = 0;
      console.log(`\t is zero`);
      return;
    }
    this.selectedButtonIndex =
      (this.selectedButtonIndex + delta + this.buttons.length) %
      this.buttons.length;
    console.log(`\t now ${this.selectedButtonIndex}`);
    return;
  }

  handleMouseMove(mouseX, mouseY) {
    let curHovered = undefined;
    this.buttons.forEach((btn, idx) => {
      if (btn.isHovered(mouseX, mouseY)) {
        // console.log(`btn ${btn.params.text} hovered`);
        curHovered = idx;
      }
    });
    this.selectedButtonIndex = curHovered;
  }

  handleMouseClick() {
    if (this.selectedButtonIndex == undefined) return;
    const button = this.buttons[this.selectedButtonIndex];
    if (button.handler) button.handler();
    return;
  }

  render() {
    const { width, height } = this.game;

    this.game.drawImage(ASSETS.UI.HERO, 0, 0, width, height);
    this.game.ctx.filter = "brightness(0%) opacity(60%)";
    this.game.drawImage(
      ASSETS.UI.TITLE,
      MENU_TITLE_POS.left + MENU_TITLE_SHADOW.x,
      MENU_TITLE_POS.top + MENU_TITLE_SHADOW.y,
      MENU_TITLE_POS.width,
      MENU_TITLE_POS.height,
    );
    this.game.ctx.filter = "none";
    this.game.drawImage(
      ASSETS.UI.TITLE,
      MENU_TITLE_POS.left,
      MENU_TITLE_POS.top,
      MENU_TITLE_POS.width,
      MENU_TITLE_POS.height,
    );
    this.game.drawImage(
      ASSETS.UI.CREDITS,
      MENU_CREDITS_POS.left,
      MENU_CREDITS_POS.top,
      MENU_CREDITS_POS.width,
      MENU_CREDITS_POS.height,
    );

    // console.log(` render selected ${this.selectedButtonIndex}`)
    this.buttons.forEach((btn, idx) => {
      btn.render(this.selectedButtonIndex == idx);
    });
  }
}
