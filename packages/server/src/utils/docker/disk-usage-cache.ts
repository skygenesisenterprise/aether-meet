/**
 * Compatibility re-export: the TTL cache is a generic primitive and now lives
 * in `utils/cache/ttl.ts`, independent of Docker or any infrastructure module.
 */
export { createTtlCache } from "../cache/ttl";
export type { TtlCache, TtlCacheOptions } from "../cache/ttl";
