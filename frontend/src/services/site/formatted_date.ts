// Formats the raw date received from the backend as day, month, and year (e.g. November 11, 2026)
export const formattedDate = (rawDate: string | null | undefined, locale = 'fr-FR'): string => {
	if (!rawDate)
		return ''
	const newDate = new Date(rawDate).toLocaleDateString(locale, {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		// Display the same day regardless of the browser's time zone
		timeZone: 'UTC',
	})
	return newDate
}