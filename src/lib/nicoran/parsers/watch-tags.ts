import { z } from 'zod';
import { ValidationError } from '../errors';
import { parseJsonText } from './json';

const WatchTagSchema = z.object({
  name: z.string(),
  isLocked: z.boolean(),
});

const WatchTagsResponseSchema = z.object({
  data: z.object({
    response: z.object({
      $watchV4: z.object({
        data: z.object({
          tags: z.object({ items: z.array(WatchTagSchema) }),
        }),
      }),
    }),
  }),
});

export type WatchTag = z.infer<typeof WatchTagSchema>;

export function parseWatchTagsJson(jsonText: string): WatchTag[] {
  const result = WatchTagsResponseSchema.safeParse(parseJsonText(jsonText));
  if (!result.success) {
    throw new ValidationError('watch server-response carries no tag list', result.error.issues, {
      cause: result.error,
    });
  }
  return result.data.data.response.$watchV4.data.tags.items.filter((tag) => tag.name.length > 0);
}
