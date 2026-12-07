/** Code snippets loaded lazily only when a user opens a card's Code drawer. */
export const CATALOG_CODES: Record<string, string> = {
  buttons: `<Button variant="filled">Confirm</Button>
<Button variant="neutral">Cancel</Button>
<Button variant="tonal">Get code</Button>
<Button variant="surface">Compare</Button>
<Button variant="outlined">Export</Button>
<Button variant="ghost" size="icon"><Icon name="tune" /></Button>`,
  segmented: `<SegmentedControl
  value={tier}
  onChange={setTier}
  options={[
    { value: 'flash', label: 'Flash', icon: 'bolt' },
    { value: 'pro', label: 'Pro', icon: 'auto_awesome' },
    { value: 'ultra', label: 'Ultra', icon: 'psychology' },
  ]}
/>`,
  'chip-group': `<ChipGroup
  label="Service tags"
  max={3}
  items={tags}
  onRemove={(id) => setTags((t) => t.filter((x) => x.id !== id))}
/>`,
  inputs: `<Input leadingIcon="search" pill placeholder="Search prompts..." />
<Input error defaultValue="Invalid API key" />
<Textarea placeholder="System instructions..." />`,
  'switch-checkbox-radio': `<Switch checked={enabled} onCheckedChange={setEnabled} />
<Checkbox checked={checked} onCheckedChange={setChecked} />
<RadioGroup value={mode} onValueChange={setMode}>...</RadioGroup>`,
  'slider-select': `<Slider min={0} max={2} step={0.05} value={temp} onValueChange={setTemp} />
<Select value={model} onValueChange={setModel}>
  <SelectTrigger><SelectValue /></SelectTrigger>
  <SelectContent>...</SelectContent>
</Select>`,
  'dialog-sheet': `<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent className="rounded-3xl">...</DialogContent>
</Dialog>

<Sheet>
  <SheetTrigger asChild><Button>Open Sheet</Button></SheetTrigger>
  <SheetContent side="right">...</SheetContent>
</Sheet>`,
  'popover-dropdown-command': `<Popover>
  <PopoverTrigger asChild><Button variant="surface">Quick config</Button></PopoverTrigger>
  <PopoverContent>...</PopoverContent>
</Popover>`,
  'alerts-toasts': `<Alert variant="info" title="Grounding enabled">
  Responses include real-time Search citations.
</Alert>`,
  'progress-skeleton': `<Progress value={64} />
<Progress indeterminate />
<Skeleton className="h-4 w-3/4" />`,
  'tabs-accordion': `<Tabs defaultValue="ts">
  <TabsList>
    <TabsTrigger value="ts">TypeScript</TabsTrigger>
    <TabsTrigger value="py">Python</TabsTrigger>
  </TabsList>
</Tabs>`,
  'avatar-breadcrumb-card': `<Card variant="tonal">
  <CardHeader><CardTitle>Tonal Card</CardTitle></CardHeader>
  <CardContent>Soft surface elevation.</CardContent>
</Card>`,
  table: `<Table>
  <TableHeader>
    <TableRow><TableHead>Model</TableHead><TableHead>TTFT</TableHead></TableRow>
  </TableHeader>
  <TableBody>...</TableBody>
</Table>`,
  composer: `// Lift Composer.Provider above unrelated siblings so external actions read context
<Composer.Provider state={state} actions={actions} meta={meta}>
  <Composer.Frame>
    <Composer.Input placeholder="Add an optional note…" />
    <Composer.Footer>
      <Composer.Actions>
        <Composer.FormatAction format="bold" />
        <Composer.FormatAction format="mention" />
      </Composer.Actions>
    </Composer.Footer>
  </Composer.Frame>
  <ForwardedMessagePreview />
  <ModalFooter>
    <Composer.CharCount />
    <Composer.Submit allowEmpty>Forward</Composer.Submit>
  </ModalFooter>
</Composer.Provider>`,
  'file-upload': `// Dropzone + detailed list
<FileUpload.Root multiple accept=".pdf,image/*" maxSizeBytes={5_000_000}>
  <FileUpload.Dropzone />
  <FileUpload.Errors />
  <FileUpload.List />
</FileUpload.Root>

// Status-only button (no filenames)
<FileUpload.Root multiple>
  <FileUpload.Trigger>Upload files</FileUpload.Trigger>
  <FileUpload.StatusPill />
</FileUpload.Root>`,
  field: `<Field label="Approver email" required error={error}>
  <Input type="email" value={email} onChange={…} />
</Field>`,
  'validated-form': `const form = useForm({ resolver: zodResolver(schema), mode: 'onTouched' })

<FormField control={form.control} name="approver" label="Approver email" required
  render={(field) => <Input type="email" {...field} />} />`,
  combobox: `<Combobox options={warehouses} value={id} onValueChange={setId} />
<Combobox multiple options={categories} value={ids} onValueChange={setIds} />`,
  'date-picker': `<DatePicker value={date} onValueChange={setDate} />
<DateRangePicker value={range} onValueChange={setRange} />`,
  'data-table': `<DataTable
  caption="Inventory"
  columns={columns}
  data={rows}
  selectable
  pinStart={['sku']}
  pinEnd={['actions']}
  onCellEdit={(row, col, value) => save(row.id, col, value)}
  bulkActions={(rows, clear) => <Button>Reorder</Button>}
/>`,
  pagination: `<Pagination pageIndex={i} pageCount={n} pageSize={25} totalRows={1482}
  onPageChange={setI} onPageSizeChange={setSize} />`,
  'confirm-dialog': `<ConfirmDialog tone="danger" title="Delete 3 items?"
  trigger={<Button variant="danger">Delete</Button>}
  onConfirm={deleteItems} />`,
  'empty-state': `<EmptyState icon="inventory_2" title="No purchase orders yet"
  description="…" action={<Button variant="filled">New order</Button>} />`,
  'kpi-tiles': `<KpiTile label="Revenue" value="$2.48M" delta={0.124} trend={series} />
<KpiTile label="Return rate" value="3.9%" delta={0.006} goodWhen="down" />`,
  'line-chart': `<LineChart categories={months} series={[{ name: 'Valley IV', data }, …]} ariaLabel="…" />`,
  'area-chart': `<LineChart area categories={days} series={[{ name: 'Units', data }]} ariaLabel="…" />`,
  'bar-chart': `<BarChart stacked categories={quarters} series={channels} ariaLabel="…" />`,
  'donut-chart': `<DonutChart data={valueByCategory} centerLabel="Total value" ariaLabel="…" />`,
  'big-data-chart': `<LineChart categories={timestamps} series={[{ name: 'Sensor A', data: hundredK }]} ariaLabel="…" />`,
  'date-interval': `<DateSpanCalendar value={trip} onValueChange={setTrip} startLabel="Outbound" endLabel="Inbound" disablePast />
<DateIntervalPicker value={interval} onValueChange={setInterval} showCompare />
<RecurrenceInterval value={rule} onValueChange={setRule} />`,
  'time-range': `<TimeRangeInput value={hours} onValueChange={setHours} />
<SelectRangeInput options={years} value={span} onValueChange={setSpan} />
<RangeInput from={min} to={max} onChange={setRange} prefix="$" />`,
  'number-otp-locale': `<LocaleProvider locale="en-US" currency="USD">
  <NumberInput value={budget} onValueChange={setBudget} prefix="$" step={50} />
</LocaleProvider>

<OtpInput value={code} onValueChange={setCode} length={6} separatorAfter={3} />`,
  'color-rating-copy': `<ColorPicker value={hex} onValueChange={setHex} />
<Rating value={stars} onValueChange={setStars} />
<CopyField value="npx create-signal-app@latest" />`,
  'auth-modal': `<Auth.Dialog
  defaultMode="login"
  trigger={<Button variant="filled">Sign in</Button>}
  onSuccess={({ provider, email }) => console.log(provider, email)}
/>`,
  drawer: `<Drawer.Root>
  <Drawer.Trigger asChild><Button>Open</Button></Drawer.Trigger>
  <Drawer.Content>
    <Drawer.Header><Drawer.Title>Export</Drawer.Title></Drawer.Header>
    …
  </Drawer.Content>
</Drawer.Root>`,
  'stepper-timeline': `<Stepper.Root step={step} onStepChange={setStep} count={3}>
  <Stepper.List>
    <Stepper.Step index={0} title="Source" />
    <Stepper.Step index={1} title="Verify" />
    <Stepper.Step index={2} title="Deploy" />
  </Stepper.List>
  <Stepper.Content index={0}>…</Stepper.Content>
  <Stepper.Actions />
</Stepper.Root>`,
  'tree-view': `<TreeView
  label="Repository files"
  nodes={tree}
  defaultExpanded={['src']}
  selectedId={id}
  onSelect={(node) => setId(node.id)}
/>`,
  'tag-input': `<Field label="Labels">
  <TagInput
    value={labels}
    onValueChange={setLabels}
    max={8}
    validate={(tag) => (tag.length > 24 ? 'Too long' : null)}
    onReject={(tag, reason) => toast(\`\${tag}: \${reason}\`)}
  />
</Field>`,
  'context-menu': `<ContextMenu>
  <ContextMenuTrigger asChild><li>{file.name}</li></ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuItem onSelect={open}>Open<ContextMenuShortcut>↵</ContextMenuShortcut></ContextMenuItem>
    <ContextMenuSub>
      <ContextMenuSubTrigger>Move to</ContextMenuSubTrigger>
      <ContextMenuSubContent>…</ContextMenuSubContent>
    </ContextMenuSub>
    <ContextMenuSeparator />
    <ContextMenuItem destructive onSelect={remove}>Delete</ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>`,
  'hover-card': `<HoverCard>
  <HoverCardTrigger asChild><button type="button">@Perlica</button></HoverCardTrigger>
  <HoverCardContent>
    …profile…
    <a href="/u/perlica">View profile</a>
  </HoverCardContent>
</HoverCard>`,
  'banner-spinner': `<Banner.Root tone="warning" open={open} onOpenChange={setOpen}>
  <Banner.Icon />
  <Banner.Content title="Maintenance tonight.">Writes pause 02:00–02:30 UTC.</Banner.Content>
  <Banner.Actions><Button size="sm" variant="neutral">Details</Button></Banner.Actions>
  <Banner.Dismiss />
</Banner.Root>

<Button disabled={busy}>{busy && <Spinner />} Generate</Button>`,
  inbox: `const inbox = useLocalInbox(seed, openItem) // or any hook returning { state, actions }

<Inbox.Provider state={inbox.state} actions={inbox.actions}>
  <Inbox.Popover>
    <Inbox.Trigger />
    <Inbox.Panel>
      <Inbox.Header><Inbox.MarkAllRead /></Inbox.Header>
      <Inbox.Filter />
      <Inbox.List />
    </Inbox.Panel>
  </Inbox.Popover>
</Inbox.Provider>`,
  resizable: `<ResizablePanelGroup orientation="horizontal">
  <ResizablePanel id="nav" defaultSize="26" minSize="140px" collapsible />
  <ResizableHandle><ResizableGrip /></ResizableHandle>
  <ResizablePanel id="main" minSize="30" />
</ResizablePanelGroup>`,
}
