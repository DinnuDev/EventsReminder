import React from 'react'
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import { Button, Flex, Layout, Space, Tag, Tooltip } from 'antd'
import { FileAddOutlined, TableOutlined, BellOutlined } from '@ant-design/icons'
import ImportPage from './pages/ImportPage'
import DataViewPage from './pages/DataViewPage'
import { DataProvider, useData } from './store/dataContext'
import './styles.css'

const { Header, Content, Footer } = Layout

function HeaderBar() {
  const location = useLocation()
  const { data } = useData()
  const hasData = data?.length > 0
  const count = data?.length || 0

  return (
    <div className="header">
      <div className="header-inner">
        <div className="brand">
          <span className="badge">v1.0</span>
          <h1>Excel Events</h1>
        </div>
        <Space>
          <Link to="/"><Button type={location.pathname === '/' ? 'primary' : 'default'} icon={<FileAddOutlined />}>Import</Button></Link>
          <Link to="/data"><Button type={location.pathname === '/data' ? 'primary' : 'default'} icon={<TableOutlined />} disabled={!hasData}>Data</Button></Link>
        </Space>
        <Flex style={{ marginLeft: 'auto' }} align="center" gap={12}>
          <Tooltip title={hasData ? `${count} records loaded` : 'No data yet'}>
            <Tag icon={<BellOutlined />} color={hasData ? 'green' : 'red'}>{hasData ? count : 0} rows</Tag>
          </Tooltip>
        </Flex>
      </div>
    </div>
  )
}

export default function App() {
  // If deploying to GH Pages, set the <BrowserRouter basename> below (see Section 10)
  return (
    <BrowserRouter>
      <DataProvider>
        <Layout style={{ minHeight: '100vh' }}>
          <HeaderBar />
          <Content>
            <div className="container">
              <div className="card hero">
                <div>
                  <h2>Upload Excel • Merge Sheets • Filter • Notify Birthdays & Anniversaries</h2>
                  <div className="subtle">Drop a .xlsx file or paste a link with (optional) auth. Auto-detect headers & date columns.</div>
                </div>
              </div>
              <Routes>
                <Route path="/" element={<ImportPage />} />
                <Route path="/data" element={<DataViewPage />} />
              </Routes>
            </div>
          </Content>
          <Footer className="footer">© {new Date().getFullYear()} Excel Events • React + Ant Design</Footer>
        </Layout>
      </DataProvider>
    </BrowserRouter>
  )
}
