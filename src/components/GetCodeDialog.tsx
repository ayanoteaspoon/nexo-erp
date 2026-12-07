import { useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { DEFAULT_RUN_SETTINGS, SAVED_PROMPTS } from '@/data/presets'
import { getChatSnapshot } from '@/components/chat-store'

interface GetCodeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CODE_TABS = ['ts', 'py', 'curl'] as const
type CodeTab = (typeof CODE_TABS)[number]
const isCodeTab = (v: string): v is CodeTab => (CODE_TABS as readonly string[]).includes(v)

export function GetCodeDialog({ open, onOpenChange }: GetCodeDialogProps) {
  const [tab, setTab] = useState<CodeTab>('ts')
  const [copied, setCopied] = useState(false)

  const snap = getChatSnapshot()
  const settings = snap?.settings ?? DEFAULT_RUN_SETTINGS
  const systemInstruction = snap?.systemInstruction ?? SAVED_PROMPTS[0].systemInstruction
  const turns = snap?.turns ?? SAVED_PROMPTS[0].turns

  const lastUserPrompt =
    [...turns].reverse().find((t) => t.role === 'user')?.content ??
    'Explain Material 3 tonal surfaces.'

  const snippets = useMemo(() => {
    const toolsList: string[] = []
    if (settings.googleSearch) toolsList.push('{ googleSearch: {} }')
    if (settings.codeExecution) toolsList.push('{ codeExecution: {} }')

    const ts = `import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function main() {
  const response = await ai.models.generateContentStream({
    model: "${settings.modelId}",
    contents: ${JSON.stringify(lastUserPrompt)},
    config: {
      temperature: ${settings.temperature},
      topP: ${settings.topP},
      maxOutputTokens: ${settings.maxOutputTokens},${
        systemInstruction.trim()
          ? `\n      systemInstruction: ${JSON.stringify(systemInstruction.trim())},`
          : ''
      }${
        settings.thinkingEnabled
          ? `\n      thinkingConfig: { thinkingBudget: ${settings.thinkingBudget} },`
          : ''
      }${
        settings.structuredOutput
          ? `\n      responseMimeType: "application/json",`
          : ''
      }${toolsList.length ? `\n      tools: [${toolsList.join(', ')}],` : ''}
    },
  });

  for await (const chunk of response) {
    process.stdout.write(chunk.text ?? "");
  }
}

main();`

    const py = `import os
from google import genai
from google.genai import types

client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

config = types.GenerateContentConfig(
    temperature=${settings.temperature},
    top_p=${settings.topP},
    max_output_tokens=${settings.maxOutputTokens},${
      systemInstruction.trim()
        ? `\n    system_instruction=${JSON.stringify(systemInstruction.trim())},`
        : ''
    }${
      settings.thinkingEnabled
        ? `\n    thinking_config=types.ThinkingConfig(thinking_budget=${settings.thinkingBudget}),`
        : ''
    }${
      settings.structuredOutput
        ? `\n    response_mime_type="application/json",`
        : ''
    }
)

for chunk in client.models.generate_content_stream(
    model="${settings.modelId}",
    contents=${JSON.stringify(lastUserPrompt)},
    config=config,
):
    print(chunk.text, end="", flush=True)`

    const curl = `curl -N "https://generativelanguage.googleapis.com/v1beta/models/${settings.modelId}:streamGenerateContent?alt=sse&key=$GEMINI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(
    {
      contents: [{ role: 'user', parts: [{ text: lastUserPrompt }] }],
      ...(systemInstruction.trim()
        ? { systemInstruction: { parts: [{ text: systemInstruction.trim() }] } }
        : {}),
      generationConfig: {
        temperature: settings.temperature,
        topP: settings.topP,
        maxOutputTokens: settings.maxOutputTokens,
        ...(settings.structuredOutput ? { responseMimeType: 'application/json' } : {}),
      },
    },
    null,
    2
  )}'`

    return { ts, py, curl }
  }, [lastUserPrompt, settings, systemInstruction])

  const activeCode = snippets[tab]

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(94vw,760px)]">
        <DialogHeader>
          <DialogTitle>Get code</DialogTitle>
          <DialogDescription>
            Live SDK snippet synced with your active model, system instruction, and run settings.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => isCodeTab(v) && setTab(v)} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="ts">TypeScript</TabsTrigger>
              <TabsTrigger value="py">Python</TabsTrigger>
              <TabsTrigger value="curl">cURL</TabsTrigger>
            </TabsList>

            <Button variant="tonal" size="sm" onClick={handleCopy}>
              <Icon name={copied ? 'check' : 'content_copy'} size={15} />
              <span>{copied ? 'Copied' : 'Copy snippet'}</span>
            </Button>
          </div>

          {(['ts', 'py', 'curl'] as const).map((key) => (
            <TabsContent key={key} value={key}>
              <pre className="max-h-[420px] overflow-auto rounded-2xl bg-code-bg p-4 font-mono text-[12.5px] leading-[1.6] text-on-surface ring-1 ring-outline-variant">
                <code>{snippets[key]}</code>
              </pre>
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
