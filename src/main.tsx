import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider } from 'antd'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      theme={{
        token: {
          fontFamily: 'Segoe UI, system-ui, sans-serif',
          fontSize: 12,
        },
        components: {
          Menu: {
            itemHeight: 28,
            fontSize: 12,
          },
          Table: {
            fontSize: 12,
            fontSizeSM: 11,
          },
        },
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>,
)
