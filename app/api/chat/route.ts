import { NextResponse } from 'next/server';
import { runLocalInference } from '@/lib/ai/local-runner';

export async function POST(req: Request) {
  try {
    const { prompt, systemPrompt } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const response = await runLocalInference(prompt, systemPrompt);

    return NextResponse.json({ response });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
