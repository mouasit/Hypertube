import z from 'zod';

const BytesSchema = z.instanceof(Uint8Array);

export const MovieDetailsSchema = z.object({
  data: z.object({
    movie: z.object({
      imdb_code: z.string(),
      torrents: z.array(z.object({ url: z.string() })).nullish(),
    }),
  }),
});

export const BencodedTorrentSchema = z.object({
  announce: BytesSchema.optional().catch(undefined),
  'announce-list': z.array(z.array(BytesSchema)).optional().catch(undefined),
  info: z.object({
    name: BytesSchema,
    'piece length': z.number().int().positive(),
    pieces: BytesSchema,
    length: z.number().int().positive().optional(),
    files: z
      .array(
        z.object({ length: z.number().int().nonnegative(), path: z.array(BytesSchema).min(1) }),
      )
      .min(1)
      .optional(),
  }),
});

export const TorrentInfoSchema = z.object({ info: z.unknown() });

export const HttpTrackerSchema = z.object({ peers: BytesSchema });
