import { Util } from '../Util.js';

export class EnemyResult {
    static TYPE_PERFECT = "TYPE_PERFECT";
    static TYPE_GREAT = "TYPE_GREAT";
    static TYPE_OK = "TYPE_OK";
    static TYPE_MISS = "TYPE_MISS";

    static POINT_VALUE_PERFECT = 500;
    static POINT_VALUE_GREAT = 200;
    static POINT_VALUE_OK = 50;
    static POINT_VALUE_MISS = 0;

    constructor(type, enemy) {
        this.type = type;
        this.enemy = enemy;
        if (this.type === EnemyResult.TYPE_PERFECT) {
            this.pointValue = EnemyResult.POINT_VALUE_PERFECT;
        } else if (this.type === EnemyResult.TYPE_GREAT) {
            this.pointValue = EnemyResult.POINT_VALUE_GREAT;
        } else if (this.type === EnemyResult.TYPE_OK) {
            this.pointValue = EnemyResult.POINT_VALUE_OK;
        } else if (this.type === EnemyResult.TYPE_MISS) {
            this.pointValue = EnemyResult.POINT_VALUE_MISS;
        } else {
            Util.assert(false, "Unknown EnemyResult type: " + type);
        }
    }
}
