import type { Attachment, ModelSpec, RunSettings, SavedPrompt } from '@/types/studio'

export const MODELS: ModelSpec[] = [
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    badge: 'Best reasoning',
    description: 'Flagship coding, complex reasoning, and 1M context window',
    contextWindow: 1_048_576,
    supportsThinking: true,
    speedLabel: '~95 tok/s',
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    badge: 'Fast & balanced',
    description: 'Low-latency adaptive thinking for everyday prototyping',
    contextWindow: 1_048_576,
    supportsThinking: true,
    speedLabel: '~190 tok/s',
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash-Lite',
    badge: 'Ultra fast',
    description: 'Highest throughput for classification, extraction, and high volume',
    contextWindow: 1_048_576,
    supportsThinking: false,
    speedLabel: '~340 tok/s',
  },
]

export const DEFAULT_JSON_SCHEMA = `{
  "type": "object",
  "properties": {
    "summary": { "type": "string" },
    "sentiment": { "type": "string", "enum": ["positive", "neutral", "negative"] },
    "key_points": {
      "type": "array",
      "items": { "type": "string" }
    }
  },
  "required": ["summary", "sentiment", "key_points"]
}`

export const DEFAULT_RUN_SETTINGS: RunSettings = {
  modelId: 'gemini-2.5-pro',
  temperature: 1.0,
  topP: 0.95,
  maxOutputTokens: 8192,
  thinkingEnabled: true,
  thinkingBudget: 4096,
  structuredOutput: false,
  jsonSchema: DEFAULT_JSON_SCHEMA,
  codeExecution: false,
  functionCalling: false,
  googleSearch: true,
  urlContext: false,
  stopSequences: [],
}

export const SAMPLE_ATTACHMENTS: Attachment[] = [
  {
    id: 'att-theme',
    name: 'tonal-tokens.css',
    type: 'code',
    tokens: 184,
    preview: '.dark { --surface-dim: #0e1011; --surface-container: #1f2325; --primary: #f8f546; }',
  },
  {
    id: 'att-schema',
    name: 'telemetry-event.json',
    type: 'json',
    tokens: 142,
    preview: '{ "event": "stream_chunk", "ttft_ms": 118, "tokens_per_sec": 194 }',
  },
  {
    id: 'att-spec',
    name: 'architecture-notes.md',
    type: 'text',
    tokens: 310,
    preview: '# Workbench Latency Budget\nTarget <16ms local interaction latency and zero server round-trips for inspector state.',
  },
]

