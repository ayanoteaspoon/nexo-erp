import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './icon'

export interface TreeNode {
  id: string
  label: string
  icon?: string
  meta?: string
  children?: TreeNode[]
}

export interface TreeViewProps {
  nodes: TreeNode[]
  selectedId?: string | null
  onSelect?: (node: TreeNode) => void
  defaultExpanded?: string[]
  /** Accessible name for the tree, e.g. "Workspace files". */
  label: string
  className?: string
}

interface FlatRow {
  node: TreeNode
  depth: number
  parentId: string | null
  hasChildren: boolean
  expanded: boolean
}

function flatten(
  nodes: TreeNode[],
  expandedSet: Set<string>,
  depth = 0,
  parentId: string | null = null,
  out: FlatRow[] = []
): FlatRow[] {
  for (const node of nodes) {
    const hasChildren = Boolean(node.children && node.children.length > 0)
    const expanded = hasChildren && expandedSet.has(node.id)
    out.push({ node, depth, parentId, hasChildren, expanded })
    if (expanded && node.children) {
      flatten(node.children, expandedSet, depth + 1, node.id, out)
    }
  }
  return out
}

/**
 * WAI-ARIA keyboard-navigable TreeView (`ArrowUp`/`ArrowDown` move,
 * `ArrowRight` expands or enters first child, `ArrowLeft` collapses or jumps
 * to parent, `Home`/`End` jump to ends).
 */
export function TreeView({
  nodes,
  selectedId,
  onSelect,
  defaultExpanded = [],
  label,
  className,
}: TreeViewProps) {
  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set(defaultExpanded))
  const [focusedId, setFocusedId] = React.useState<string | null>(selectedId ?? nodes[0]?.id ?? null)
  const itemRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map())

  const rows = React.useMemo(() => flatten(nodes, expanded), [nodes, expanded])

  const focusRow = (id: string) => {
    setFocusedId(id)
    itemRefs.current.get(id)?.focus()
  }

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div
      role="tree"
      aria-label={label}
      className={cn('flex flex-col gap-0.5 rounded-2xl bg-surface-container/60 p-2 ring-1 ring-outline-variant/60 select-none', className)}
    >
      {rows.map((row, idx) => {
        const isSelected = selectedId === row.node.id
        const isFocused = (focusedId ?? rows[0]?.node.id) === row.node.id
        const defaultIcon = row.hasChildren
          ? row.expanded
            ? 'folder_open'
            : 'folder'
          : 'description'

        return (
          <button
            key={row.node.id}
            ref={(el) => {
              if (el) itemRefs.current.set(row.node.id, el)
              else itemRefs.current.delete(row.node.id)
            }}
            type="button"
            role="treeitem"
            aria-level={row.depth + 1}
            aria-selected={isSelected}
            aria-expanded={row.hasChildren ? row.expanded : undefined}
            tabIndex={isFocused ? 0 : -1}
            style={{ paddingInlineStart: `${row.depth * 16 + 8}px` }}
            onFocus={() => setFocusedId(row.node.id)}
            onClick={() => {
              if (row.hasChildren) toggle(row.node.id)
              onSelect?.(row.node)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                const next = rows[idx + 1]
                if (next) focusRow(next.node.id)
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                const prev = rows[idx - 1]
                if (prev) focusRow(prev.node.id)
              } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                if (row.hasChildren && !row.expanded) toggle(row.node.id)
                else if (row.hasChildren && row.expanded && rows[idx + 1]) focusRow(rows[idx + 1].node.id)
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                if (row.hasChildren && row.expanded) toggle(row.node.id)
                else if (row.parentId) focusRow(row.parentId)
              } else if (e.key === 'Home') {
                e.preventDefault()
                if (rows[0]) focusRow(rows[0].node.id)
              } else if (e.key === 'End') {
                e.preventDefault()
                if (rows.length > 0) focusRow(rows[rows.length - 1].node.id)
              }
            }}
            className={cn(
              'flex h-8 w-full cursor-pointer items-center gap-1.5 rounded-xl pr-2.5 text-left text-[13px] transition-colors outline-none',
              'focus-visible:ring-2 focus-visible:ring-primary-ink',
              isSelected
                ? 'bg-primary-container font-medium text-on-primary-container inset-ring inset-ring-primary-container-edge'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
            )}
          >
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
              {row.hasChildren && (
                <Icon
                  name="chevron_right"
                  size={15}
                  className={cn('transition-transform duration-150', row.expanded && 'rotate-90')}
                />
              )}
            </span>
            <Icon
              name={row.node.icon ?? defaultIcon}
              size={16}
              className={cn(
                'shrink-0',
                isSelected
                  ? 'text-on-primary-container'
                  : row.hasChildren
                    ? 'text-primary-ink'
                    : 'text-on-surface-muted'
              )}
            />
            <span className="min-w-0 flex-1 truncate">{row.node.label}</span>
            {row.node.meta && (
              <span className="shrink-0 font-mono text-[10.5px] text-on-surface-muted">
                {row.node.meta}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
