export class UIParticle {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.alpha = 1;
        this.scaleX = 1;
        this.scaleY = 1;
        this.rotation = 0;
    }

    update(game) {}

    render(ctx) {}

    should_remove() {
        return true;
    }

    do_remove() {}
}
