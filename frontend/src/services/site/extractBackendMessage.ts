// Extracts the backend error message and displays it to the user

// The backend returns an object containing a list of messages
// For example: const data = { email: ["Email already in use."], username: ["Username already in use."] }
// Object.keys(data);    // ["email", "username"]
// Object.values(data);  // ["Invalid email"], ["Username already in use."]]
// Object.entries(data); // [["email", ["Invalid email"]], ["username", ["Username already in use."]]]
export function extractBackendMessage (data : unknown) : string | null
{
  // If the received value is not an object or is null
  if (typeof data !== 'object' || data === null) 
	return null

  // Some API responses place field errors under an `errors` key.
  // The direct DRF format ({ username: [...], email: [...] }) is still supported.
  const responseData = 'errors' in data && typeof data.errors === 'object' && data.errors !== null
	? data.errors
	: data

  // Create a string array to collect the messages
  const message: string[] = []
  // Iterate over the values containing the messages
  // For each item in Object.values(data), assign it to dataMessage (recreated on each iteration)
  for (const dataMessage of Object.values(responseData))
  {
	// If it is an array, iterate over each message and push it into message
	// DRF: Django REST Framework field errors (status 400), e.g. username, email, or password
	if (Array.isArray(dataMessage))
	  message.push(...dataMessage.map(String))    // .map takes an array and returns a new array with its elements converted to strings
	                                              // String converts a value to a string
	// If it is a single string for a general error (request error, status 401, 403, 404, 405, etc.)
	// Push the message into the message variable
	else if (typeof dataMessage === 'string')
	  message.push(dataMessage)
  }
  return message.length > 0 ? message.join(' ') : null
}
// 401  Not logged in to a protected route  { "detail": "Authentication credentials were not provided." }
// 401  Invalid login credentials (SimpleJWT)  { "detail": "No active account found with the given credentials" }
// 403  Logged in, but not allowed to perform this action  { "detail": "You do not have permission to perform this action." }
// 404  Object not found  { "detail": "Not found." }
// 405  Invalid method (a GET request to a POST route)  { "detail": "Method \"GET\" not allowed." }
// 429  Too many requests (if a limit is configured)  { "detail": "Request was throttled. Expected available in 30 seconds." }
