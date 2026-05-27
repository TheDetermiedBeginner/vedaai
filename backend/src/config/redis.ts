import IORedis from 'ioredis';
import { config } from '../config';

export const redis = new IORedis(config.redisUrl, {
  maxRetriesPerRequest: null,
});

redis.on('connect', () => console.log('[Redis] Connected'));
redis.on('error', (err) => console.error('[Redis] Error:', err));
