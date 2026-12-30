import { Util } from './Util.js';
import { Resource } from './Resource.js';
import { TextRenderer } from './TextRenderer.js';
import { soundManager } from './SoundManager.js';
import { SaveManager } from './SaveManager.js';

function drawRoundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

export class MainMenuCard {
    constructor(main) {
        this._main = main;
        this._hoveredIndex = -1;

        this._buttons = [
            {
                key: 'days-of-dash',
                maintext: 'Days of Dash',
                subtext: 'Konomi Suzuki',
                difdesc: '(Easy)',
                difcolor: 0xDEC776,
                x: Util.WID * 0.725,
                y: Util.HEI * 0.21,
                getSound: () => Resource.RESC_SONG_DAYSOFDASH,
                getBeatmap: () => Resource.RESC_SONG_DAYSOFDASH_BEATMAP,
            },
            {
                key: 'weed-circulation',
                maintext: 'Weed Circulation',
                subtext: 'Hanazawa Kana ft. Snoop Dogg',
                difdesc: '(Normal)',
                difcolor: 0x00FF00,
                x: Util.WID * 0.725,
                y: Util.HEI * 0.41,
                getSound: () => Resource.RESC_SONG_WEEDCIRCULATION,
                getBeatmap: () => Resource.RESC_SONG_WEEDCIRCULATION_BEATMAP,
            },
            {
                key: 'my-pace-de-ikimashou',
                maintext: 'Ikimashou',
                subtext: 'YuriYuri',
                difdesc: '(Hard)',
                difcolor: 0xFF0000,
                x: Util.WID * 0.725,
                y: Util.HEI * 0.61,
                getSound: () => Resource.RESC_SONG_IKIMASHOU,
                getBeatmap: () => Resource.RESC_SONG_IKIMASHOU_BEATMAP,
            },
            {
                key: 'drop',
                maintext: 'Irony',
                subtext: 'Claris',
                difdesc: '(Insane)',
                difcolor: 0xEF843C,
                x: Util.WID * 0.725,
                y: Util.HEI * 0.81,
                getSound: () => Resource.RESC_SONG_DROP,
                getBeatmap: () => Resource.RESC_SONG_DROP_BEATMAP,
            },
        ];
    }

    _hitTest(mx, my) {
        for (let i = 0; i < this._buttons.length; i++) {
            const b = this._buttons[i];
            const left = b.x - 115;
            const top = b.y - 40;
            if (mx >= left && mx <= left + 370 && my >= top && my <= top + 80) {
                return i;
            }
        }
        return -1;
    }

    onMouseMove(mx, my) {
        this._hoveredIndex = this._hitTest(mx, my);
        return this._hoveredIndex !== -1;
    }

    onClick(mx, my) {
        const idx = this._hitTest(mx, my);
        if (idx !== -1) {
            this.selectSong(this._buttons[idx].key, false);
            return true;
        }
        return false;
    }

    selectSong(songKey, skipIntro = false) {
        const btn = this._buttons.find(
            (b) => b.key === songKey || b.maintext.toLowerCase() === String(songKey).toLowerCase()
        );
        if (!btn) return false;

        soundManager.unlock();
        const sound = btn.getSound();
        const beatmap = btn.getBeatmap();

        Resource.TAR_SONG_KEY = btn.key;
        Resource.TAR_SONG_SOUND = sound;
        Resource.TAR_SONG_BEATMAP = beatmap;

        if (sound && typeof sound.ensureLoaded === 'function') {
            sound.ensureLoaded().catch(() => {});
        }
        Resource.ensureAllSfxDecoded().catch(() => {});

        if (skipIntro) {
            this._main.begin_game();
        } else {
            this._main.show_intro();
        }
        return true;
    }

    update(dtMs) {}

    render(ctx) {
        if (Resource.RESC_MAINMENUCARD) {
            ctx.drawImage(Resource.RESC_MAINMENUCARD, 0, 0, Util.WID, Util.HEI);
        } else {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, Util.WID, Util.HEI);
        }

        for (let i = 0; i < this._buttons.length; i++) {
            const b = this._buttons[i];
            const hovered = i === this._hoveredIndex;
            this._renderButton(ctx, b, hovered);
        }

        // Exact AS3 positions: (Util.WID*0.7, Util.WID*0.02) = (700, 20) & (Util.WID*0.1, Util.HEI*0.91) = (100, 455)
        const isTouch = !!(
            this._main &&
            typeof this._main.isTouchMode === 'function' &&
            this._main.isTouchMode()
        );
        TextRenderer.render_text(ctx, 'Select Song:', Util.WID * 0.7, Util.WID * 0.02, 20, 0x000000);
        TextRenderer.render_text(
            ctx,
            isTouch
                ? 'Tap a song — Left / Up / Right zones to play!'
                : 'Arrow keys (left, right, up) to play!',
            Util.WID * 0.1,
            Util.HEI * 0.91,
            isTouch ? 18 : 20,
            0x000000
        );
    }

    _renderButton(ctx, b, hovered) {
        ctx.save();
        ctx.translate(b.x, b.y);

        drawRoundRectPath(ctx, -115, -40, 370, 80, 15);
        ctx.fillStyle = hovered ? '#FFF0F5' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#000000';
        ctx.stroke();

        TextRenderer.render_text(ctx, b.maintext, -30, -30, 25, 0x000000);
        TextRenderer.render_text(ctx, b.subtext, -30, 5, 13, 0x000000);
        TextRenderer.render_text(ctx, b.difdesc, -105, -10, 13, b.difcolor);

        const rec = SaveManager.getRecord(b.key);
        if (rec && rec.bestRank && rec.bestRank !== 'Failed') {
            const label = `Best: ${rec.bestRank} (${rec.bestScore})`;
            TextRenderer.render_text(ctx, label, 245, 22, 10, 0x666666, 'right', 165);
        }

        ctx.restore();
    }

    dispose() {}
}
