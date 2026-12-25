export const PAGE_COUNT = 12;

/**
 * Trains from which each page can be found, two per station. The Traveller rides
 * every train until the pages due so far are home, so none can be missed for good.
 */
export const pageTrains: readonly number[] = [2, 4, 7, 10, 14, 18, 22, 26, 30, 34, 38, 41];

/** Which arrival on the train is the Traveller. */
export const travellerArrival = 5;

/** Coins from the daily visitor. Missing a day costs nothing. */
export const dailyGift = 100;
