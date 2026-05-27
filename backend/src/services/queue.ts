import { Queue } from 'bullmq';
import { redis } from '../config/redis';

export const ASSESSMENT_QUEUE = 'assessment-generation';

export const assessmentQueue = new Queue(ASSESSMENT_QUEUE, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});
