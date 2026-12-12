// Recurrence and re-injury figures from published research, for conditions a
// user tells SIGNAL they have (diagnosed by a professional or self-reported).
//
// Rules (decision 004):
// - Every figure comes from a cited study or review; nothing is estimated here.
// - Figures describe groups of people in those studies, NOT the user's own
//   risk. The UI says so and never computes a personal score.
// - Each entry pairs the figure with evidence-based prevention guidance.

export interface RiskFact {
  figure: string // e.g. "about 1.9×"
  text: string
  source: { label: string; url: string }
}

export interface RiskEntry {
  id: string
  name: string
  examples: string // what counts
  facts: RiskFact[]
  prevention: string[]
  caveat: string
}

export const RISK_DB: RiskEntry[] = [
  {
    id: 'fracture',
    name: 'Previous fracture (broken bone)',
    examples: 'Any broken bone, e.g. leg, wrist, hip or vertebra',
    facts: [
      {
        figure: 'about 1.9×',
        text: 'In an international analysis of 64 cohorts (over 2 million people), a previous fracture was linked to roughly 1.9 times the risk of another clinical fracture (hazard ratio 1.88), in men and women alike.',
        source: { label: 'Kanis et al., Osteoporosis International 2023', url: 'https://pubmed.ncbi.nlm.nih.gov/37566158/' },
      },
      {
        figure: 'about 1.9×',
        text: 'An earlier meta-analysis of 11 cohorts found a similar figure (relative risk 1.86) for any later fracture.',
        source: { label: 'Kanis et al., Bone 2004', url: 'https://pubmed.ncbi.nlm.nih.gov/15268886/' },
      },
    ],
    prevention: ['Regular weight-bearing and muscle-strengthening exercise', 'Balance training to reduce falls', 'Ask a GP whether a bone-health check is appropriate for you'],
    caveat: 'These studies measure the risk of a later fracture anywhere in the body, mostly in people aged 40+, not specifically the same bone.',
  },
  {
    id: 'low-back',
    name: 'Low back pain',
    examples: 'Non-specific low back pain, sciatica',
    facts: [
      {
        figure: '30–70%',
        text: 'Between 30% and 70% of people who recover from an episode of low back pain have another episode within a year, according to the best current estimates.',
        source: { label: 'Cochrane review, 2024 (Scaff et al.)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11264324' },
      },
    ],
    prevention: ['Stay physically active between episodes', 'Regular exercise is studied as a way to prevent recurrences; a physiotherapist can suggest a programme', 'Break up long periods of sitting'],
    caveat: 'Recurrence is common but most episodes improve. Figures vary a lot between studies.',
  },
  {
    id: 'ankle-sprain',
    name: 'Ankle sprain',
    examples: 'Rolled or sprained ankle',
    facts: [
      {
        figure: '3–34%',
        text: 'Across studies of acute ankle sprains, between 3% and 34% of people had at least one re-sprain during follow-up periods of up to several years.',
        source: { label: 'What is the clinical course of acute ankle sprains? Systematic review', url: 'https://pubmed.ncbi.nlm.nih.gov/18374692/' },
      },
      {
        figure: '1.3–6×',
        text: 'Most studies found a higher risk of another sprain after a previous one (risk ratios from 1.29 to 6.06), although results differed too much to combine into one number.',
        source: { label: 'Wikstrom et al., Journal of Athletic Training 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8223615' },
      },
    ],
    prevention: ['Exercise-based rehabilitation after a sprain reduces re-injury', 'Balance (proprioceptive) training', 'Bracing or taping during sport, especially in the year after a sprain'],
    caveat: 'Much of this research is in sporting populations.',
  },
  {
    id: 'hamstring',
    name: 'Hamstring or thigh muscle strain',
    examples: 'Pulled hamstring, thigh muscle strain',
    facts: [
      {
        figure: '2.7× / 4.8×',
        text: 'In athletes, any previous hamstring strain was linked to 2.7 times the risk of a new one, and a recent strain to 4.8 times the risk.',
        source: { label: 'Green et al., British Journal of Sports Medicine 2020', url: 'https://pubmed.ncbi.nlm.nih.gov/32299793/' },
      },
    ],
    prevention: ['Complete rehabilitation before returning to sprinting or sport', 'Progressive hamstring strengthening', 'Increase training load gradually'],
    caveat: 'These figures come from sport; everyday strains may differ.',
  },
  {
    id: 'shoulder-dislocation',
    name: 'Shoulder dislocation',
    examples: 'First-time traumatic dislocation',
    facts: [
      {
        figure: '39%',
        text: 'Across 10 studies of adults after a first traumatic forward shoulder dislocation, recurrent instability occurred in 39%.',
        source: { label: 'Meta-analysis of first-time shoulder dislocations, British Journal of Sports Medicine 2015', url: 'https://pubmed.ncbi.nlm.nih.gov/25900943/' },
      },
    ],
    prevention: ['Shoulder-strengthening rehabilitation', 'Discuss activity and sport plans with a specialist; young, active people are at highest risk'],
    caveat: 'Risk depends strongly on age and activity level.',
  },
  {
    id: 'acl',
    name: 'Knee ligament (ACL) injury',
    examples: 'ACL tear or reconstruction',
    facts: [
      {
        figure: '15% / 21%',
        text: 'After ACL reconstruction, about 15% of people had a second ACL injury (same or other knee); in people under 25 the figure was 21%.',
        source: { label: 'Wiggins et al., American Journal of Sports Medicine 2016', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5501245' },
      },
    ],
    prevention: ['Complete a structured rehabilitation programme', 'Return to pivoting sports only after a professional assessment', 'Ongoing strength and landing-technique training'],
    caveat: 'Figures are for people who had reconstruction surgery, many of them athletes.',
  },
  {
    id: 'tennis-elbow',
    name: 'Tennis elbow',
    examples: 'Lateral elbow pain',
    facts: [
      {
        figure: '~90%',
        text: 'In the untreated and placebo groups of trials, about 90% of people with tennis elbow had their symptoms resolve within a year.',
        source: { label: 'Ikonen et al., Persistent tennis elbow symptoms: systematic review and meta-analysis', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8923574' },
      },
      {
        figure: '8.5%',
        text: 'In a population-based study, 8.5% of cases recurred within 2 years.',
        source: { label: 'Sanders et al., American Journal of Sports Medicine 2015', url: 'https://pubmed.ncbi.nlm.nih.gov/25656546/' },
      },
    ],
    prevention: ['Vary repetitive gripping tasks and take breaks', 'Forearm strengthening once pain has settled', 'Check tool, racket or mouse grip'],
    caveat: 'Most cases settle on their own.',
  },
  {
    id: 'neck',
    name: 'Neck pain',
    examples: 'Non-specific neck pain or strain',
    facts: [
      {
        figure: '33–65%',
        text: 'Studies report that 33% to 65% of people have recovered from an episode of neck pain at one year; for most it follows an episodic course and relapses are common.',
        source: { label: 'The epidemiology of neck pain (review)', url: 'https://pubmed.ncbi.nlm.nih.gov/21665126/' },
      },
    ],
    prevention: ['Regular movement breaks from screens', 'Workstation set-up', 'Staying physically active'],
    caveat: 'Recovery and recurrence figures vary widely between studies.',
  },
  {
    id: 'plantar',
    name: 'Plantar heel pain (plantar fasciitis)',
    examples: 'Heel pain, worst with first steps',
    facts: [
      {
        figure: 'up to 20%',
        text: 'Recovery usually happens within 12 months, but up to 20% of people still have symptoms after that.',
        source: { label: 'Study of chronic plantar heel pain (PubMed)', url: 'https://pubmed.ncbi.nlm.nih.gov/28461226' },
      },
    ],
    prevention: ['Supportive, cushioned footwear', 'Calf and foot stretching', 'Gradual changes in running or standing load'],
    caveat: 'Long-term persistence may be under-estimated in older studies.',
  },
  {
    id: 'carpal-tunnel',
    name: 'Carpal tunnel syndrome',
    examples: 'Diagnosed carpal tunnel syndrome',
    facts: [
      {
        figure: '48% / 23%',
        text: 'In a group of 132 untreated patients followed for about 2 years, 47.6% improved clinically, 28.8% stayed the same and 23.4% got worse.',
        source: { label: 'Natural course of untreated carpal tunnel syndrome (PubMed)', url: 'https://pubmed.ncbi.nlm.nih.gov/18396098/' },
      },
    ],
    prevention: ['Night splinting if advised', 'Breaks from repetitive wrist movements', 'Ergonomic keyboard and mouse set-up'],
    caveat: 'This describes the natural course without treatment, not recurrence after surgery.',
  },
]

export const riskById = (id: string) => RISK_DB.find((r) => r.id === id)
