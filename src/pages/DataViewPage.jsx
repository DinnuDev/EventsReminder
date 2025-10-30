import React, { useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, Drawer, Flex, Input, Segmented, Space, Table, Tag, Tooltip, Typography } from 'antd'
import { BellOutlined, CalendarOutlined, ReloadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useData } from '../store/dataContext'
import { filterRows, findTodaysEvents } from '../utils/excel'

const { Title, Text } = Typography

function uniqueValues(rows, key) {
  const set = new Set()
  rows.forEach((r) => set.add(r[key]))
  return Array.from(set).filter(v => v !== '' && v !== undefined && v !== null)
}

export default function DataViewPage() {
  const { data, meta } = useData()
  const [search, setSearch] = useState('')
  const [sheetFilter, setSheetFilter] = useState('All')
  const [drawerOpen, setDrawerOpen] = useState(false)

  const filteredBySheet = useMemo(() => {
    if (!data?.length) return []
    if (sheetFilter === 'All') return data
    return data.filter(r => r.__sheet === sheetFilter)
  }, [data, sheetFilter])

  const [columnFilters] = useState({}) // placeholder if you want to add global programmatic filters later

  const allColumns = useMemo(() => {
    if (!filteredBySheet.length) return []
    const sample = filteredBySheet[0]
    return Object.keys(sample).filter(k => k !== '__sheet')
  }, [filteredBySheet])

  const columns = useMemo(() => ([
    {
      title: 'Sheet',
      dataIndex: '__sheet',
      key: '__sheet',
      filters: meta.sheets.map(s => ({ text: s.name, value: s.name })),
      onFilter: (v, r) => r.__sheet === v,
      width: 140,
      fixed: 'left',
      render: v => <Tag color="geekblue">{v}</Tag>,
    },
    ...allColumns.map((key) => ({
      title: <span style={{ textTransform: 'capitalize' }}>{key.replace(/_/g, ' ')}</span>,
      dataIndex: key,
      key,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 8, width: 240 }}>
          <Input
            placeholder={`Filter ${key}`}
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => confirm()}
            style={{ marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button type="primary" onClick={() => confirm()} size="small">Apply</Button>
            <Button onClick={() => { clearFilters(); confirm() }} size="small">Reset</Button>
          </Space>
        </div>
      ),
      onFilter: (v, r) => String(r[key] || '').toLowerCase().includes(String(v || '').toLowerCase()),
    })),
  ]), [allColumns, meta.sheets])

  const filtered = useMemo(() => {
    const base = sheetFilter === 'All' ? data : data.filter(r => r.__sheet === sheetFilter)
    return filterRows(base, search, columnFilters)
  }, [data, search, sheetFilter, columnFilters])

  const todays = useMemo(() => {
    const dateKeys = meta.detectedDateColumns
    return findTodaysEvents(filteredBySheet, dateKeys)
  }, [filteredBySheet, meta.detectedDateColumns])

  const sheetsOptions = useMemo(() => ['All', ...meta.sheets.map(s => s.name)], [meta.sheets])

  if (!data?.length) {
    return (
      <Card className="card pad">
        <Title level={4}>No data yet</Title>
        <Text>Go to Import and upload a file or paste a link.</Text>
      </Card>
    )
  }

  return (
    <div className="grid">
      <Card className="card pad" title="Explore Data">
        <Flex gap={12} wrap="wrap" align="center" style={{ marginBottom: 12 }}>
          <Segmented options={sheetsOptions} value={sheetFilter} onChange={setSheetFilter} />
          <Input.Search allowClear placeholder="Global search..." style={{ maxWidth: 320 }} value={search} onChange={(e) => setSearch(e.target.value)} />
          <Space>
            <Tooltip title="Today's events (match on month & day)">
              <Badge count={todays.length} size="small" offset={[8, -2]}>
                <Button type="primary" icon={<BellOutlined />} onClick={() => setDrawerOpen(true)}>
                  Today&apos;s Events
                </Button>
              </Badge>
            </Tooltip>
            <Tooltip title="Reset filters">
              <Button icon={<ReloadOutlined />} onClick={() => { setSearch(''); setSheetFilter('All') }} />
            </Tooltip>
          </Space>
          <Tag color="green" style={{ marginLeft: 'auto' }}>{filtered.length} / {data.length} rows</Tag>
        </Flex>

        <Table
          size="middle"
          rowKey={(r, i) => (r.__id || i)}
          dataSource={filtered}
          columns={columns}
          scroll={{ x: 1200, y: 520 }}
          pagination={{ pageSize: 20, showSizeChanger: true, pageSizeOptions: [10,20,50,100] }}
          bordered
        />
      </Card>

      <Drawer
        title={<span><CalendarOutlined /> Today&apos;s Events — {dayjs().format('MMM DD')}</span>}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={520}
      >
        {todays.length === 0 ? (
          <Alert type="info" showIcon message="No matches for today." />
        ) : (
          todays.map((r, idx) => (
            <Card key={idx} size="small" style={{ marginBottom: 12 }}>
              <Space direction="vertical" size={4}>
                <Text strong>{r.name || r.full_name || r.employee || r.contact || 'Unnamed'}</Text>
                <Text type="secondary">Sheet: {r.__sheet}</Text>
                <Text>Matched on: <Tag color="purple">{r.__matchedOn}</Tag></Text>
                {meta.detectedDateColumns.map((k) => r[k] ? <Text key={k}><Tag>{k}</Tag> {String(r[k])}</Text> : null)}
              </Space>
            </Card>
          ))
        )}
      </Drawer>
    </div>
  )
}
