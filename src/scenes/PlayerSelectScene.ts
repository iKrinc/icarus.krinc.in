import Phaser from 'phaser';
import { PlayerManager, PlayerData } from '../utils/PlayerManager';
import { soundSynth } from '../utils/SoundSynth';
import { COLORS } from '../constants';

interface InitData { mode?: 'select' | 'create'; onDone?: () => void }

export class PlayerSelectScene extends Phaser.Scene {
  private onDone?: () => void;
  private mode: 'select' | 'create' = 'select';
  private pendingInput: HTMLInputElement | null = null;

  constructor() { super({ key: 'PlayerSelectScene' }); }

  init(data: InitData): void {
    this.onDone = data?.onDone;
    this.mode = data?.mode ?? (PlayerManager.getAll().length === 0 ? 'create' : 'select');
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const pw = Math.min(w - 32, 340);

    // Dark overlay — blocks game underneath
    this.add.rectangle(0, 0, w, h, 0x000000, 0.93).setOrigin(0, 0).setDepth(0);

    // Pause any running GameScene so it doesn't tick in background
    if (this.scene.isActive('GameScene')) {
      this.scene.pause('GameScene');
    }

    if (this.mode === 'create' || PlayerManager.getAll().length === 0) {
      this.showCreateForm(cx, h, pw);
    } else {
      this.showSelectList(cx, h, pw);
    }

    // Cleanup DOM input if scene is killed unexpectedly
    this.events.once('shutdown', () => this.removePendingInput());
    this.events.once('destroy',  () => this.removePendingInput());
  }

  private removePendingInput(): void {
    if (this.pendingInput && document.body.contains(this.pendingInput)) {
      document.body.removeChild(this.pendingInput);
      this.pendingInput = null;
    }
  }

  private finish(): void {
    this.removePendingInput();
    // Resume GameScene if we paused it
    if (this.scene.isPaused('GameScene')) {
      this.scene.resume('GameScene');
    }
    // Stop this overlay FIRST, then notify caller
    this.scene.stop('PlayerSelectScene');
    this.onDone?.();
  }

  private showCreateForm(cx: number, h: number, pw: number): void {
    const cy = h / 2;

    // Panel
    const panel = this.add.graphics().setDepth(1);
    panel.fillStyle(0x0d0d0d, 1);
    panel.lineStyle(2, COLORS.ORANGE, 1);
    panel.fillRoundedRect(cx - pw / 2, cy - 140, pw, 280, 8);
    panel.strokeRoundedRect(cx - pw / 2, cy - 140, pw, 280, 8);
    // Corner accents
    panel.fillStyle(COLORS.ORANGE, 1);
    [[cx - pw / 2, cy - 140], [cx + pw / 2 - 5, cy - 140],
     [cx - pw / 2, cy + 140 - 5], [cx + pw / 2 - 5, cy + 140 - 5]
    ].forEach(([x, y]) => panel.fillRect(x as number, y as number, 5, 5));

    this.add.text(cx, cy - 115, 'WHO ARE YOU?', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '11px', color: '#ff6a00',
    }).setOrigin(0.5, 0.5).setDepth(2);

