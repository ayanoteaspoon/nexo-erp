import * as React from 'react'
import { Page } from '@/components/patterns/page'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Badge } from '@/components/ui/badge'
import { Banner } from '@/components/ui/banner'
import { DataTable, dataTableColumns } from '@/components/ui/data-table'
import type { Cliente } from '../datos'
import { useErp } from '../store'

const col = dataTableColumns<Cliente>()

export function ClientesView({
  onNotify,
}: {
  onNotify: (msg: { title: string; description?: string; variant?: 'default' | 'success' | 'danger' }) => void
}) {
  const { clientes, actualizarCliente } = useErp()
  const incompletos = clientes.filter((c) => !c.direccion.trim())

  const columns = React.useMemo(
    () => [
      col.accessor('rut', {
        header: 'RUT',
        meta: { mono: true },
      }),
      col.accessor('razonSocial', {
        header: 'Razón social',
        cell: (info) => <span className="font-medium text-on-surface">{info.getValue()}</span>,
      }),
      col.accessor('giro', {
        header: 'Giro',
        meta: { editable: 'text' },
      }),
      col.accessor('direccion', {
        header: 'Dirección fiscal',
        meta: { editable: 'text' },
        cell: (info) =>
          info.getValue().trim() ? (
            <span className="text-on-surface">{info.getValue()}</span>
          ) : (
            <Badge variant="danger">Falta dirección (doble clic)</Badge>
          ),
      }),
      col.accessor('comuna', {
        header: 'Comuna',
        meta: { editable: 'text' },
      }),
      col.accessor('email', {
        header: 'Email DTE',
        meta: { editable: 'text', mono: true },
      }),
      col.accessor('contacto', {
        header: 'Contacto',
      }),
    ],
    []
  )

  return (
    <>
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>Clientes</Page.Title>
          <Badge variant="surface">{clientes.length} registros</Badge>
        </Page.Leading>
      </Page.Header>

      <div className="flex-1 overflow-y-auto py-5">
        <Page.Body className="flex flex-col gap-4">
          {incompletos.length > 0 && (
            <Banner.Root tone="warning">
              <Banner.Icon name="warning" />
              <Banner.Content>
                <strong>{incompletos.map((c) => c.razonSocial).join(', ')}</strong> tiene la dirección fiscal vacía.
                Haz doble clic en la celda para completarla antes de emitir su factura.
              </Banner.Content>
            </Banner.Root>
          )}

          <DataTable
            caption="Maestro de clientes"
            columns={columns}
            data={clientes}
            getRowId={(c) => c.id}
            searchPlaceholder="Buscar por razón social, RUT, giro o comuna…"
            initialPageSize={10}
            onCellEdit={(row, columnId, value) => {
              const texto = String(value).trim()
              actualizarCliente(row.id, { [columnId]: texto })
              onNotify({
                title: 'Ficha de cliente actualizada',
                description: `${row.razonSocial} · ${columnId}`,
                variant: 'success',
              })
            }}
          />
        </Page.Body>
      </div>
    </>
  )
}
