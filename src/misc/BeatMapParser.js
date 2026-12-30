import { Song } from '../models/Song.js';
import { TimingPoint } from '../models/TimingPoint.js';
import { Enemy } from '../models/Enemy.js';

export class BeatMapParser {
    static parseBeatmapFile(data) {
        const map = {};
        const rawTimingPointsArray = [];
        const rawHitObjectsArray = [];

        const lines = data.replace(/\r/g, '').split('\n');

        let iteratingTimingPoints = false;
        let iteratingHitObjects = false;

        for (let i = 0, len = lines.length; i < len; i++) {
            const str = lines[i];

            const index = str.indexOf(':');
            if (index !== -1 && !iteratingTimingPoints && !iteratingHitObjects) {
                map[str.substring(0, index)] = str.substring(index + 1, str.length);
            } else {
                if (iteratingTimingPoints) {
                    if (str === '') {
                        iteratingTimingPoints = false;
                        continue;
                    }
                    rawTimingPointsArray.push(str);
                } else if (iteratingHitObjects) {
                    if (str === '') {
                        iteratingHitObjects = false;
                        continue;
                    }
                    rawHitObjectsArray.push(str);
                }
                if (str === '[TimingPoints]') {
                    iteratingTimingPoints = true;
                } else if (str === '[HitObjects]') {
                    iteratingHitObjects = true;
                }
            }
        }

        const title = map['Title'] || '';
        const artist = map['Artist'] || '';
        const difficulty = parseInt(map['OverallDifficulty'], 10) || 0;

        const song = new Song(
            title,
            artist,
            difficulty,
            BeatMapParser.parseHitObjects(rawHitObjectsArray),
            BeatMapParser.parseTimingPoints(rawTimingPointsArray)
        );
        return song;
    }

    static parseTimingPoints(array) {
        const timingPointsArray = [];
        let initBPM = 0;

        for (let i = 0, len = array.length; i < len; i++) {
            if (array[i].indexOf(',') !== -1) {
                const parts = array[i].split(',');
                const tp = new TimingPoint(0, 0.0, 0);

                tp.time = parseInt(parts[0], 10);
                const rawBpm = parseFloat(parts[1]);
                if (rawBpm < 0) {
                    tp.bpm = initBPM / (rawBpm / -100.0); // -100 -> 1x bpm, -50 -> 2x bpm, -200 -> 0.5x bpm
                } else {
                    initBPM = rawBpm;
                    tp.bpm = initBPM;
                }
                tp.beatsPerMeasure = parseInt(parts[2], 10);

                timingPointsArray.push(tp);
            }
        }
        return timingPointsArray;
    }

    static parseHitObjects(array) {
        const hitObjectsArray = [];
        let currentId = 0;

        for (let i = 0, len = array.length; i < len; i++) {
            if (array[i].indexOf(',') !== -1) {
                const parts = array[i].split(',');
                if (parts.length === 7) {
                    continue;
                }

                const enemy = new Enemy(0);
                enemy.time = parseInt(parts[2], 10);

                const comboNum = parseInt(parts[3], 10);
                if (comboNum === 5 || comboNum === 6) {
                    currentId++;
                }
                enemy.comboId = currentId;

                hitObjectsArray.push(enemy);
            }
        }
        return hitObjectsArray;
    }
}
