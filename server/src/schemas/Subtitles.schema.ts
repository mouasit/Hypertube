import z from 'zod';

export const SubtitlesSearchSchema = z.object({
  data: z.array(
    z.object({ attributes: z.object({ files: z.array(z.object({ file_id: z.number() })) }) }),
  ),
});

export const SubtitlesDownloadSchema = z.object({ link: z.url() });
