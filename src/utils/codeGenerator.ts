import { CategoryCounters } from '../types';

const LEGACY_COUNTERS_KEY = 'coleciona_category_counters_v1';

const getCountersKey = (userId?: string) =>
  userId ? `coleciona_category_counters_${userId}_v2` : LEGACY_COUNTERS_KEY;

export const defaultCounters: CategoryCounters = {
  AF: 0,
  LI: 0,
  MG: 0,
  CS: 0,
};

export const demoDefaultCounters: CategoryCounters = {
  AF: 4, // Next Action Figure AF000005
  LI: 3, // Next Livro LI000004
  MG: 3, // Next Mangá MG000004
  CS: 1, // Next Custom CS000002
};

export function getStoredCounters(userId?: string, isDemo: boolean = false): CategoryCounters {
  const baseDefaults = isDemo ? demoDefaultCounters : defaultCounters;
  if (isDemo) {
    return { ...baseDefaults };
  }
  try {
    const saved = localStorage.getItem(getCountersKey(userId));
    if (saved) {
      return { ...baseDefaults, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error('Error reading counters from storage', e);
  }
  return { ...baseDefaults };
}

export function saveCounters(counters: CategoryCounters, userId?: string, isDemo: boolean = false): void {
  if (isDemo) return;
  try {
    localStorage.setItem(getCountersKey(userId), JSON.stringify(counters));
  } catch (e) {
    console.error('Error saving counters to storage', e);
  }
}

export function clearCountersStorage(userId?: string): void {
  try {
    localStorage.removeItem(LEGACY_COUNTERS_KEY);
    if (userId) {
      localStorage.removeItem(getCountersKey(userId));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Computes the next available internal code without mutating storage counters.
 * Always reuses the lowest freed positive number for the prefix (e.g., AF000001).
 */
export function peekNextInternalCode(
  prefix: string,
  existingCodes: string[] = []
): { code: string; nextNumber: number; highestUsed: number } {
  const cleanPrefix =
    (prefix || 'CS')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || 'CS';

  const usedNumbers = new Set<number>();
  for (const existing of existingCodes) {
    if (existing.toUpperCase().startsWith(cleanPrefix)) {
      const suffix = existing.slice(cleanPrefix.length);
      if (/^\d+$/.test(suffix)) {
        const numericPart = parseInt(suffix, 10);
        if (!Number.isNaN(numericPart) && numericPart > 0) {
          usedNumbers.add(numericPart);
        }
      }
    }
  }

  let nextNumber = 1;
  while (usedNumbers.has(nextNumber)) {
    nextNumber += 1;
  }

  const paddedNumber = String(nextNumber).padStart(6, '0');
  const code = `${cleanPrefix}${paddedNumber}`;

  let highestUsed = nextNumber;
  for (const num of usedNumbers) {
    if (num > highestUsed) highestUsed = num;
  }

  return { code, nextNumber, highestUsed };
}

/**
 * Generates an immutable sequential code with category prefix, e.g., AF000001.
 * Reuses any freed code when an item is deleted by picking the lowest unused number.
 */
export function generateNextInternalCode(
  prefix: string,
  userId?: string,
  isDemo: boolean = false,
  existingCodes: string[] = []
): { code: string; updatedCounters: CategoryCounters } {
  const cleanPrefix =
    (prefix || 'CS')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || 'CS';
  const counters = getStoredCounters(userId, isDemo);
  const { code, highestUsed } = peekNextInternalCode(cleanPrefix, existingCodes);

  const updatedCounters = {
    ...counters,
    [cleanPrefix]: highestUsed,
  };

  saveCounters(updatedCounters, userId, isDemo);
  return { code, updatedCounters };
}
