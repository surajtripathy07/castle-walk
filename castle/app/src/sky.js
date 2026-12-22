// The one place for sky, weather and moon. Only night exists so far; other hours and weathers belong here.
export const SKY = { hour: 'night', weather: 'clear', moon: [.5015, .6219, .6018], moonC: [.50, .66, 1.0], skyC: [.20, .30, .52], zenith: [.006, .012, .036], horizon: [.040, .062, .115], haze: [.018, .026, .046] };
// The castle's own light at each hour (hour.js daylight fades between them). moonC is whatever comes through the windows along SKY.moon: moonlight, or the sun's by day; skyC the sky's light through them;
// torch how strong the flames are; nightK how much of the night sky (stars, the Milky Way, the moon's face) shows; sunDir and sunC the sun in the castle's own sky (the open tops), as the grounds have it.
export const INDOOR = {
  night: { moonC: SKY.moonC, skyC: SKY.skyC, zenith: SKY.zenith, horizon: SKY.horizon, haze: SKY.haze, cloud: [.05, .065, .10], sunDir: [0, -1, 0], sunC: [0, 0, 0], nightK: 1, torch: 1 },
  morning: { moonC: [2.4, 2.2, 1.85], skyC: [1.6, 1.9, 2.4], zenith: [.16, .30, .60], horizon: [.55, .62, .70], haze: [.48, .55, .62], cloud: [.78, .80, .84], sunDir: [.78, .33, -.53], sunC: [1.6, 1.45, 1.2], nightK: 0, torch: .65 },
  dusk: { moonC: [2.0, 1.1, .6], skyC: [.98, .72, .85], zenith: [.08, .10, .26], horizon: [.70, .42, .36], haze: [.42, .30, .32], cloud: [.55, .38, .40], sunDir: [-.56, .17, .81], sunC: [1.6, .8, .4], nightK: .12, torch: .85 },
};
