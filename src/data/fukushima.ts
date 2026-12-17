/**
 * Facts about the Fukushima app. The home page and the privacy policy read this file.
 * Change the permission list here, and both pages change.
 * The list must match the list on the Google consent screen.
 */

export const facts = {
  name: 'Fukushima',
  repo: 'https://github.com/thatkazuk1/fukushima',
  setupGuide: 'https://github.com/thatkazuk1/fukushima/blob/master/docs/GCAL-SETUP.md',
  license: 'MIT',
  contact: 'tech@kazuki.uk',
  developer: 'Desmond Edem',
  // Update this date each time the policy text changes.
  policyUpdated: '2026-12-17',
  // Where the app keeps its files on the user's computer.
  stateDir: '~/.local/state/fukushima/gcal/',
  flagsFile: '~/.local/state/fukushima/flags.json',
  // How far back and ahead the app reads events (default values in scripts/gcal.py).
  daysBack: 35,
  daysAhead: 180,
} as const;

export interface Scope {
  id: string;
  data: string;
  why: string;
}

// Narrow list: the plan before the Google review.
// TODO: The code of Fukushima requests calendar.readonly today. Change it to this list.
export const scopes: Scope[] = [
  {
    id: 'openid',
    data: 'A sign-in identity for your Google account.',
    why: 'Fukushima must know which Google account you link.',
  },
  {
    id: 'email',
    data: 'The email address of your Google account.',
    why: 'Fukushima shows the address in the account list. It also names the file that holds your tokens.',
  },
  {
    id: 'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
    data: 'The list of your calendars: the name and the identifier of each calendar, and whether you show it in Google Calendar.',
    why: 'Fukushima must know which calendars to read. It reads only the calendars that you show.',
  },
  {
    id: 'https://www.googleapis.com/auth/calendar.events.readonly',
    data: 'The events on those calendars. Fukushima asks Google for these fields only: identifier, title, start, end and status.',
    why: 'Fukushima shows these events in the calendar, next to your local events.',
  },
];
