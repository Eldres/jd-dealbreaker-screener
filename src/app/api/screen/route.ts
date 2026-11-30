import { z } from 'zod';
import { screenPosting } from '@/lib/agent';

const RequestSchema = z.object({ url: z.string().url() });

export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const parsed = RequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: 'Invalid or missing URL' }, { status: 400 });
  }

  const report = await screenPosting(parsed.data.url);
  return Response.json(report);
}
