import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per story: src/content/stories/<object>/<culture>-<level>.md
// The body is the adapted story; the frontmatter below is validated at build time,
// so a story with a missing source or a wrong level fails `npm run build`.
const stories = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/stories' }),
  schema: z.object({
    // What the visitor sees and how the form finds the story.
    title: z.string().min(1),
    object: z.string().regex(/^[a-z0-9-]+$/), // sky object id, e.g. "jupiter", "orion"
    culture: z.string().min(1), // e.g. "Mexica", "Greek", "Maori"
    level: z.enum(['8-12', '13-18']),
    interest: z.enum(['moon', 'planets', 'stars', 'constellations']),

    // Where the story comes from. At least one source, or the build fails.
    sources: z
      .array(
        z.object({
          title: z.string().min(1),
          author: z.string().min(1),
          year: z.number().int().optional(),
          url: z.url().optional(),
        }),
      )
      .min(1),

    // Each fact the story states, and where in which source it was checked.
    // Only a pointer (page, chapter), never the source's own wording: that is not ours to copy.
    claims: z
      .array(
        z.object({
          claim: z.string().min(1),
          source: z.number().int().min(0), // index into `sources`
          where: z.string().min(1), // e.g. "p. 112", "ch. 3"
        }),
      )
      .min(1),
    verified: z.coerce.date(), // day the claim-by-claim check passed

    // Polly narration in public/audio/. Optional until the audio pass runs.
    audio: z.string().regex(/^\/audio\/.+\.mp3$/).optional(),
  }).refine((s) => s.claims.every((c) => c.source < s.sources.length), {
    message: 'A claim points to a source that is not listed in `sources`.',
    path: ['claims'],
  }),
});

export const collections = { stories };
