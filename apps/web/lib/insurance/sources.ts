/** The public pages this page and its simulator rest on. Each was read on READ_ON. */
export const READ_ON = 'January 1, 2027';

export const SOURCES = {
  C1: 'https://connectforhealthco.com/new-customers/when-can-i-buy-insurance/',
  C3: 'https://connectforhealthco.com/customer-service/',
  C4: 'https://connectforhealthco.com/get-expert-help/',
  C6: 'https://connectforhealthco.com/resources/health-insurance-101/health-first-colorado/',
  C8: 'https://connectforhealthco.com/glossary/colorado-option-plans/',
  C10: 'https://connectforhealthco.com/new-customers/omnisalud/',
  M0: 'https://www.healthfirstcolorado.gov/apply-now/',
  M2: 'https://www.healthfirstcolorado.gov/2023/08/co-pays-eliminated/',
  'S-BA': 'https://hcpf.colorado.gov/buy-in-program-working-adults-disabilities',
  'S-BC': 'https://hcpf.colorado.gov/medicaid-buy-program-children-disabilities',
  'S-HDC': 'https://hcpf.colorado.gov/colorado-hospital-discounted-care',
  'S-DOI': 'https://doi.colorado.gov/for-consumers/file-a-complaint',
  'S-NSA':
    'https://doi.colorado.gov/types-of-insurance/health-insurance/health-insurance-initiatives/federal-no-surprises-act/colorado',
  'H-PTC': 'https://www.healthcare.gov/glossary/premium-tax-credit/',
  'H-OOP': 'https://www.healthcare.gov/glossary/out-of-pocket-maximum-limit/',
  'H-DED': 'https://www.healthcare.gov/glossary/deductible/',
  'H-CAT': 'https://www.healthcare.gov/choose-a-plan/catastrophic-health-plans/',
  'H-SBC1': 'https://www.healthcare.gov/glossary/summary-of-benefits-and-coverage/',
  'H-SBC2': 'https://www.healthcare.gov/health-care-law-protections/summary-of-benefits-and-coverage/',
  'H-GL': 'https://www.healthcare.gov/glossary/',
  'H-BY': 'https://www.healthcare.gov/glossary/benefit-year/',
  G1: 'https://www.cms.gov/files/document/2027-papi-parameters-guidance-2026-01-29.pdf',
  G2: 'https://www.cms.gov/initiatives/your-patient-rights/medical-bill-rights',
  K1: 'https://www.kff.org/affordable-care-act/9-things-to-watch-for-the-2027-aca-open-enrollment-period/',
} as const;

export type SourceKey = keyof typeof SOURCES;
