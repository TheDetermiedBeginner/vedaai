import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { config } from '../config';
import type { AssignmentInput, QuestionPaper } from '../../../shared/types';

const genAI = new GoogleGenerativeAI(config.geminiApiKey);

// Zod schema for validating Gemini's response
const QuestionSchema = z.object({
  id: z.number(),
  text: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  marks: z.number().positive(),
  type: z.enum(['mcq', 'short', 'long', 'true_false', 'fill_blank']),
  options: z.array(z.string()).optional(),
});

const SectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  instruction: z.string(),
  questions: z.array(QuestionSchema).min(1),
  totalMarks: z.number().positive(),
});

const QuestionPaperSchema = z.object({
  sections: z.array(SectionSchema).min(1),
  totalMarks: z.number().positive(),
  totalQuestions: z.number().positive(),
  generatedAt: z.string(),
});

function buildPrompt(input: AssignmentInput): string {
  const { easy, medium, hard } = input.difficultyDistribution;
  const typeDescriptions: Record<string, string> = {
    mcq: 'Multiple Choice (4 options, include options array)',
    short: 'Short Answer (2-3 sentences)',
    long: 'Long Answer / Essay',
    true_false: 'True or False',
    fill_blank: 'Fill in the Blank',
  };

  const typesDescription = input.questionTypes
    .map((t) => typeDescriptions[t] || t)
    .join(', ');

  const contextSection = input.fileContent
    ? `\n\nUse the following content as the primary source material for questions:\n---\n${input.fileContent.slice(0, 3000)}\n---`
    : '';

  return `You are an expert educator creating a structured exam/assessment paper.

Create a question paper with the following specifications:
- Subject: ${input.subject}
- Title: ${input.title}
- Grade Level: ${input.gradeLevel}
- Total Questions: ${input.numberOfQuestions}
- Total Marks: ${input.totalMarks}
- Question Types: ${typesDescription}
- Difficulty Distribution: ${easy}% Easy, ${medium}% Medium, ${hard}% Hard
${input.additionalInstructions ? `- Special Instructions: ${input.additionalInstructions}` : ''}${contextSection}

RULES:
1. Group questions into logical sections (Section A, B, C etc.) based on question type or topic
2. Each section must have a clear instruction like "Attempt all questions" or "Answer any 3 questions"
3. Difficulty must be spread according to the distribution given
4. Marks per question should be proportional (easy=less marks, hard=more marks)
5. For MCQ questions, always include an "options" array with exactly 4 choices
6. Questions must be specific, educational, and appropriate for ${input.gradeLevel}
7. Section totalMarks must equal the sum of all question marks in that section
8. Overall totalMarks must equal the sum of all section totalMarks

Respond with ONLY valid JSON matching this exact structure (no markdown, no explanation, no code blocks):
{
  "sections": [
    {
      "id": "A",
      "title": "Section A - Multiple Choice",
      "instruction": "Choose the correct answer for each question",
      "questions": [
        {
          "id": 1,
          "text": "Question text here",
          "difficulty": "easy",
          "marks": 1,
          "type": "mcq",
          "options": ["Option A", "Option B", "Option C", "Option D"]
        }
      ],
      "totalMarks": 10
    }
  ],
  "totalMarks": ${input.totalMarks},
  "totalQuestions": ${input.numberOfQuestions},
  "generatedAt": "${new Date().toISOString()}"
}`;
}

export async function generateQuestionPaper(input: AssignmentInput): Promise<QuestionPaper> {
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.7,
      maxOutputTokens: 4096,
    },
  });

  const prompt = buildPrompt(input);
  const result = await model.generateContent(prompt);
  const text = result.response.text();

  let parsed: unknown;
  try {
    // Strip any accidental markdown code blocks
    const cleaned = text.replace(/^```json?\s*/i, '').replace(/```\s*$/i, '').trim();
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Gemini returned invalid JSON');
  }

  const validated = QuestionPaperSchema.safeParse(parsed);
  if (!validated.success) {
    console.error('[AI] Validation errors:', validated.error.errors);
    throw new Error('Generated paper failed schema validation: ' + validated.error.message);
  }

  return validated.data as QuestionPaper;
}
