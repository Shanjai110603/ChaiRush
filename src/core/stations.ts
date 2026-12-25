import { specialEvery, specials, stations, type Station } from '../config/stations';

export function stationFor(train: number): Station {
  return stations.filter((station) => train >= station.fromTrain).at(-1) ?? stations[0]!;
}

export function specialFor(train: number): (typeof specials)[number] | null {
  if (train % specialEvery !== 0) return null;
  return specials[(train / specialEvery - 1) % specials.length] ?? null;
}
