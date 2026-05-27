import { Router, Request, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { AssignmentModel } from '../models/Assignment';
import { assessmentQueue } from '../services/queue';
import type { AssignmentInput } from '../../../shared/types';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const AssignmentInputSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  subject: z.string().min(1, 'Subject is required'),
  gradeLevel: z.string().min(1, 'Grade level is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  questionTypes: z.array(z.enum(['mcq', 'short', 'long', 'true_false', 'fill_blank'])).min(1),
  numberOfQuestions: z.number().int().min(1).max(50),
  totalMarks: z.number().int().min(1).max(200),
  difficultyDistribution: z.object({
    easy: z.number().min(0).max(100),
    medium: z.number().min(0).max(100),
    hard: z.number().min(0).max(100),
  }).refine((d) => d.easy + d.medium + d.hard === 100, {
    message: 'Difficulty distribution must sum to 100',
  }),
  additionalInstructions: z.string().optional(),
});

// POST /api/assignments — create assignment and queue job
router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const body = JSON.parse(req.body.data || JSON.stringify(req.body));
    const validated = AssignmentInputSchema.safeParse(body);

    if (!validated.success) {
      return res.status(400).json({ error: 'Validation failed', details: validated.error.errors });
    }

    const input: AssignmentInput = {
      ...validated.data,
      fileContent: req.file ? req.file.buffer.toString('utf-8') : undefined,
    };

    const assignment = await AssignmentModel.create({ input, status: 'pending' });

    await assessmentQueue.add('generate', {
      assignmentId: assignment._id.toString(),
      input,
    });

    return res.status(201).json({
      assignmentId: assignment._id.toString(),
      status: 'pending',
      message: 'Assignment created. Generation started.',
    });
  } catch (err) {
    console.error('[Route] POST /assignments error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/assignments — list all assignments
router.get('/', async (_req: Request, res: Response) => {
  try {
    const assignments = await AssignmentModel.find()
      .sort({ createdAt: -1 })
      .select('-result.sections.questions') // Exclude heavy nested data from list
      .limit(50);
    return res.json(assignments);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/assignments/:id — get single assignment with full result
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const assignment = await AssignmentModel.findById(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    return res.json(assignment);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/assignments/:id/regenerate — re-queue generation
router.post('/:id/regenerate', async (req: Request, res: Response) => {
  try {
    const assignment = await AssignmentModel.findById(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });

    await AssignmentModel.findByIdAndUpdate(req.params.id, {
      status: 'pending',
      result: undefined,
      error: undefined,
    });

    await assessmentQueue.add('generate', {
      assignmentId: req.params.id,
      input: assignment.input,
    });

    return res.json({ message: 'Regeneration started' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
