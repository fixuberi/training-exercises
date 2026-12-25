# Scheduling time checklist

- Compare full date-times, never bare hours: `startHour`/`endHour` checks miss windows that cross midnight (23:00–01:00) and ignore minutes and seconds.
- Read local time with `Intl.DateTimeFormat(...).formatToParts` in the person's IANA zone; never rebuild a `Date` from `toLocaleString`, because that reads it in the server's zone.
- Model a shift as one occurrence (start day D, end D or D+1) and check the whole request fits inside it, so overnight shifts like 22–06 work.
- Check that the window is valid using real instants (`end > start`), not local clock times: on a DST fall-back night the local clock goes backwards.
- Test the edge cases at two server time zones (e.g. `TZ=UTC` and `TZ=Asia/Tokyo`): midnight, exact end hour, night shift, both DST changes and a midnight DST zone (America/Santiago).
