export class TimingPoint {
    constructor(time, bpm, beatsPerMeasure) {
        this.time = time; // Milliseconds
        this.bpm = bpm;
        this.beatsPerMeasure = beatsPerMeasure;
    }

    getBPMAsMillisecondsPerBeat() {
        return (1000 / (this.bpm / 60));
    }
}
