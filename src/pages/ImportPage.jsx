import React, { useState } from 'react'
import { Alert, Button, Card, Descriptions, Divider, Flex, Form, Input, Radio, Space, Upload, message } from 'antd'
import { InboxOutlined, LinkOutlined, LoadingOutlined, UploadOutlined, CloudDownloadOutlined } from '@ant-design/icons'
import { readFileOrUrlToWorkbook, parseWorkbookToRows } from '../utils/excel'
import { useNavigate } from 'react-router-dom'
import { useData } from '../store/dataContext'

const { Dragger } = Upload

export default function ImportPage() {
  const [loading, setLoading] = useState(false)
  const [authType, setAuthType] = useState('none')
  const [token, setToken] = useState('')
  const [customHeaderKey, setCustomHeaderKey] = useState('X-API-KEY')
  const [customHeaderValue, setCustomHeaderValue] = useState('')
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const { setData, setMeta } = useData()

  async function handleWorkbookRead(args) {
    setLoading(true)
    try {
      const wb = await readFileOrUrlToWorkbook(args)
      const { rows, meta } = parseWorkbookToRows(wb)
      setData(rows)
      setMeta(meta)
      message.success(`Loaded ${rows.length} rows from ${meta.sheets.length} sheet(s).`)
      navigate('/data')
    } catch (err) {
      console.error(err)
      message.error(err.message || 'Failed to read file.')
    } finally {
      setLoading(false)
    }
  }

  const uploadProps = {
    name: 'file',
    multiple: false,
    accept: '.xlsx,.xls',
    showUploadList: false,
    customRequest: async ({ file, onSuccess, onError }) => {
      try {
        await handleWorkbookRead({ file })
        onSuccess && onSuccess({}, file)
      } catch (e) { onError && onError(e) }
    },
  }

  const onFinish = async (values) => {
    if (!values.url) return message.warning('Enter a file URL')
    await handleWorkbookRead({
      url: values.url,
      authType,
      token: token.trim(),
      customHeaderKey,
      customHeaderValue,
    })
  }

  return (
    <div className="grid cols-2">
      <Card className="card pad" title="Upload Excel">
        <Dragger {...uploadProps} disabled={loading} style={{ borderRadius: 12 }}>
          <p className="ant-upload-drag-icon">{loading ? <LoadingOutlined /> : <InboxOutlined />}</p>
          <p className="ant-upload-text">Click or drag file to this area to upload</p>
          <p className="ant-upload-hint">Supports .xlsx and .xls. Multiple sheets and mixed headers are OK.</p>
        </Dragger>
        <Divider />
        <Space>
          <Button type="default" icon={<UploadOutlined />} disabled>Sample file (coming soon)</Button>
        </Space>
      </Card>

      <Card className="card pad" title="Load From Link">
        <Form layout="vertical" form={form} onFinish={onFinish}>
          <Form.Item name="url" label="Excel File URL">
            <Input prefix={<LinkOutlined />} placeholder="https://example.com/data.xlsx" disabled={loading} />
          </Form.Item>

          <Form.Item label="Auth">
            <Radio.Group value={authType} onChange={(e) => setAuthType(e.target.value)}>
              <Radio.Button value="none">None</Radio.Button>
              <Radio.Button value="bearer">Bearer Token</Radio.Button>
              <Radio.Button value="basic">Basic (base64 user:pass)</Radio.Button>
              <Radio.Button value="custom">Custom Header</Radio.Button>
            </Radio.Group>
          </Form.Item>

          {authType === 'bearer' && (
            <Form.Item label="Token">
              <Input.Password value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste token here" />
            </Form.Item>
          )}
          {authType === 'basic' && (
            <Form.Item label="Base64 user:pass">
              <Input value={token} onChange={(e) => setToken(e.target.value)} placeholder="dXNlcjpwYXNz" />
            </Form.Item>
          )}
          {authType === 'custom' && (
            <Flex gap={12}>
              <Form.Item label="Header" style={{ flex: 1 }}>
                <Input value={customHeaderKey} onChange={(e) => setCustomHeaderKey(e.target.value)} placeholder="X-API-KEY" />
              </Form.Item>
              <Form.Item label="Value" style={{ flex: 2 }}>
                <Input value={customHeaderValue} onChange={(e) => setCustomHeaderValue(e.target.value)} placeholder="your-api-key" />
              </Form.Item>
            </Flex>
          )}

          <Alert
            type="info"
            showIcon
            message="CORS Notice"
            description="If the remote server blocks cross-origin requests, the browser can't fetch the file directly."
            style={{ marginBottom: 12 }}
          />
          <Space>
            <Button type="primary" htmlType="submit" icon={<CloudDownloadOutlined />} loading={loading}>
              Fetch & Parse
            </Button>
            <Button onClick={() => { form.resetFields(); setToken(''); setCustomHeaderValue(''); setAuthType('none') }}>
              Reset
            </Button>
          </Space>
        </Form>
        <Divider />
        <Descriptions title="What happens next" bordered column={1} size="small">
          <Descriptions.Item label="Auto header detection">Finds the densest row per sheet</Descriptions.Item>
          <Descriptions.Item label="Merges sheets">Adds a __sheet column</Descriptions.Item>
          <Descriptions.Item label="Date detection">Samples rows to find date-like columns</Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  )
}
