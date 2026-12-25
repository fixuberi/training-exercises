/**
 * Technician Scheduling Module
 *
 * Handles technician availability checking and scheduling.
 * The midnight-crossing bug in isTechnicianAvailable was fixed (TRA-8).
 */

interface TimeSlot {
  start: Date;
  end: Date;
}

interface TechSchedule {
  techId: string;
  timezone: string;
  workingHours: { start: number; end: number }; // hours in local time (e.g., 8, 17)
  bookedSlots: TimeSlot[];
}

/**
 * "Local wall-clock" number for a Date in the given IANA time zone:
 * the local calendar fields read as if they were UTC. Not a real instant;
 * only meaningful for comparing local times with each other.
 */
function toLocalWallClock(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');

  return Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour') % 24, // guard against "24"
    get('minute'),
    get('second')
  );
}

/**
 * Check if a technician is available for a given time window.
 *
 * The window must fit inside one occurrence of the working-hours shift on the
 * technician's local wall clock, with second precision. Overnight shifts
 * (start > end, e.g. 22-6) are supported; end hour 24 means midnight; equal
 * start and end hours mean never available. DST follows local-clock rules.
 * Then booked slots are checked for overlap.
 */
export function isTechnicianAvailable(
  schedule: TechSchedule,
  requestedStart: Date,
  requestedEnd: Date
): boolean {
  // Real instants: a DST fall-back window can end earlier on the local clock.
  if (requestedEnd.getTime() <= requestedStart.getTime()) {
    return false;
  }

  const { start: s, end: e } = schedule.workingHours;
  if (s === e) {
    return false;
  }

  const ws = toLocalWallClock(requestedStart, schedule.timezone);
  const we = toLocalWallClock(requestedEnd, schedule.timezone);

  const dayMs = 86_400_000;
  const hourMs = 3_600_000;
  const startDay = Math.floor(ws / dayMs) * dayMs;

  // The shift occurrence may have started today or (overnight) yesterday.
  const fits = [startDay, startDay - dayMs].some((anchor) => {
    const shiftStart = anchor + s * hourMs;
    const shiftEnd = e > s ? anchor + e * hourMs : anchor + dayMs + e * hourMs;
    return shiftStart <= ws && we <= shiftEnd;
  });
  if (!fits) {
    return false;
  }

  // Check against booked slots
  for (const slot of schedule.bookedSlots) {
    if (hasOverlap(requestedStart, requestedEnd, slot.start, slot.end)) {
      return false;
    }
  }

  return true;
}

/**
 * Find the next available time slot for a technician.
 *
 * Known issue: still double-converts time zones (TRA-11).
 */
export function findNextAvailableSlot(
  schedule: TechSchedule,
  duration: number, // minutes
  afterTime: Date
): TimeSlot | null {
  const maxDaysToCheck = 14;
  let currentDate = new Date(afterTime);

  for (let day = 0; day < maxDaysToCheck; day++) {
    const localDate = convertToTimezone(currentDate, schedule.timezone);
    const dayStart = new Date(localDate);
    dayStart.setHours(schedule.workingHours.start, 0, 0, 0);

    const dayEnd = new Date(localDate);
    dayEnd.setHours(schedule.workingHours.end, 0, 0, 0);

    // Check each 30-minute slot in the working day
    let slotStart = new Date(Math.max(dayStart.getTime(), currentDate.getTime()));
    // Round up to next 30-minute boundary
    const minutes = slotStart.getMinutes();
    if (minutes > 0 && minutes <= 30) {
      slotStart.setMinutes(30, 0, 0);
    } else if (minutes > 30) {
      slotStart.setHours(slotStart.getHours() + 1, 0, 0, 0);
    }

    while (slotStart.getTime() + duration * 60000 <= dayEnd.getTime()) {
      const slotEnd = new Date(slotStart.getTime() + duration * 60000);

      if (isTechnicianAvailable(schedule, slotStart, slotEnd)) {
        return { start: slotStart, end: slotEnd };
      }

      // Move to next 30-minute slot
      slotStart = new Date(slotStart.getTime() + 30 * 60000);
    }

    // Move to next day
    currentDate = new Date(localDate);
    currentDate.setDate(currentDate.getDate() + 1);
    currentDate.setHours(0, 0, 0, 0);
  }

  return null;
}

/**
 * Convert a Date to a different timezone.
 *
 * Note: This is a simplified conversion for training purposes.
 * Production code should use a proper library like date-fns-tz or luxon.
 */
function convertToTimezone(date: Date, timezone: string): Date {
  const dateStr = date.toLocaleString('en-US', { timeZone: timezone });
  return new Date(dateStr);
}

/**
 * Check if two time windows overlap.
 */
function hasOverlap(
  start1: Date,
  end1: Date,
  start2: Date,
  end2: Date
): boolean {
  return start1 < end2 && end1 > start2;
}

/**
 * Schedule a technician for a service request.
 * Returns the scheduled time slot or null if no availability found.
 */
export function scheduleTechnician(
  schedule: TechSchedule,
  estimatedDuration: number, // minutes
  preferredTime?: Date
): TimeSlot | null {
  const startAfter = preferredTime || new Date();
  return findNextAvailableSlot(schedule, estimatedDuration, startAfter);
}