export const SAVED_PROMPTS: SavedPrompt[] = [
  {
    id: 'prompt-m3-design',
    title: 'Tonal Design System',
    description: 'Compare tonal surfaces against boxed border-heavy dashboards.',
    category: 'Chat',
    updatedAt: 'Just now',
    systemInstruction:
      'You are a staff frontend engineer specializing in fast, calm developer tools. Give concise, concrete answers with clean code examples.',
    turns: [
      {
        id: 't-1',
        role: 'user',
        content:
          'Why does this React + Tailwind workbench feel calmer than a generic shadcn template?',
      },
      {
        id: 't-2',
        role: 'model',
        modelId: 'gemini-2.5-pro',
        thinkingMs: 1240,
        latencyMs: 1680,
        thoughts: `The user is asking about the concrete visual and architectural differences between a default shadcn/Vercel aesthetic and a pared-down tonal aesthetic.
1. Contrast tonal surface stepping (#0e1011 -> #1f2325 -> #292e30) against bordered cards.
2. Highlight pill geometry (rounded-full buttons, nav indicators, chips) and softer 12px-16px containers.
3. Explain the runtime performance habits: local state, short 100ms transitions, zero network waterfalls.
Keep it crisp with a quick token snippet.`,
        content: `Three deliberate choices separate this UI from a default bordered template:

### 1. Tonal surfaces instead of box borders
Instead of outlining every button and card with \`border-zinc-800\`, hierarchy comes from quiet background steps:
- **Canvas:** \`#0e1011\`
- **Panels & cards:** \`#1f2325\`
- **Interactive fills & hovers:** \`#292e30\` → \`#343a3c\`

### 2. One loud signal color
- **Full pills (\`rounded-full\`)** for primary buttons, active nav items, and chips.
- **Solid signal yellow (\`#F8F546\`)** for every primary action in both modes — never faded, so it never turns olive on graphite.
- **Type by intent:** \`Manrope\` for all UI and body text, wide \`Archivo Expanded\` only for titles and KPIs, \`JetBrains Mono\` for IDs and labels.

### 3. Zero-latency client state
Every control in the **Run settings** inspector updates local React state with \`100ms\` transitions and \`tabular-nums\`, so dragging sliders or switching tools never jitters or waits on a server.

\`\`\`css
/* Core dark tonal tokens */
.dark {
  --surface-dim: #0e1011;
  --surface-container: #1f2325;
  --surface-container-high: #292e30;
  --primary: #f8f546;
  --on-primary: #17190f;
}
\`\`\`

Try toggling **Dark / Light mode** in the bottom-left rail, editing this turn inline, or clicking **Get code** in the top bar to see the live SDK snippet update.`,
      },
    ],
  },
  {
    id: 'prompt-ts-refactor',
    title: 'Zero-Copy SSE Stream Parser',
    description: 'Write a resilient TypeScript async generator for streaming token responses.',
    category: 'Code',
    updatedAt: '2 hours ago',
    systemInstruction:
      'Write production-ready TypeScript with strict typing, zero external dependencies, and clean AbortSignal cancellation.',
    turns: [
      {
        id: 't-code-1',
        role: 'user',
        content: 'Write a tiny TypeScript async generator to parse Server-Sent Events (SSE) chunks cleanly with AbortSignal support.',
      },
      {
        id: 't-code-2',
        role: 'model',
        modelId: 'gemini-2.5-pro',
        thinkingMs: 920,
        latencyMs: 1410,
        thoughts: `Need to handle partial UTF-8 boundaries with TextDecoder({ stream: true }) and split on double-newline frames while keeping leftover buffer between reads.`,
        content: `Here is a zero-dependency SSE parser using \`TextDecoder\` in streaming mode so multi-byte UTF-8 characters and split frames never corrupt:

\`\`\`ts
export async function* parseSSEStream(
  response: Response,
  signal?: AbortSignal
): AsyncGenerator<string> {
  const reader = response.body?.getReader()
  if (!reader) return

  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (!signal?.aborted) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const frames = buffer.split('\\n\\n')
      buffer = frames.pop() ?? ''

      for (const frame of frames) {
        const data = frame
          .split('\\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim())
          .join('\\n')

        if (data && data !== '[DONE]') yield data
      }
    }
  } finally {
    reader.releaseLock()
  }
}
\`\`\`

Wire \`signal\` directly to your **Stop** button's \`AbortController\` for instantaneous stream cancellation.`,
      },
    ],
  },
  {
    id: 'prompt-json-extract',
    title: 'Structured JSON Extractor',
    description: 'Extract strictly typed telemetry & sentiment payloads with schema mode enabled.',
    category: 'Structured',
    updatedAt: 'Yesterday',
    systemInstruction:
      'Return ONLY valid JSON matching the active output schema. Do not wrap in commentary.',
    settingsPatch: {
      structuredOutput: true,
      temperature: 0.2,
      modelId: 'gemini-2.5-flash',
    },
    turns: [
      {
        id: 't-json-1',
        role: 'user',
        content:
          'Analyze this release feedback: "The new tonal dark theme feels super crisp and page transitions are instantaneous, though long logs still need virtual scrolling on low-end laptops."',
      },
      {
        id: 't-json-2',
        role: 'model',
        modelId: 'gemini-2.5-flash',
        thinkingMs: 410,
        latencyMs: 620,
        thoughts: `Structured output is enabled. Mapping feedback into summary, sentiment enum, and concise key_points array.`,
        content: `\`\`\`json
{
  "summary": "Users praise the tonal dark theme and instant navigation, while flagging virtual scrolling as a needed optimization for long logs on lower-end hardware.",
  "sentiment": "positive",
  "key_points": [
    "Tonal dark mode perceived as crisp and low-strain",
    "Client-side page transitions feel instantaneous",
    "Add list virtualization for very long log views"
  ]
}
\`\`\``,
      },
    ],
  },
  {
    id: 'prompt-perf-audit',
    title: 'Frontend Latency Budget Audit',
    description: 'Break down the 16ms frame budget for high-frequency token streaming UIs.',
    category: 'Reasoning',
    updatedAt: '3 days ago',
    systemInstruction:
      'Focus on browser rendering pipeline internals: main thread scheduling, layout thrashing, and DOM diff cost.',
    turns: [
      {
        id: 't-perf-1',
        role: 'user',
        content: 'What are the top 3 mistakes that make LLM chat UIs lag during fast token streaming?',
      },
    ],
  },
]

