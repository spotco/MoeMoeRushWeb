import { Util } from '../Util.js';
import { Enemy } from './Enemy.js';
import { EnemyResult } from './EnemyResult.js';

export class Song {
    static MAX_HEALTH = 10;
    static PERFECT_RATIO = 0.3;
    static GREAT_RATIO = 0.5;

    constructor(title, artist, difficulty, enemies, timingPoints) {
        this.title = title;
        this.artist = artist;
        this.difficulty = difficulty;
        this.music = null;
        this.enemies = enemies;
        this.timingPoints = timingPoints;

        // Shallow copies
        this.savedTimingPoints = timingPoints.concat();
        this.savedEnemies = enemies.concat();

        this.playerHealth = Song.MAX_HEALTH;
        this.combo = 0;
        this.points = 0;

        this.assignSides(this.enemies);
        this.assignTypes(this.enemies);
        this.testInvariants();
    }

    assignSides(enemies) {
        let seedValue = 0;
        for (let i = 0; i < this.title.length; i++) {
            seedValue = (seedValue + (enemies.length * this.title.charCodeAt(i))) | 0;
            seedValue = (seedValue + (this.timingPoints.length * this.title.charCodeAt(i) + 7)) | 0;
        }
        Util.seedRandom(seedValue);

        for (let i = 0; i < enemies.length; i++) {
            const sideId = Math.floor(Math.abs(Util.random() * 3));
            if (enemies[i].side == null) {
                if (sideId === 0) {
                    enemies[i].side = Enemy.SIDE_LEFT;
                } else if (sideId === 1) {
                    enemies[i].side = Enemy.SIDE_RIGHT;
                } else if (sideId === 2) {
                    enemies[i].side = Enemy.SIDE_UP;
                }
            }
        }
    }

    assignTypes(enemies) {
        let seedValue = 0;
        for (let i = 0; i < this.title.length; i++) {
            seedValue = (seedValue + (enemies.length * this.title.charCodeAt(i) * 7)) | 0;
            seedValue = (seedValue + (this.timingPoints.length * this.title.charCodeAt(i) + 11)) | 0;
        }
        Util.seedRandom(seedValue);

        for (let i = 0; i < enemies.length; i++) {
            const sideId = Math.floor(Math.abs(Util.random() * 3));
            if (enemies[i].type == null) {
                if (sideId === 0) {
                    enemies[i].type = Enemy.TYPE_HELICOPTER;
                } else if (sideId === 1) {
                    enemies[i].type = Enemy.TYPE_JET_FIGHTER;
                } else if (sideId === 2) {
                    enemies[i].type = Enemy.TYPE_NUKE;
                }
            }
        }
    }

    peekAtFirstEnemy() {
        if (this.enemies.length === 0) {
            return null;
        }
        return this.enemies[0];
    }

    popFirstEnemy() {
        return this.enemies.shift();
    }

    peekAtFirstTimingPoint() {
        if (this.timingPoints.length === 0) {
            return null;
        }
        return this.timingPoints[0];
    }

    popFirstTimingPoint() {
        return this.timingPoints.shift();
    }

    popAllEnemiesBeforeMoment(time) {
        if (this.enemies.length === 0) {
            return [];
        }

        const results = [];
        let foundEnemyBeyondMoment = false;
        while (!foundEnemyBeyondMoment) {
            if (this.enemies.length > 0 && this.enemies[0].time < time) {
                results.push(this.enemies.shift());
            } else {
                foundEnemyBeyondMoment = true;
            }
        }
        return results;
    }

    markEnemy(time, enemySide) {
        const applicableTimingPoint = this.getTimingPointForTime(time);

        // One quarter note - in milliseconds
        const timeMargin = applicableTimingPoint.getBPMAsMillisecondsPerBeat();

        // Find the two enemies on either side of the press time
        let frontEnemy = null;
        let backEnemy = null;
        let markedEnemy = null;

        for (let i = 0; i < this.savedEnemies.length; i++) {
            if (
                this.savedEnemies[i].side === enemySide &&
                !this.savedEnemies[i].hasBeenMarked() &&
                Math.abs(this.savedEnemies[i].time - time) <= timeMargin
            ) {
                if (this.savedEnemies[i].time < time) {
                    frontEnemy = this.savedEnemies[i];
                } else if (this.savedEnemies[i].time >= time) {
                    backEnemy = this.savedEnemies[i];
                    break;
                }
            }
        }

        if (frontEnemy && backEnemy) {
            if (Math.abs(frontEnemy.time - time) < Math.abs(backEnemy.time - time)) {
                markedEnemy = frontEnemy;
            } else {
                markedEnemy = backEnemy;
            }
        } else if (frontEnemy && !backEnemy) {
            markedEnemy = frontEnemy;
        } else if (backEnemy && !frontEnemy) {
            markedEnemy = backEnemy;
        } else {
            markedEnemy = null;
        }

        if (markedEnemy) {
            const timeDifference = Math.abs(markedEnemy.time - time);
            const differenceRatio = timeDifference / timeMargin;
            let resultType = null;

            if (differenceRatio <= Song.PERFECT_RATIO) {
                resultType = EnemyResult.TYPE_PERFECT;
                this.combo += 1;
            } else if (differenceRatio <= Song.GREAT_RATIO) {
                resultType = EnemyResult.TYPE_GREAT;
                this.combo += 1;
            } else {
                resultType = EnemyResult.TYPE_OK;
                this.combo = 0;
            }

            const enemyResult = new EnemyResult(resultType, markedEnemy);
            markedEnemy.enemyResult = enemyResult;
            this.points = Math.floor(this.points + ((0.07 * this.combo + 1) * enemyResult.pointValue));
            return enemyResult;
        }

        return null;
    }

    markEnemyMiss(enemy) {
        const enemyResult = new EnemyResult(EnemyResult.TYPE_MISS, enemy);
        enemy.enemyResult = enemyResult;
        this.combo = 0;
        return enemyResult;
    }

    damageHealth() {
        this.playerHealth = Math.max(0, this.playerHealth - 1);
    }

    recoverHealth() {
        this.playerHealth += 1;
    }

    getTimingPointForTime(time) {
        let mostRecentTimingPoint = null;
        for (let i = 0; i < this.savedTimingPoints.length; i++) {
            if (this.savedTimingPoints[i].time <= time) {
                mostRecentTimingPoint = this.savedTimingPoints[i];
            } else {
                if (!mostRecentTimingPoint) {
                    mostRecentTimingPoint = this.savedTimingPoints[i];
                }
                break;
            }
        }
        return mostRecentTimingPoint;
    }

    testInvariants() {
        for (let i = 0; i < this.enemies.length; i++) {
            Util.assert(this.enemies[i].side !== -1 && this.enemies[i].side != null);
        }

        for (let i = 0; i < this.timingPoints.length; i++) {
            Util.assert(this.timingPoints[i].bpm > 0);
        }
    }
}
