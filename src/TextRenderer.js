export class TextRenderer {
    static colorToCss(c) {
        if (typeof c === 'string') return c;
        const hex = ((c >>> 0) & 0xFFFFFF).toString(16).padStart(6, '0');
        return '#' + hex;
    }

    static render_text(ctx, text, x, y, fontsize = 12, color = 0xFFFFFF, align = 'left', maxWidth = null) {
        if (!ctx || text === null || text === undefined) return;
        const str = String(text);

        ctx.save();
        ctx.font = `${fontsize}px 'Game', sans-serif`;
        ctx.fillStyle = TextRenderer.colorToCss(color);
        ctx.textAlign = align || 'left';
        ctx.textBaseline = 'top';

        const lines = str.split('\n');
        const lineHeight = fontsize * 1.25;
        for (let i = 0; i < lines.length; i++) {
            const ly = y + i * lineHeight;
            if (maxWidth !== null && maxWidth !== undefined) {
                ctx.fillText(lines[i], x, ly, maxWidth);
            } else {
                ctx.fillText(lines[i], x, ly);
            }
        }
        ctx.restore();
    }
}