    this.add.text(cx, cy - 88, 'ENTER PILOT NAME', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px', color: '#555555',
    }).setOrigin(0.5, 0.5).setDepth(2);

    // DOM input — only way to get proper text entry
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 12;
    input.placeholder = 'PILOT';
    input.autocomplete = 'off';
    input.style.cssText = `
      position: fixed;
      left: 50%; top: 50%;
      transform: translate(-50%, -50%) translateY(-28px);
      width: ${Math.min(pw - 48, 220)}px;
      height: 44px;
      background: #111111;
      border: 2px solid #ff6a00;
      color: #ffffff;
      font-family: "Press Start 2P", monospace;
      font-size: 14px;
      text-align: center;
      outline: none;
      text-transform: uppercase;
      padding: 0 12px;
      z-index: 9999;
      border-radius: 4px;
      caret-color: #ff6a00;
    `;
    document.body.appendChild(input);
    this.pendingInput = input;

    // Visible caret animation hint
    this.time.delayedCall(80, () => { if (document.body.contains(input)) input.focus(); });

    // CONFIRM button
    const btnW = 160, btnH = 42;
    const btnY = cy + 56;
    const btnGfx = this.add.graphics().setDepth(2).setInteractive(
      new Phaser.Geom.Rectangle(cx - btnW / 2, btnY, btnW, btnH),
      Phaser.Geom.Rectangle.Contains,
    );
    const drawBtn = (hover: boolean) => {
      btnGfx.clear();
      btnGfx.fillStyle(hover ? 0xff8800 : COLORS.ORANGE, 1);
      btnGfx.fillRoundedRect(cx - btnW / 2, btnY, btnW, btnH, 4);
      btnGfx.lineStyle(2, 0xffffff, hover ? 0.4 : 0.2);
      btnGfx.strokeRoundedRect(cx - btnW / 2, btnY, btnW, btnH, 4);
    };
    drawBtn(false);
    btnGfx.on('pointerover', () => drawBtn(true));
    btnGfx.on('pointerout',  () => drawBtn(false));

    this.add.text(cx, btnY + btnH / 2, 'LETS GO  ▶', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px', color: '#000000',
    }).setOrigin(0.5, 0.5).setDepth(3);

    const confirm = () => {
      const name = (input.value.trim() || 'PILOT').toUpperCase().slice(0, 12);
      soundSynth.playMenuSelect();
      PlayerManager.create(name);
      this.finish();
    };

    btnGfx.on('pointerdown', confirm);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') confirm(); });

    // Link to existing players
    if (PlayerManager.getAll().length > 0) {
      const link = this.add.text(cx, cy + 116, '◀ EXISTING PILOTS', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '9px', color: '#555555',
      }).setOrigin(0.5, 0.5).setInteractive().setDepth(2);
      link.on('pointerover', () => link.setColor('#aaaaaa'));
      link.on('pointerout',  () => link.setColor('#444444'));
      link.on('pointerdown', () => {
        this.removePendingInput();
        this.scene.restart({ mode: 'select', onDone: this.onDone });
      });
    }
  }

  private showSelectList(cx: number, h: number, pw: number): void {
    const players = PlayerManager.getAll().sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
    const visibleCount = Math.min(players.length, 4);
    const rowH = 68;
    const panelH = Math.min(h - 80, 80 + visibleCount * rowH + 56);
    const cy = h / 2;
    const listTop = cy - panelH / 2 + 54;

    const panel = this.add.graphics().setDepth(1);
    panel.fillStyle(0x0d0d0d, 1);
    panel.lineStyle(2, COLORS.ORANGE, 1);
    panel.fillRoundedRect(cx - pw / 2, cy - panelH / 2, pw, panelH, 8);
    panel.strokeRoundedRect(cx - pw / 2, cy - panelH / 2, pw, panelH, 8);
    panel.fillStyle(COLORS.ORANGE, 1);
    [[cx - pw / 2, cy - panelH / 2], [cx + pw / 2 - 5, cy - panelH / 2],
     [cx - pw / 2, cy + panelH / 2 - 5], [cx + pw / 2 - 5, cy + panelH / 2 - 5],
    ].forEach(([x, y]) => panel.fillRect(x as number, y as number, 5, 5));

    this.add.text(cx, cy - panelH / 2 + 26, 'SELECT PILOT', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '11px', color: '#ff6a00',
    }).setOrigin(0.5, 0.5).setDepth(2);

    players.slice(0, visibleCount).forEach((p, i) => {
      this.createPlayerRow(p, cx, listTop + i * rowH, pw - 24, p.id === PlayerManager.getCurrent()?.id);
    });

    // New player link
    const newBtn = this.add.text(cx, cy + panelH / 2 - 24, '+ NEW PILOT', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '9px', color: '#555555',
    }).setOrigin(0.5, 0.5).setInteractive().setDepth(2);
    newBtn.on('pointerover', () => newBtn.setColor('#ff6a00'));
    newBtn.on('pointerout',  () => newBtn.setColor('#444444'));
    newBtn.on('pointerdown', () => {
      soundSynth.playMenuSelect();
      this.scene.restart({ mode: 'create', onDone: this.onDone });
    });
  }

  private createPlayerRow(p: PlayerData, cx: number, y: number, rowW: number, isCurrent: boolean): void {
    const rh = 60;
    const bg = this.add.graphics().setDepth(2).setInteractive(
      new Phaser.Geom.Rectangle(cx - rowW / 2, y, rowW, rh),
      Phaser.Geom.Rectangle.Contains,
    );
    const draw = (state: 'idle' | 'hover' | 'selected') => {
      bg.clear();
      const fill   = state === 'hover' ? 0x221100 : state === 'selected' ? 0x1a0800 : 0x111111;
      const border = state === 'idle' ? 0x333333 : COLORS.ORANGE;
      bg.fillStyle(fill, 1);
      bg.lineStyle(2, border, state === 'idle' ? 0.4 : 1);
      bg.fillRoundedRect(cx - rowW / 2, y, rowW, rh, 4);
      bg.strokeRoundedRect(cx - rowW / 2, y, rowW, rh, 4);
    };
    draw(isCurrent ? 'selected' : 'idle');
    bg.on('pointerover',  () => draw('hover'));
    bg.on('pointerout',   () => draw(isCurrent ? 'selected' : 'idle'));

    this.add.text(cx - rowW / 2 + 14, y + 13, p.name, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px', color: isCurrent ? '#ff9500' : '#ffffff',
    }).setDepth(3);

    this.add.text(cx - rowW / 2 + 14, y + 36, `BEST ${p.bestScore.toLocaleString()}   GAMES ${p.totalGames}`, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '8px', color: '#666666',
    }).setDepth(3);

    if (isCurrent) {
      this.add.text(cx + rowW / 2 - 14, y + rh / 2, '◀ ACTIVE', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '7px', color: '#ff6a00',
      }).setOrigin(1, 0.5).setDepth(3);
    }

    bg.on('pointerdown', () => {
      PlayerManager.setCurrent(p.id);
      soundSynth.playMenuSelect();
      this.finish();
    });
  }
}
