// Nearby practitioners for the booking demo.
//
// ALL PRACTITIONERS BELOW ARE FICTIONAL and the in-app booking is simulated.
// SIGNAL can't book real appointments without a partner integration (e.g.
// Doctolib's partner programme). For real bookings the UI links to Doctolib's
// public search for the same specialty and city.
import { addDays } from './dates'

export interface Provider {
  id: string
  type: string // matches ProfessionalSuggestion.id from routing.ts
  name: string
  title: string
  area: string
  address: string
  distanceKm: number
  languages: string[]
  sector: string
  video?: boolean
}

export const DOCTOLIB_SLUG: Record<string, string> = {
  gp: 'medecin-generaliste',
  physio: 'masseur-kinesitherapeute',
  podiatrist: 'pedicure-podologue',
  dermatologist: 'dermatologue',
  sports: 'medecin-du-sport',
}

export const realBookingUrl = (type: string, city: string) => {
  const slug = DOCTOLIB_SLUG[type]
  const c = city.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'paris'
  return slug ? `https://www.doctolib.fr/${slug}/${c}` : `https://www.google.com/maps/search/${encodeURIComponent((type === 'pharmacist' ? 'pharmacie ' : 'médecin du travail ') + city)}`
}

export const PROVIDERS: Provider[] = [
  { id: 'p1', type: 'gp', name: 'Dr Camille Aubertin', title: 'General practitioner', area: 'Paris 11e', address: 'Rue Oberkampf, 75011 Paris', distanceKm: 0.6, languages: ['French', 'English'], sector: 'Secteur 1 · Carte Vitale', video: true },
  { id: 'p2', type: 'gp', name: 'Dr Youssef Bendali', title: 'General practitioner', area: 'Paris 11e', address: 'Boulevard Voltaire, 75011 Paris', distanceKm: 1.1, languages: ['French', 'Arabic', 'English'], sector: 'Secteur 1 · Carte Vitale' },
  { id: 'p3', type: 'gp', name: 'Dr Hélène Marchetti', title: 'General practitioner', area: 'Paris 3e', address: 'Rue de Bretagne, 75003 Paris', distanceKm: 1.8, languages: ['French', 'Italian'], sector: 'Secteur 2', video: true },
  { id: 'p4', type: 'physio', name: 'Thomas Leclercq', title: 'Physiotherapist', area: 'Paris 11e', address: 'Rue de la Roquette, 75011 Paris', distanceKm: 0.4, languages: ['French', 'English'], sector: 'Conventionné · on prescription' },
  { id: 'p5', type: 'physio', name: 'Inès Garnier-Roux', title: 'Physiotherapist · sports & back', area: 'Paris 12e', address: 'Rue du Faubourg Saint-Antoine, 75012 Paris', distanceKm: 1.3, languages: ['French', 'Spanish'], sector: 'Conventionné · on prescription' },
  { id: 'p6', type: 'physio', name: 'Maxime Delorme', title: 'Physiotherapist', area: 'Paris 10e', address: 'Rue du Faubourg du Temple, 75010 Paris', distanceKm: 1.7, languages: ['French'], sector: 'Conventionné · on prescription' },
  { id: 'p7', type: 'podiatrist', name: 'Sarah Kowalczyk', title: 'Podiatrist', area: 'Paris 11e', address: 'Avenue Parmentier, 75011 Paris', distanceKm: 0.9, languages: ['French', 'English', 'Polish'], sector: 'Non conventionné' },
  { id: 'p8', type: 'podiatrist', name: 'Julien Ferrand', title: 'Podiatrist · sports insoles', area: 'Paris 4e', address: 'Rue Saint-Antoine, 75004 Paris', distanceKm: 2.0, languages: ['French'], sector: 'Non conventionné' },
  { id: 'p9', type: 'dermatologist', name: 'Dr Aïcha Nduwimana', title: 'Dermatologist', area: 'Paris 11e', address: 'Rue de Charonne, 75011 Paris', distanceKm: 1.0, languages: ['French', 'English'], sector: 'Secteur 2 · referral advised' },
  { id: 'p10', type: 'sports', name: 'Dr Antoine Veyrac', title: 'Sports medicine doctor', area: 'Paris 12e', address: 'Avenue Daumesnil, 75012 Paris', distanceKm: 1.9, languages: ['French', 'English'], sector: 'Secteur 2' },
  { id: 'p11', type: 'occupational', name: 'Dr Lise Moreno-Petit', title: 'Occupational health doctor', area: 'Paris 9e', address: 'Rue La Fayette, 75009 Paris', distanceKm: 2.6, languages: ['French'], sector: 'Through your employer' },
  { id: 'p12', type: 'pharmacist', name: 'Pharmacie du Marché Popincourt', title: 'Pharmacy', area: 'Paris 11e', address: 'Rue Oberkampf, 75011 Paris', distanceKm: 0.3, languages: ['French', 'English'], sector: 'Walk in, no appointment' },
]

export const providersFor = (type: string) => PROVIDERS.filter((p) => p.type === type).sort((a, b) => a.distanceKm - b.distanceKm)

/** Deterministic demo availability: a few slots over the next days. */
export function slotsFor(p: Provider, now: Date, count = 4): Date[] {
  if (p.type === 'pharmacist') return []
  const seed = Number(p.id.slice(1))
  const times = [9, 10.5, 11.25, 14, 15.5, 16.75, 18]
  const out: Date[] = []
  for (let d = seed % 2; out.length < count && d < 10; d++) {
    const day = addDays(now, d)
    if (day.getDay() === 0) continue
    for (let i = 0; i < times.length && out.length < count; i++) {
      if ((i + seed + d) % 3 !== 0) continue
      const t = new Date(day)
      t.setHours(Math.floor(times[i]), Math.round((times[i] % 1) * 60), 0, 0)
      if (t > now) out.push(t)
    }
  }
  return out
}
