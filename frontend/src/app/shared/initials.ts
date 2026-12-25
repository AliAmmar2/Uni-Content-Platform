export function getInitials(name: string | undefined, fallback: string): string {
  if (!name) {
    return fallback;
  }

  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