export function buildSimulatedResponse(
  prompt: string,
  settings: RunSettings,
  systemInstruction: string
): { thoughts: string; content: string } {
  const lower = prompt.toLowerCase()
  const model = MODELS.find((m) => m.id === settings.modelId) ?? MODELS[0]

  if (settings.structuredOutput) {
    const cleanPrompt = prompt.replace(/"/g, '\\"').slice(0, 120)
    return {
      thoughts: `Structured output mode is active (${model.name}, temp=${settings.temperature.toFixed(1)}). Generating deterministic JSON conforming to the active response schema.`,
      content: `\`\`\`json
{
  "summary": "Processed prompt: ${cleanPrompt}",
  "sentiment": "positive",
  "key_points": [
    "Model: ${model.id}",
    "Temperature: ${settings.temperature.toFixed(2)}",
    "Tools active: ${[
      settings.googleSearch && 'google_search',
      settings.codeExecution && 'code_execution',
      settings.functionCalling && 'function_calling',
    ]
      .filter(Boolean)
      .join(', ') || 'none'}"
  ]
}
\`\`\``,
    }
  }

  if (lower.includes('code') || lower.includes('react') || lower.includes('css') || lower.includes('component') || lower.includes('tailwind')) {
    return {
      thoughts: `Analyzing frontend architecture request with ${model.name} (temperature ${settings.temperature.toFixed(1)}).
- Keep the component surface minimal and accessible (Radix primitive + tonal styling).
- Avoid layout shifts by using fixed heights and tabular numerals.
- Provide copy-pasteable TypeScript/Tailwind snippet.`,
      content: `Here is a clean, pared-down tonal pattern you can drop directly into your React + Tailwind app:

\`\`\`tsx
export function TonalActionPill({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: string
  label: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={\`inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-100 \${
        active
          ? 'bg-primary-container text-on-primary-container'
          : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
      }\`}
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
      <span>{label}</span>
    </button>
  )
}
\`\`\`

Notice there are **zero box borders** and **no 300ms spring animations**—state hierarchy comes purely from stepped tonal fills and \`100ms\` color transitions.`,
    }
  }

  if (lower.includes('lag') || lower.includes('fast') || lower.includes('slow') || lower.includes('perf') || lower.includes('stream')) {
    return {
      thoughts: `Evaluating browser rendering bottlenecks for streaming interfaces under ${model.name}.
1. Re-rendering the full message list on every token chunk.
2. Re-parsing full markdown + syntax highlighting synchronously on every keyframe.
3. Forcing scrollHeight layout reads inside a tight animation loop.`,
      content: `The three biggest culprits that make streaming UIs feel sluggish—even on fast desktops:

1. **Full-tree re-renders per token:** If the parent chat container re-renders on every streamed chunk, React diffs every past turn 60+ times/sec. Memoize completed turns and isolate the active streaming turn.
2. **Synchronous syntax highlighting on every character:** Batch incoming chunks with \`requestAnimationFrame\` (or a ~30ms flush window) so markdown parsing runs at most once per frame.
3. **Layout thrashing on auto-scroll:** Reading \`scrollHeight\` and writing \`scrollTop\` back-to-back inside the same frame forces synchronous reflow. Stick to a lightweight \`scrollIntoView({ behavior: 'auto' })\` only when the user is pinned near the bottom.

*(Simulated with **${model.name}** · temp \`${settings.temperature.toFixed(1)}\` · ${settings.googleSearch ? 'Google Search grounding ON' : 'grounding OFF'})*`,
    }
  }

  const activeTools = [
    settings.googleSearch && 'Google Search',
    settings.codeExecution && 'Code execution',
    settings.functionCalling && 'Function calling',
    settings.urlContext && 'URL context',
  ].filter(Boolean)

  return {
    thoughts: `Evaluating prompt under ${model.name} (temp=${settings.temperature.toFixed(2)}, topP=${settings.topP.toFixed(2)}).
${systemInstruction ? `System instruction applied (${systemInstruction.length} chars).` : 'No custom system instruction set.'}
Active tools: ${activeTools.length ? activeTools.join(', ') : 'none'}.
Drafting a concise, structured response.`,
    content: `Here's a structured response generated in the **${model.name}** workbench:

- **Prompt received:** "${prompt.slice(0, 140)}${prompt.length > 140 ? '…' : ''}"
- **Run parameters:** Temperature \`${settings.temperature.toFixed(2)}\`, Top-P \`${settings.topP.toFixed(2)}\`, Max output \`${settings.maxOutputTokens.toLocaleString()}\`
- **Active tools:** ${activeTools.length ? activeTools.map((t) => `\`${t}\``).join(', ') : '`None`'}

> **Tip:** This demo streams locally with zero setup so you can test the UI latency immediately. Want live responses from Gemini? Click **API Keys** in the left sidebar and paste a Gemini API key (kept only in your browser's \`localStorage\`).`,
  }
}
