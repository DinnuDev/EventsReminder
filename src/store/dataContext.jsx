import React, { createContext, useContext, useMemo, useState } from 'react'

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const [data, setData] = useState([]) // flattened records from all sheets
  const [meta, setMeta] = useState({ sheets: [], detectedDateColumns: [] })

  const value = useMemo(() => ({ data, setData, meta, setMeta }), [data, meta])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
