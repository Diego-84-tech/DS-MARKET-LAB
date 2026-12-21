// Virtual currency values are integer cents. Deadlines are milliseconds.
const minute = 60000,
  hour = 60 * minute;
export const economy = {
  start: 100000,
  stakes: [500, 1000, 2500, 5000, 10000],
  daily: 10000,
  dailyDelay: 24 * hour,
  refill: 5000,
  refillDelay: 4 * hour,
  contribution: 500,
};
export const deadlines = {
  community: 15 * minute,
  invite: 15 * minute,
  matchMinutes: [10, 20, 30, 60],
  spectator: 2 * minute,
  probation: 24 * hour,
  warningLimit: 2,
};
