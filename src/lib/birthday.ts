/** Her birthday: 1 January (month is 0-based like Date). */
export const BIRTHDAY = { month: 0, day: 1 } as const;

/** Days after the birthday during which the site stays in "celebration" mode. */
export const CELEBRATION_WINDOW_DAYS = 31;

export type BirthdayStatus =
  | {
      kind: "countdown";
      target: Date;
      days: number;
      hours: number;
      minutes: number;
      seconds: number;
    }
  | { kind: "celebrate"; year: number; isToday: boolean };

/**
 * Works for any year: counts down to the next 1 January, and from the birthday
 * itself through the celebration window it reports "celebrate" (never a negative timer).
 */
export function getBirthdayStatus(
  now: Date,
  birthday: { month: number; day: number } = BIRTHDAY,
  windowDays: number = CELEBRATION_WINDOW_DAYS,
): BirthdayStatus {
  const year = now.getFullYear();
  const thisYear = new Date(year, birthday.month, birthday.day);
  const windowEnd = new Date(year, birthday.month, birthday.day + windowDays);

  if (now >= thisYear && now < windowEnd) {
    const isToday = now.getMonth() === birthday.month && now.getDate() === birthday.day;
    return { kind: "celebrate", year, isToday };
  }

  const target = now < thisYear ? thisYear : new Date(year + 1, birthday.month, birthday.day);
  const total = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  return {
    kind: "countdown",
    target,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
