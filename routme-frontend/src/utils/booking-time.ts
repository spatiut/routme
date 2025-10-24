export function isWithinActionWindow(dateStr: string, timeStr: string) {
    const now = new Date();
    const scheduled = new Date(`${dateStr}T${timeStr}`);
    const windowStart = new Date(scheduled.getTime() - 60 * 60 * 1000);
    const windowEnd = new Date(scheduled.getTime() + 12 * 60 * 60 * 1000);
    return now >= windowStart && now <= windowEnd;
  }