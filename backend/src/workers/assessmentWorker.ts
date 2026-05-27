import { Worker, Job } from 'bullmq';
import { redis } from '../config/redis';
import { connectDB } from '../config/database';
import { AssignmentModel } from '../models/Assignment';
import { generateQuestionPaper } from '../services/aiService';
import { ASSESSMENT_QUEUE } from '../services/queue';
import type { AssignmentInput } from '../../../shared/types';

interface AssessmentJobData {
  assignmentId: string;
  input: AssignmentInput;
}

// Socket.io emitter for worker → server communication via Redis pub/sub
async function publishEvent(event: string, data: object) {
  const pub = redis.duplicate();
  await pub.publish('socket-events', JSON.stringify({ event, data }));
  pub.disconnect();
}

async function processAssessment(job: Job<AssessmentJobData>) {
  const { assignmentId, input } = job.data;
  console.log(`[Worker] Processing job ${job.id} for assignment ${assignmentId}`);

  try {
    // Update status to processing
    await AssignmentModel.findByIdAndUpdate(assignmentId, { status: 'processing' });
    await publishEvent('job:started', { assignmentId, data: { message: 'Generating your question paper...' } });

    await job.updateProgress(10);

    // Generate with Claude
    await publishEvent('job:progress', { assignmentId, data: { progress: 30, message: 'AI is crafting questions...' } });
    const result = await generateQuestionPaper(input);

    await job.updateProgress(80);
    await publishEvent('job:progress', { assignmentId, data: { progress: 80, message: 'Structuring sections...' } });

    // Save result
    await AssignmentModel.findByIdAndUpdate(assignmentId, {
      status: 'completed',
      result,
    });

    await job.updateProgress(100);
    await publishEvent('job:completed', { assignmentId, data: { result } });

    console.log(`[Worker] Completed assignment ${assignmentId}`);
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error';
    console.error(`[Worker] Failed assignment ${assignmentId}:`, error);

    await AssignmentModel.findByIdAndUpdate(assignmentId, {
      status: 'failed',
      error,
    });

    await publishEvent('job:failed', { assignmentId, data: { error } });
    throw err;
  }
}

async function startWorker() {
  await connectDB();

  const worker = new Worker<AssessmentJobData>(ASSESSMENT_QUEUE, processAssessment, {
    connection: redis,
    concurrency: 3,
  });

  worker.on('completed', (job) => console.log(`[Worker] Job ${job.id} completed`));
  worker.on('failed', (job, err) => console.error(`[Worker] Job ${job?.id} failed:`, err.message));

  console.log('[Worker] Assessment worker started');
}

startWorker().catch(console.error);
