/**
 * Access to the claude.ai `sample` capability that powers Ask the Companion. Outside claude.ai
 * (no `window.claude`), or when the runtime can't take all of the assistant's tools, there is
 * no sampler and the feature stays hidden.
 */
import { useEffect, useState } from 'react';

import { ASSISTANT_TOOLS } from '../../lib/assistant';
import type { Sampler } from '../../types/claude-runtime';

let samplerPromise: Promise<Sampler | null> | null = null;

/** Resolves to the sampler, or `null` when it is unavailable. Looked up once per page load. */
export function getSampler(): Promise<Sampler | null> {
  samplerPromise ??= (async () => {
    if (!window.claude?.use) return null;
    const sampler = await window.claude.use('sample').catch(() => null);
    if (!sampler) return null;
    const limits = await sampler.limits?.().catch(() => null);
    return sampler.limits && (!limits?.tools || limits.tools.maxCount < ASSISTANT_TOOLS.length)
      ? null
      : sampler;
  })();
  return samplerPromise;
}

/** Whether Ask the Companion can run here; `false` until the check finishes. */
export function useAskCompanionAvailable(): boolean {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let active = true;
    getSampler().then((sampler) => {
      if (active) setAvailable(!!sampler);
    });
    return () => {
      active = false;
    };
  }, []);
  return available;
}
