import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const createModelSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  path: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(['sql', 'dbt', 'python']),
  projectId: z.uuid(),
});

export class CreateModelDto extends createZodDto(createModelSchema) {}
