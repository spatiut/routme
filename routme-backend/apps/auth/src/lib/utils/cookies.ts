export function parseSameSite(
  value: string | undefined
): 'lax' | 'strict' | 'none' | undefined {
  const val = value?.toLowerCase();
  if (val === 'strict' || val === 'lax' || val === 'none') return val;
  return undefined;
}