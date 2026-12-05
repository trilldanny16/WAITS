/** Local calendar dates must not shift to tomorrow because UTC is already a day ahead. */
export function localWorkoutDate(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function nextWorkoutDates(now: Date, count = 7): string[] {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now)
    date.setDate(date.getDate() + index)
    return localWorkoutDate(date)
  })
}

export const HALF_HOUR_TIMES = Array.from({ length: 48 }, (_, index) =>
  String(Math.floor(index / 2)).padStart(2, '0') + ':' + (index % 2 ? '30' : '00'),
)

/** Preserve the existing minimum 30-minute lead time for same-day workouts. */
export function workoutTimeOptions(selectedDate: string, now: Date): string[] {
  const today = localWorkoutDate(now)
  if (selectedDate < today) return []
  if (selectedDate > today) return [...HALF_HOUR_TIMES]
  const earliest = new Date(now.getTime() + 30 * 60_000)
  if (localWorkoutDate(earliest) !== today) return []
  return HALF_HOUR_TIMES.filter(time => {
    const [hours, minutes] = time.split(':').map(Number)
    const candidate = new Date(now)
    candidate.setHours(hours, minutes, 0, 0)
    return candidate.getTime() >= earliest.getTime()
  })
}
