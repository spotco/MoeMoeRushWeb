import { Util } from '../Util.js';

export class Enemy {
    static TYPE_EXAMPLE_FOR_TEST_PURPOSES = "TYPE_EXAMPLE_FOR_TEST_PURPOSES";
    static TYPE_HELICOPTER = "TYPE_HELICOPTER";
    static TYPE_JET_FIGHTER = "TYPE_JET_FIGHTER";
    static TYPE_NUKE = "TYPE_NUKE";

    static SIDE_UP = "SIDE_UP";
    static SIDE_LEFT = "SIDE_LEFT";
    static SIDE_RIGHT = "SIDE_RIGHT";
    static SIDE_DOWN = "SIDE_DOWN";

    constructor(time, type = null) {
        this.time = time;
        this.type = type;
        this.comboId = 0;
        this.side = null;
        this.enemyResult = null;
        this.baseEnemy = null;
    }

    hasBeenMarked() {
        return this.enemyResult != null;
    }

    sideAsBaseEnemySide() {
        if (this.side === Enemy.SIDE_LEFT) {
            return "side_left";
        } else if (this.side === Enemy.SIDE_UP) {
            return "side_top";
        } else if (this.side === Enemy.SIDE_RIGHT) {
            return "side_right";
        } else if (this.side === Enemy.SIDE_DOWN) {
            Util.assert(false, "lol there is no side down in Base Enemy, so an Enemy with side down can't convert");
        } else if (this.side == null) {
            Util.assert(false, "Enemy has a null side, can't convert");
        }
        Util.assert(false, "I dunno wat is wrong with this enemy's side");
        return null;
    }

    typeAsBaseEnemyType() {
        if (this.type === Enemy.TYPE_EXAMPLE_FOR_TEST_PURPOSES) {
            return "TYPE_EXAMPLE_FOR_TEST_PURPOSES";
        } else if (this.type === Enemy.TYPE_HELICOPTER) {
            return "TYPE_HELICOPTER";
        } else if (this.type === Enemy.TYPE_JET_FIGHTER) {
            return "TYPE_JET_FIGHTER";
        } else if (this.type === Enemy.TYPE_NUKE) {
            return "TYPE_NUKE";
        } else if (this.type == null) {
            Util.assert(false, "Enemy has a null type, can't convert");
        }
        Util.assert(false, "I dunno wat is wrong with this enemy's type");
        return null;
    }
}
