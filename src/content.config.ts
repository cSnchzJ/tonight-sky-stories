import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per story: src/content/stories/<object>/<culture>-<level>.md
// The body is the adapted story; the frontmatter below is validated at build time,
// so a story with a missing source or a wrong level fails `npm run build`.
const stories = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/stories' }),
  schema: z.object({
    // What the visitor sees and how the form finds the story.
    title: z.string().min(1),
    object: reference('objects'), // must exist in src/data/objects.json, or the build fails
    culture: z.string().min(1), // e.g. "Mexica", "Greek", "Maori"
    level: z.enum(['8-12', '13-18']),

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

// The sky objects. Two kinds:
// - fixed: stars and constellations, with J2000 coordinates and where they come from;
// - body: the Moon and planets, which move, so their position is computed for each date
//   by astronomy-engine (accurate to about an arcminute against JPL ephemerides).
const common = {
  name: z.string().min(1),
  interest: z.enum(['moon', 'planets', 'stars', 'constellations']),
  look: z.string().min(1), // what to look for, in our own words
};
const objects = defineCollection({
  loader: file('src/data/objects.json'),
  schema: z.discriminatedUnion('kind', [
    z.object({
      ...common,
      kind: z.literal('fixed'),
      ra: z.number().min(0).max(24), // right ascension, hours
      dec: z.number().min(-90).max(90), // declination, degrees
      constellation: z.string().regex(/^[A-Z][A-Za-z]{1,2}$/), // IAU code, e.g. Ori: drawn brighter on the map
      source: z.object({ title: z.string().min(1), url: z.url() }),
    }),
    z.object({
      ...common,
      kind: z.literal('body'),
      body: z.enum(['Moon', 'Mars', 'Jupiter', 'Saturn', 'Venus']),
    }),
  ]),
});

export const collections = { stories, objects };
