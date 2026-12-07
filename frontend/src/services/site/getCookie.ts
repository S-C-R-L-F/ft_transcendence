// Reads a cookie's value by name
export function getCookie(name: string): string | null {
  // document.cookie looks like "a=1; csrftoken=xyz"
  const cookies = document.cookie.split('; ')                   // ["a=1", "csrftoken=xyz"]
  const found = cookies.find((c) => c.startsWith(name + '='))   // "csrftoken=xyz"
  return found ? decodeURIComponent(found.slice(name.length + 1)) : null
}