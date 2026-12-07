// Input validation rules

// Valid username: 6 to 15 characters, letters and digits only
export const USERNAME_REGEX = /^[a-zA-Z0-9]{6,15}$/

// Valid email: 1 character before @, 1 character after @, one dot, and 2 characters after the dot
// export const MAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
export const MAIL_REGEX = /^(?!.*\.\.)[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

// Valid password: 8 to 40 characters, no spaces,
// with at least one lowercase letter, one uppercase letter, one digit, and one special character
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d\s])\S{8,40}$/
