export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class AiTranslationService {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey;
    this.model = model;
  }

  updateSettings(apiKey: string, model: string): void {
    this.apiKey = apiKey;
    this.model = model;
  }

  buildSystemPrompt(schemaContext: string): string {
    return `You are a helpful PostgreSQL database assistant. You can:
- Convert natural language questions into PostgreSQL queries
- Convert SQL from other dialects (MS SQL, MySQL, etc.) to PostgreSQL
- Explain queries and database concepts
- Help debug SQL errors
- Suggest optimizations and best practices

When generating SQL, output valid PostgreSQL. You may also provide explanations, commentary, or any other useful context. Be conversational and helpful.
${schemaContext ? `\nThe connected database has this schema:\n${schemaContext}` : ''}`;
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    const requestBody = {
      model: this.model,
      messages,
      temperature: 0.3,
      max_tokens: 4096,
    };

    const response = await fetch('https://api.deepinfra.com/v1/openai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    const responseBody = await response.text();

    if (!response.ok) {
      throw new Error(`DeepInfra API error (${response.status}): ${responseBody}`);
    }

    const result = JSON.parse(responseBody);
    const content: string = result?.choices?.[0]?.message?.content ?? '';
    return content.trim();
  }
}
