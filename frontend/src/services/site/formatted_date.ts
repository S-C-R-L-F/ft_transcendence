// formattage de la date reçu brute du back par un format jour mois année (ex: 11 novemmbre 2026)
export const formattedDate = (rawDate: string | null | undefined, locale = 'fr-FR'): string => {
	if (!rawDate)
		return ''
	const newDate = new Date(rawDate).toLocaleDateString(locale, {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		// même jour affiché quel que soit le fuseau du navigateur
		timeZone: 'UTC',
	})
	return newDate
}