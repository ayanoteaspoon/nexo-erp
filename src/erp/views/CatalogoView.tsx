import * as React from 'react'
import { Page } from '@/components/patterns/page'
import { SidebarTrigger } from '@/components/patterns/sidebar'
import { Badge } from '@/components/ui/badge'
import { DataTable, dataTableColumns } from '@/components/ui/data-table'
import { pesos, SERVICIOS, type Servicio } from '../datos'

const col = dataTableColumns<Servicio>()

export function CatalogoView() {
  const columns = React.useMemo(
    () => [
      col.accessor('codigo', {
        header: 'Código',
        meta: { mono: true },
        cell: (info) => <span className="font-mono font-semibold text-on-surface">{info.getValue()}</span>,
      }),
      col.accessor('nombre', {
        header: 'Servicio / Ítem',
        cell: (info) => (
          <div>
            <div className="font-medium text-on-surface">{info.getValue()}</div>
            {info.row.original.descripcion && (
              <div className="text-[11.5px] text-on-surface-muted">{info.row.original.descripcion}</div>
            )}
          </div>
        ),
      }),
      col.accessor('linea', {
        header: 'Línea de negocio',
        cell: (info) => (
          <Badge variant="surface">
            {info.getValue() === 'capacitacion' ? 'Capacitación' : 'Soporte y proyectos'}
          </Badge>
        ),
      }),
      col.accessor('tipoDte', {
        header: 'Tratamiento tributario',
        cell: (info) => (
          <Badge variant={info.getValue() === 34 ? 'tonal' : 'outlined'}>
            {info.getValue() === 34 ? 'Exento · DTE 34' : 'Afecto IVA · DTE 33'}
          </Badge>
        ),
      }),
      col.accessor('unidad', {
        header: 'Unidad',
        meta: { mono: true },
      }),
      col.accessor('precio', {
        header: 'Precio neto',
        meta: { align: 'right' },
        cell: (info) => <span className="font-mono font-medium tabular-nums">{pesos(info.getValue())}</span>,
      }),
    ],
    []
  )

  return (
    <>
      <Page.Header>
        <Page.Leading>
          <SidebarTrigger />
          <Page.Title>Catálogo de servicios</Page.Title>
          <Badge variant="surface">{SERVICIOS.length} ítems</Badge>
        </Page.Leading>
      </Page.Header>

      <div className="flex-1 overflow-y-auto py-5">
        <Page.Body>
          <DataTable
            caption="Catálogo de servicios"
            columns={columns}
            data={SERVICIOS}
            getRowId={(s) => s.codigo}
            searchPlaceholder="Buscar por código, nombre o línea…"
            initialPageSize={10}
          />
        </Page.Body>
      </div>
    </>
  )
}
