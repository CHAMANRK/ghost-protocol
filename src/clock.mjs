// Game ghadi. hour = 0..24 (float). speed = game minute per real second.
export class Clock {
  constructor(startHour = 16.5, speed = 0.5) {
    this.hour = startHour;
    this.speed = speed;
    this.day = 0;
  }
  update(dt) {
    this.hour += (dt * this.speed) / 60;
    while (this.hour >= 24) { this.hour -= 24; this.day++; }
  }
  text() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }
}
