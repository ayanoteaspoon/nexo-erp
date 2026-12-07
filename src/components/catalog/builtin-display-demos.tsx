import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Separator } from '@/components/ui/separator'
import { useCatalogDemoActions } from '@/components/catalog/demo-context'

const TABLE_ROWS = [
  { id: '1', model: 'gemini-2.5-pro', context: '1,048,576', ttft: '240ms', status: 'Active' },
  { id: '2', model: 'gemini-2.5-flash', context: '1,048,576', ttft: '118ms', status: 'Active' },
  { id: '3', model: 'gemini-2.5-flash-lite', context: '1,048,576', ttft: '64ms', status: 'Preview' },
  { id: '4', model: 'imagen-3.0-generate', context: '—', ttft: '890ms', status: 'Beta' },
]

export function AlertsToastsDemo() {
  const { onNotify } = useCatalogDemoActions()
  return (
    <div className="space-y-3">
      <Alert variant="info" title="Grounding with Google Search">
        Responses include live web citations automatically.
      </Alert>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Alert variant="success">Deployment verified · HTTP 200</Alert>
        <Alert variant="warning">Approaching 80% token budget</Alert>
      </div>
      <Alert variant="danger" title="Rate limit exceeded">
        Switch to Gemini 2.5 Flash-Lite or retry in 10 seconds.
      </Alert>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          variant="tonal"
          size="sm"
          onClick={() =>
            onNotify({
              title: 'Saved to library',
              description: 'Prompt snapshot synced locally.',
              variant: 'success',
              actionLabel: 'Undo',
              onAction: () => onNotify({ title: 'Snapshot reverted' }),
            })
          }
        >
          <Icon name="notifications" size={15} />
          Trigger Success Toast
        </Button>
        <Button
          variant="surface"
          size="sm"
          onClick={() =>
            onNotify({
              title: 'Copied cURL snippet',
              description: 'Ready to paste into your terminal.',
            })
          }
        >
          Trigger Info Toast
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() =>
            onNotify({
              title: 'Stream interrupted',
              description: 'Connection dropped before completion.',
              variant: 'danger',
            })
          }
        >
          Trigger Error Toast
        </Button>
      </div>
    </div>
  )
}

export function ProgressSkeletonDemo() {
  const [progressVal, setProgressVal] = useState(64)
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-on-surface-variant">Determinate progress</span>
          <span className="font-mono tabular-nums text-on-surface">{progressVal}%</span>
        </div>
        <Progress value={progressVal} />
        <div className="flex gap-1.5 pt-1">
          <Button
            variant="surface"
            size="sm"
            onClick={() => setProgressVal((v) => Math.min(100, v + 15))}
          >
            +15%
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setProgressVal(20)}>
            Reset
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs text-on-surface-variant">Indeterminate streaming bar</span>
        <Progress indeterminate />
      </div>

      <Separator />

      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    </div>
  )
}

export function TabsAccordionDemo() {
  return (
    <div className="space-y-4">
      <Tabs defaultValue="ts" className="space-y-2.5">
        <TabsList>
          <TabsTrigger value="ts">TypeScript</TabsTrigger>
          <TabsTrigger value="py">Python</TabsTrigger>
          <TabsTrigger value="rest">REST</TabsTrigger>
        </TabsList>
        <TabsContent
          value="ts"
          className="rounded-xl bg-surface-container p-3 font-mono text-xs text-on-surface-variant"
        >
          npm install @google/genai
        </TabsContent>
        <TabsContent
          value="py"
          className="rounded-xl bg-surface-container p-3 font-mono text-xs text-on-surface-variant"
        >
          pip install google-genai
        </TabsContent>
        <TabsContent
          value="rest"
          className="rounded-xl bg-surface-container p-3 font-mono text-xs text-on-surface-variant"
        >
          POST /v1beta/models/gemini-2.5-pro:streamGenerateContent
        </TabsContent>
      </Tabs>

      <Accordion type="single" collapsible defaultValue="a1" className="space-y-2">
        <AccordionItem value="a1">
          <AccordionTrigger>Why tonal surfaces over borders?</AccordionTrigger>
          <AccordionContent>
            Stepped background tones create clear spatial hierarchy with far less visual noise
            than drawing 1px outlines around every control.
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="a2">
          <AccordionTrigger>How fast are the enter/exit curves?</AccordionTrigger>
          <AccordionContent>
            Every overlay uses Material 3 emphasized-decelerate curves between 150ms and 240ms
            so interactions feel fluid without ever delaying clicks.
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

export function AvatarBreadcrumbCardDemo() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink>Workspace</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink>Prompts</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>M3 Catalog</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex items-center -space-x-2">
          {['SR', 'AI', 'M3'].map((initials, idx) => (
            <Avatar key={initials} className="ring-2 ring-surface">
              <AvatarFallback
                className={cn(
                  idx === 1 && 'bg-tertiary-container text-on-tertiary-container',
                  idx === 2 && 'bg-surface-container-highest text-on-surface'
                )}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Card variant="tonal">
          <CardHeader className="p-3.5 pb-1.5">
            <CardTitle className="text-[13.5px]">Tonal</CardTitle>
            <CardDescription className="text-xs">Default M3 surface</CardDescription>
          </CardHeader>
          <CardContent className="px-3.5 pb-3.5 text-xs text-on-surface-variant">
            Zero border, calm contrast.
          </CardContent>
        </Card>
        <Card variant="elevated">
          <CardHeader className="p-3.5 pb-1.5">
            <CardTitle className="text-[13.5px]">Elevated</CardTitle>
            <CardDescription className="text-xs">Stepped + subtle shadow</CardDescription>
          </CardHeader>
          <CardContent className="px-3.5 pb-3.5 text-xs text-on-surface-variant">
            Ideal for floating summaries.
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardHeader className="p-3.5 pb-1.5">
            <CardTitle className="text-[13.5px]">Outlined</CardTitle>
            <CardDescription className="text-xs">1px hairline ring</CardDescription>
          </CardHeader>
          <CardFooter className="px-3.5 pb-3.5 pt-0">
            <Badge variant="tonal">Clean</Badge>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

export function TableDemo() {
  const [selectedRows, setSelectedRows] = useState<string[]>(['1', '2'])
  const allSelected = selectedRows.length === TABLE_ROWS.length
  const toggleAll = () =>
    setSelectedRows(allSelected ? [] : TABLE_ROWS.map((r) => r.id))
  const toggleOne = (id: string) =>
    setSelectedRows((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-10">
            <Checkbox
              checked={
                allSelected
                  ? true
                  : selectedRows.length > 0
                    ? 'indeterminate'
                    : false
              }
              onCheckedChange={toggleAll}
            />
          </TableHead>
          <TableHead>Model ID</TableHead>
          <TableHead>Context Window</TableHead>
          <TableHead>Median TTFT</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {TABLE_ROWS.map((row) => {
          const isSelected = selectedRows.includes(row.id)
          return (
            <TableRow key={row.id} data-selected={isSelected}>
              <TableCell>
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleOne(row.id)}
                />
              </TableCell>
              <TableCell className="font-mono text-[12.5px] font-medium">
                {row.model}
              </TableCell>
              <TableCell className="font-mono text-[12.5px] tabular-nums text-on-surface-variant">
                {row.context}
              </TableCell>
              <TableCell className="font-mono text-[12.5px] tabular-nums">
                {row.ttft}
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    row.status === 'Active'
                      ? 'success'
                      : row.status === 'Preview'
                        ? 'tonal'
                        : 'warning'
                  }
                >
                  {row.status}
                </Badge>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
