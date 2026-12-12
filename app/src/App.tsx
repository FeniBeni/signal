import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AssistantWidget } from './features/assistant/AssistantWidget'
import { StoreProvider } from './lib/store'
import { BodyMapPage } from './pages/BodyMapPage'
import { FollowUps } from './pages/FollowUps'
import { Overview } from './pages/Overview'
import { PreventiveCare } from './pages/PreventiveCare'
import { Reports } from './pages/Reports'
import { RiskPage } from './pages/RiskPage'
import { WearablesPage } from './pages/WearablesPage'
import { Settings } from './pages/Settings'
import { Timeline } from './pages/Timeline'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <ScrollTop />
        <Layout>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/body" element={<BodyMapPage />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/follow-ups" element={<FollowUps />} />
            <Route path="/preventive" element={<PreventiveCare />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/risk" element={<RiskPage />} />
            <Route path="/wearables" element={<WearablesPage />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Overview />} />
          </Routes>
        </Layout>
      </HashRouter>
      <AssistantWidget />
    </StoreProvider>
  )
}
