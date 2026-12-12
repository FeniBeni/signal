import { useSearchParams } from 'react-router-dom'
import { BodyMapExplorer } from '../components/BodyMapExplorer'
import type { BodyView } from '../lib/types'

export { Legend } from '../components/BodyMapExplorer'

export function BodyMapPage() {
  const [params, setParams] = useSearchParams()
  return (
    <div>
      <header className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Body Map</h1>
        <p className="mt-1 text-[14px] text-navy-500">Select where you notice something. Each region keeps its own history.</p>
      </header>
      <BodyMapExplorer
        variant="page"
        initialRegion={params.get('region')}
        initialView={(params.get('view') as BodyView) || 'back'}
        openCheckIn={params.get('new') === '1'}
        onSelectionChange={(region, view) => setParams(region ? { region, view } : {}, { replace: true })}
      />
    </div>
  )
}
