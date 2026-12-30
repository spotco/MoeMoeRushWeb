import { Util } from './Util.js';
import { Resource } from './Resource.js';
import { TextRenderer } from './TextRenderer.js';
import { soundManager } from './SoundManager.js';
import { SaveManager } from './SaveManager.js';
import { S3DGameEngine } from './S3DGameEngine.js';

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

export class EndCard {
    constructor(main) {
        this._main = main;
        this._hoveredBtn = null; // 'menu' | 'retry' | null
        this._disposed = false;

        this._btnX = Util.WID * 0.85; // 850 (Main Menu: x 750..950, y 360..440)
        this._btnY = Util.HEI * 0.80; // 400
        this._retryBtnX = 645; // Retry: x 565..725, y 360..440
        this._retryBtnY = Util.HEI * 0.80; // 400

        // Play end jingle immediately and girl_end voice after 500ms
        Resource.RESC_SFX_END_JINGLE.play(0, 0, 0.6);
        this._voiceTimer = setTimeout(() => {
            this._voiceTimer = null;
            if (!this._disposed) {
                Resource.RESC_GIRL_END.play(0, 0, 0.6);
            }
        }, 500);

        // Compute rank matching EndCard.as (handling total === 0 safely)
        const total =
            S3DGameEngine.CT_PERFECT +
            S3DGameEngine.CT_GOOD +
            S3DGameEngine.CT_OK +
            S3DGameEngine.CT_MISS;

        let rank = 'Failed';
        if (!S3DGameEngine.DID_FAIL) {
            if (total === 0) {
                rank = 'F';
            } else if (S3DGameEngine.CT_PERFECT / total > 0.9) {
                rank = 'A+';
            } else if (S3DGameEngine.CT_PERFECT / total > 0.8) {
                rank = 'A';
            } else if (S3DGameEngine.CT_PERFECT / total > 0.7) {
                rank = 'B';
            } else if (S3DGameEngine.CT_PERFECT / total > 0.6) {
                rank = 'C';
            } else {
                rank = 'F';
            }
        }
        this.rank = rank;

        // Persist result via SaveManager
        this._isNewBest = false;
        if (Resource.TAR_SONG_KEY) {
            const prevRec = SaveManager.getRecord(Resource.TAR_SONG_KEY);
            const prevCleared = !!(prevRec && prevRec.bestRank && prevRec.bestRank !== 'Failed');
            const prevBest = prevCleared ? (prevRec.bestScore || 0) : 0;
            this._isNewBest = !S3DGameEngine.DID_FAIL && (!prevCleared || S3DGameEngine.SCORE > prevBest);
            SaveManager.recordResult(Resource.TAR_SONG_KEY, {
                score: S3DGameEngine.SCORE,
                maxCombo: S3DGameEngine.CT_MAX_COMBO,
                rank: this.rank,
                didFail: S3DGameEngine.DID_FAIL,
            });
        }

        const lines = [
            'Thanks for playing!',
            '',
            'Score:' + S3DGameEngine.SCORE,
            '',
            'Perfect:' + S3DGameEngine.CT_PERFECT,
            'Great:' + S3DGameEngine.CT_GOOD,
            'Ok:' + S3DGameEngine.CT_OK,
            '',
            'Max Combo: ' + S3DGameEngine.CT_MAX_COMBO,
            '',
            'Rank: ' + this.rank,
        ];
        if (this._isNewBest && !S3DGameEngine.DID_FAIL) {
            lines.push('NEW BEST!');
        }
        this._lines = lines;
    }

    _hitTestMenuBtn(mx, my) {
        const left = this._btnX - 100;
        const top = this._btnY - 40;
        return mx >= left && mx <= left + 200 && my >= top && my <= top + 80;
    }

    _hitTestRetryBtn(mx, my) {
        const left = this._retryBtnX - 80;
        const top = this._retryBtnY - 40;
        return mx >= left && mx <= left + 160 && my >= top && my <= top + 80;
    }

    onMouseMove(mx, my) {
        if (this._hitTestMenuBtn(mx, my)) {
            this._hoveredBtn = 'menu';
        } else if (this._hitTestRetryBtn(mx, my)) {
            this._hoveredBtn = 'retry';
        } else {
            this._hoveredBtn = null;
        }
        return this._hoveredBtn !== null;
    }

    onClick(mx, my) {
        if (this._hitTestRetryBtn(mx, my)) {
            this.dispose();
            this._main.begin_game();
            return true;
        }
        if (this._hitTestMenuBtn(mx, my)) {
            this.dispose();
            this._main.show_menu();
            return true;
        }
        return false;
    }

    update(dtMs) {}

    render(ctx) {
        if (Resource.RESC_END_CARD) {
            ctx.drawImage(Resource.RESC_END_CARD, 0, 0, Util.WID, Util.HEI);
        } else {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, Util.WID, Util.HEI);
        }

        // Right-aligned results text in box x = 650..950 (width 300), size 21, white
        const rightX = Util.WID * 0.65 + 300;
        let curY = Util.HEI * 0.035;
        for (const line of this._lines) {
            if (line.length > 0) {
                const color = line === 'NEW BEST!' ? 0xFFE066 : 0xFFFFFF;
                TextRenderer.render_text(ctx, line, rightX, curY, 21, color, 'right', 300);
                curY += 23;
            } else {
                curY += 14;
            }
        }

        // "Retry" button at (645, 400), rect (-80, -40, 160, 80) radius 15
        ctx.save();
        ctx.translate(this._retryBtnX, this._retryBtnY);
        drawRoundRectPath(ctx, -80, -40, 160, 80, 15);
        ctx.fillStyle = this._hoveredBtn === 'retry' ? '#FFF0F5' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#000000';
        ctx.stroke();

        TextRenderer.render_text(ctx, 'Retry', 0, -20, 25, 0x000000, 'center');
        ctx.restore();

        // "Main Menu" button at (850, 400), rect (-100, -40, 200, 80) radius 15
        ctx.save();
        ctx.translate(this._btnX, this._btnY);
        drawRoundRectPath(ctx, -100, -40, 200, 80, 15);
        ctx.fillStyle = this._hoveredBtn === 'menu' ? '#FFF0F5' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#000000';
        ctx.stroke();

        TextRenderer.render_text(ctx, 'Main Menu', -85, -20, 25, 0x000000);
        ctx.restore();
    }

    dispose() {
        this._disposed = true;
        if (this._voiceTimer !== null) {
            clearTimeout(this._voiceTimer);
            this._voiceTimer = null;
        }
        soundManager.stopGroup('end');
        soundManager.stopGroup('voice');
        soundManager.stopGroup('sfx');
    }
}
