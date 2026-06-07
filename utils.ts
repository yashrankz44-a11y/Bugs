import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculatePoints(severity: string, hasScreenshot: boolean, hasVideo: boolean, hasClearSteps: boolean) {
  let points = 0;
  if (severity === 'valid') points += 10;
  if (severity === 'high') points += 20;
  if (severity === 'critical') points += 50;
  if (hasScreenshot) points += 5;
  if (hasVideo) points += 10;
  if (hasClearSteps) points += 5;
  return points;
}
