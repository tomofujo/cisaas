import client from './claude-client';
import { POLICY_GENERATION_SYSTEM_PROMPT, PolicyGenerationContext, buildPolicyGenerationPrompt } from './prompts';

export interface PolicyStreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullText: string) => void;
  onError: (error: Error) => void;
}

export async function generatePolicyStream(
  ctx: PolicyGenerationContext,
  callbacks: PolicyStreamCallbacks,
): Promise<void> {
  const userPrompt = buildPolicyGenerationPrompt(ctx);
  let fullText = '';

  try {
    const stream = client.messages.stream({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      system: POLICY_GENERATION_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userPrompt }],
    });

    stream.on('text', (text) => {
      fullText += text;
      callbacks.onToken(text);
    });

    const finalMessage = await stream.finalMessage();
    // Extract full text from final message content blocks
    const completeText = finalMessage.content
      .filter((block): block is { type: 'text'; text: string } => block.type === 'text')
      .map((block) => block.text)
      .join('');

    callbacks.onComplete(completeText || fullText);
  } catch (error) {
    callbacks.onError(error instanceof Error ? error : new Error(String(error)));
  }
}

export async function generatePolicySync(
  ctx: PolicyGenerationContext,
): Promise<string> {
  const userPrompt = buildPolicyGenerationPrompt(ctx);

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8192,
    system: POLICY_GENERATION_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userPrompt }],
  });

  return message.content
    .filter((block): block is { type: 'text'; text: string } => block.type === 'text')
    .map((block) => block.text)
    .join('');
}
