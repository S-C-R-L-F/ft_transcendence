// regles de validation des inputs

// userName valide : 6 à 15 caractères, lettres et chiffres uniquement
export const USERNAME_REGEX = /^[a-zA-Z0-9]{6,15}$/

//mail valide : 1 caractère avant le @, 1 caractère après le @, 1 point, 2 caractères après le point
// export const MAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
export const MAIL_REGEX = /^(?!.*\.\.)[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

// Mot de passe valide : 8 à 40 caractères, sans espace,
// avec au moins une minuscule, une majuscule, un chiffre et un caractère spécial
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d\s])\S{8,40}$/
