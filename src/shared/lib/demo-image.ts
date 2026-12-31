/** Demo-only image URL helper used by feature demo data modules. */
export function demoImage(seed: string, width = 900, height = 700) {
  return `https://picsum.photos/seed/nanaven-${seed}/${width}/${height}`;
}

/** Demo-only relative date helper used by feature demo data modules. */
export function daysAgo(n: number) {
  return new Date(Date.now() - n * 86400000).toISOString();
}
