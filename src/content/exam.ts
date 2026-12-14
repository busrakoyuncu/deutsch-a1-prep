import { settingsStore } from '@/db/local';
import { blueprints } from './loader';
import type { Blueprint } from './schema';

/** The exam chosen in the settings. Scoring and the guide read everything from it. */
export function useBlueprint(): Blueprint {
  const { provider } = settingsStore.use();
  return blueprints.find((blueprint) => blueprint.provider === provider) ?? blueprints[0]!;
}
