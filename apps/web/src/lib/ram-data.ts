import type { ImpactLevel, ImpactCriteria, NistFunction, RAMAssetClass, RAMMaturityScore } from '@/types/ram'

// ============================================================
// Labels & Display Helpers
// ============================================================

export const IMPACT_LEVEL_LABELS: Record<ImpactLevel, string> = {
  1: 'Negligible',
  2: 'Acceptable',
  3: 'Unacceptable',
  4: 'High',
  5: 'Catastrophic',
}

export const IMPACT_CATEGORY_LABELS: Record<string, string> = {
  mission: 'Mission',
  operationalObjectives: 'Operational Objectives',
  financialObjectives: 'Financial Objectives',
  obligations: 'Obligations',
}

export const ASSET_CLASSES: RAMAssetClass[] = [
  'Devices', 'Software', 'Data', 'Network', 'Users', 'Documentation',
]

// ============================================================
// VCDB Index (Asset Class → Threat Frequency Index)
// ============================================================

export const VCDB_INDEX: Record<RAMAssetClass, number> = {
  Devices: 4,
  Software: 2,
  Data: 2,
  Users: 2,
  Network: 1,
  Documentation: 2,
}

// ============================================================
// Expectancy Lookup Table (Maturity × VCDB Index → Expectancy Score 1-5)
// Key = maturity * 10 + vcdbIndex
// ============================================================

export const EXPECTANCY_LOOKUP: Record<number, number> = {
  51: 1, 52: 1, 53: 1, 54: 1, 55: 2,
  41: 1, 42: 2, 43: 2, 44: 2, 45: 3,
  31: 2, 32: 3, 33: 3, 34: 3, 35: 4,
  21: 3, 22: 3, 23: 4, 24: 4, 25: 5,
  11: 4, 12: 5, 13: 5, 14: 5, 15: 5,
}

// ============================================================
// Expectancy Criteria (fixed, not user-configurable)
// ============================================================

export const EXPECTANCY_CRITERIA = [
  { score: 1, label: 'Remote', meaning: 'Safeguard would reliably prevent the threat' },
  { score: 2, label: 'Unlikely', meaning: 'Safeguard would reliably prevent most occurrences' },
  { score: 3, label: 'As likely as not', meaning: 'Safeguard prevents as many threats as it misses' },
  { score: 4, label: 'Likely', meaning: 'Safeguard prevents few occurrences' },
  { score: 5, label: 'Certain', meaning: 'Safeguard would not prevent occurrences' },
]

// ============================================================
// Maturity Score Definitions
// ============================================================

export const MATURITY_DEFINITIONS = [
  { score: 1, label: 'Not Implemented', definition: 'Safeguard is not implemented or is inconsistently implemented' },
  { score: 2, label: 'Partial', definition: 'Safeguard is implemented fully on some assets or partially on all assets' },
  { score: 3, label: 'Implemented', definition: 'Safeguard is implemented on all assets' },
  { score: 4, label: 'Tested', definition: 'Safeguard is tested and inconsistencies are corrected' },
  { score: 5, label: 'Optimized', definition: 'Safeguard has mechanisms that ensure consistent implementation over time' },
]

// ============================================================
// Default Impact Criteria Descriptions (Appendix A)
// ============================================================

export const DEFAULT_IMPACT_CRITERIA: ImpactCriteria = {
  mission: [
    { level: 1, label: 'Negligible', description: 'The mission would remain intact.' },
    { level: 2, label: 'Acceptable', description: 'This mission would not be perfectly achieved, but could be recovered within normal operations.' },
    { level: 3, label: 'Unacceptable', description: 'This mission would not be achieved, and would require short-term, unplanned efforts, resources, or investments to recover.' },
    { level: 4, label: 'High', description: 'This mission would not be achieved. If significant, unplanned efforts, resources, or investments are not made, the mission may not ever be achievable.' },
    { level: 5, label: 'Catastrophic', description: 'The mission would not be achievable.' },
  ],
  operationalObjectives: [
    { level: 1, label: 'Negligible', description: 'Growth plan would be intact.' },
    { level: 2, label: 'Acceptable', description: 'Growth plan would be off target, but within variance.' },
    { level: 3, label: 'Unacceptable', description: 'Growth plan would be out of variance, but can be recovered within a fiscal year.' },
    { level: 4, label: 'High', description: 'Growth plan would be out of variance, and may require multiple years to correct.' },
    { level: 5, label: 'Catastrophic', description: 'We would not be able to grow.' },
  ],
  financialObjectives: [
    { level: 1, label: 'Negligible', description: '' },
    { level: 2, label: 'Acceptable', description: '' },
    { level: 3, label: 'Unacceptable', description: '' },
    { level: 4, label: 'High', description: '' },
    { level: 5, label: 'Catastrophic', description: '' },
  ],
  obligations: [
    { level: 1, label: 'Negligible', description: 'No harm could foreseeably result.' },
    { level: 2, label: 'Acceptable', description: 'Any harm that could result would not require correction, repair, or compensation to make the harmed parties "whole."' },
    { level: 3, label: 'Unacceptable', description: 'Correctible harm may occur to one or few others.' },
    { level: 4, label: 'High', description: 'Correctible harm may occur to many others, or harm that can be partially corrected for a few others may occur.' },
    { level: 5, label: 'Catastrophic', description: 'We would not be able to protect others from any degree of harm.' },
  ],
}

// ============================================================
// Calculation Functions
// ============================================================

export function calculateExpectancy(maturity: RAMMaturityScore, vcdbIndex: number): number {
  const key = maturity * 10 + vcdbIndex
  return EXPECTANCY_LOOKUP[key] ?? 3
}

export function calculateRiskScore(
  expectancy: number,
  impactMission: ImpactLevel | null,
  impactOperational: ImpactLevel | null,
  impactFinancial: ImpactLevel | null,
  impactObligations: ImpactLevel | null
): number | null {
  const impacts = [impactMission, impactOperational, impactFinancial, impactObligations]
    .filter((v): v is ImpactLevel => v !== null && v > 0)
  if (impacts.length === 0) return null
  return expectancy * Math.max(...impacts)
}

export function getRiskLevel(score: number, threshold: number): 'green' | 'yellow' | 'red' {
  if (threshold > 0) {
    if (score < threshold) return 'green'
    if (score >= 20) return 'red'
    return 'yellow'
  }
  if (score <= 4) return 'green'
  if (score <= 14) return 'yellow'
  return 'red'
}

export function getRiskLevelColor(level: 'green' | 'yellow' | 'red'): string {
  switch (level) {
    case 'green': return 'bg-green-100 text-green-800'
    case 'yellow': return 'bg-yellow-100 text-yellow-800'
    case 'red': return 'bg-red-100 text-red-800'
  }
}

// ============================================================
// RAM Safeguard Metadata
// ============================================================

export interface RAMSafeguardDef {
  safeguardId: string
  safeguardTitle: string
  controlId: number
  assetClass: RAMAssetClass
  ig1: boolean
  ig2: boolean
  ig3: boolean
  nistFunction: NistFunction
  vcdbIndex: number
}

function s(id: string, title: string, ctrl: number, ac: RAMAssetClass, i1: boolean, i2: boolean, nf: NistFunction, vi: number): RAMSafeguardDef {
  return { safeguardId: id, safeguardTitle: title, controlId: ctrl, assetClass: ac, ig1: i1, ig2: i2, ig3: true, nistFunction: nf, vcdbIndex: vi }
}

export const RAM_SAFEGUARDS: RAMSafeguardDef[] = [
  // Control 1: Inventory and Control of Enterprise Assets
  s('1.1', 'Establish and Maintain Detailed Enterprise Asset Inventory', 1, 'Devices', true, true, 'Identify', 4),
  s('1.2', 'Address Unauthorized Assets', 1, 'Devices', true, true, 'Respond', 4),
  s('1.3', 'Utilize an Active Discovery Tool', 1, 'Devices', false, true, 'Detect', 4),
  s('1.4', 'Use Dynamic Host Configuration Protocol (DHCP) Logging to Update Enterprise Asset Inventory', 1, 'Devices', false, true, 'Identify', 4),
  s('1.5', 'Use a Passive Asset Discovery Tool', 1, 'Devices', false, false, 'Detect', 4),
  // Control 2: Inventory and Control of Software Assets
  s('2.1', 'Establish and Maintain a Software Inventory', 2, 'Software', true, true, 'Identify', 2),
  s('2.2', 'Ensure Authorized Software is Currently Supported', 2, 'Software', true, true, 'Identify', 2),
  s('2.3', 'Address Unauthorized Software', 2, 'Software', true, true, 'Respond', 2),
  s('2.4', 'Utilize Automated Software Inventory Tools', 2, 'Software', false, true, 'Detect', 2),
  s('2.5', 'Allowlist Authorized Software', 2, 'Software', false, true, 'Protect', 2),
  s('2.6', 'Allowlist Authorized Libraries', 2, 'Software', false, true, 'Protect', 2),
  s('2.7', 'Allowlist Authorized Scripts', 2, 'Software', false, false, 'Protect', 2),
  // Control 3: Data Protection
  s('3.1', 'Establish and Maintain a Data Management Process', 3, 'Data', true, true, 'Govern', 2),
  s('3.2', 'Establish and Maintain a Data Inventory', 3, 'Data', true, true, 'Identify', 2),
  s('3.3', 'Configure Data Access Control Lists', 3, 'Data', true, true, 'Protect', 2),
  s('3.4', 'Enforce Data Retention', 3, 'Data', true, true, 'Protect', 2),
  s('3.5', 'Securely Dispose of Data', 3, 'Data', true, true, 'Protect', 2),
  s('3.6', 'Encrypt Data on End-User Devices', 3, 'Data', true, true, 'Protect', 2),
  s('3.7', 'Establish and Maintain a Data Classification Scheme', 3, 'Data', false, true, 'Identify', 2),
  s('3.8', 'Document Data Flows', 3, 'Data', false, true, 'Identify', 2),
  s('3.9', 'Encrypt Data on Removable Media', 3, 'Data', false, true, 'Protect', 2),
  s('3.10', 'Encrypt Sensitive Data in Transit', 3, 'Data', false, true, 'Protect', 2),
  s('3.11', 'Encrypt Sensitive Data at Rest', 3, 'Data', false, true, 'Protect', 2),
  s('3.12', 'Segment Data Processing and Storage Based on Sensitivity', 3, 'Data', false, true, 'Protect', 2),
  s('3.13', 'Deploy a Data Loss Prevention Solution', 3, 'Data', false, false, 'Protect', 2),
  s('3.14', 'Log Sensitive Data Access', 3, 'Data', false, false, 'Detect', 2),
  // Control 4: Secure Configuration
  s('4.1', 'Establish and Maintain a Secure Configuration Process', 4, 'Documentation', true, true, 'Govern', 2),
  s('4.2', 'Establish and Maintain a Secure Configuration Process for Network Infrastructure', 4, 'Documentation', true, true, 'Govern', 2),
  s('4.3', 'Configure Automatic Session Locking on Enterprise Assets', 4, 'Devices', true, true, 'Protect', 4),
  s('4.4', 'Implement and Manage a Firewall on Servers', 4, 'Devices', true, true, 'Protect', 4),
  s('4.5', 'Implement and Manage a Firewall on End-User Devices', 4, 'Devices', true, true, 'Protect', 4),
  s('4.6', 'Securely Manage Enterprise Assets and Software', 4, 'Devices', true, true, 'Protect', 4),
  s('4.7', 'Manage Default Accounts on Enterprise Assets and Software', 4, 'Users', true, true, 'Protect', 2),
  s('4.8', 'Uninstall or Disable Unnecessary Services on Enterprise Assets and Software', 4, 'Devices', false, true, 'Protect', 4),
  s('4.9', 'Configure Trusted DNS Servers on Enterprise Assets', 4, 'Devices', false, true, 'Protect', 4),
  s('4.10', 'Enforce Automatic Device Lockout on Portable End-User Devices', 4, 'Devices', false, true, 'Protect', 4),
  s('4.11', 'Enforce Remote Wipe Capability on Portable End-User Devices', 4, 'Data', false, true, 'Protect', 2),
  s('4.12', 'Separate Enterprise Workspaces on Mobile End-User Devices', 4, 'Devices', false, true, 'Protect', 4),
  // Control 5: Account Management
  s('5.1', 'Establish and Maintain an Inventory of Accounts', 5, 'Users', true, true, 'Identify', 2),
  s('5.2', 'Use Unique Passwords', 5, 'Users', true, true, 'Protect', 2),
  s('5.3', 'Disable Dormant Accounts', 5, 'Users', true, true, 'Protect', 2),
  s('5.4', 'Restrict Administrator Privileges to Dedicated Administrator Accounts', 5, 'Users', true, true, 'Protect', 2),
  s('5.5', 'Establish and Maintain an Inventory of Service Accounts', 5, 'Users', false, true, 'Identify', 2),
  s('5.6', 'Centralize Account Management', 5, 'Users', false, true, 'Govern', 2),
  // Control 6: Access Control Management
  s('6.1', 'Establish an Access Granting Process', 6, 'Documentation', true, true, 'Govern', 2),
  s('6.2', 'Establish an Access Revoking Process', 6, 'Documentation', true, true, 'Govern', 2),
  s('6.3', 'Require MFA for Externally-Exposed Applications', 6, 'Users', true, true, 'Protect', 2),
  s('6.4', 'Require MFA for Remote Network Access', 6, 'Users', true, true, 'Protect', 2),
  s('6.5', 'Require MFA for Administrative Access', 6, 'Users', true, true, 'Protect', 2),
  s('6.6', 'Establish and Maintain an Inventory of Authentication and Authorization Systems', 6, 'Software', false, true, 'Identify', 2),
  s('6.7', 'Centralize Access Control', 6, 'Users', false, true, 'Protect', 2),
  s('6.8', 'Define and Maintain Role-Based Access Control', 6, 'Users', false, false, 'Protect', 2),
  // Control 7: Continuous Vulnerability Management
  s('7.1', 'Establish and Maintain a Vulnerability Management Process', 7, 'Documentation', true, true, 'Govern', 2),
  s('7.2', 'Establish and Maintain a Remediation Process', 7, 'Documentation', true, true, 'Govern', 2),
  s('7.3', 'Perform Automated Operating System Patch Management', 7, 'Software', true, true, 'Protect', 2),
  s('7.4', 'Perform Automated Application Patch Management', 7, 'Software', true, true, 'Protect', 2),
  s('7.5', 'Perform Automated Vulnerability Scans of Internal Enterprise Assets', 7, 'Software', false, true, 'Identify', 2),
  s('7.6', 'Perform Automated Vulnerability Scans of Externally-Exposed Enterprise Assets', 7, 'Software', false, true, 'Identify', 2),
  s('7.7', 'Remediate Detected Vulnerabilities', 7, 'Software', false, true, 'Respond', 2),
  // Control 8: Audit Log Management
  s('8.1', 'Establish and Maintain an Audit Log Management Process', 8, 'Documentation', true, true, 'Govern', 2),
  s('8.2', 'Collect Audit Logs', 8, 'Data', true, true, 'Protect', 2),
  s('8.3', 'Ensure Adequate Audit Log Storage', 8, 'Network', true, true, 'Protect', 1),
  s('8.4', 'Standardize Time Synchronization', 8, 'Data', false, true, 'Detect', 2),
  s('8.5', 'Collect Detailed Audit Logs', 8, 'Data', false, true, 'Detect', 2),
  s('8.6', 'Collect DNS Query Audit Logs', 8, 'Data', false, true, 'Detect', 2),
  s('8.7', 'Collect URL Request Audit Logs', 8, 'Data', false, true, 'Detect', 2),
  s('8.8', 'Collect Command-Line Audit Logs', 8, 'Data', false, true, 'Detect', 2),
  s('8.9', 'Centralize Audit Logs', 8, 'Data', false, true, 'Protect', 2),
  s('8.10', 'Retain Audit Logs', 8, 'Data', false, true, 'Detect', 2),
  s('8.11', 'Conduct Audit Log Reviews', 8, 'Data', false, true, 'Detect', 2),
  s('8.12', 'Collect Service Provider Logs', 8, 'Network', false, false, 'Detect', 1),
  // Control 9: Email and Web Browser Protections
  s('9.1', 'Ensure Use of Only Fully Supported Browsers and Email Clients', 9, 'Software', true, true, 'Protect', 2),
  s('9.2', 'Use DNS Filtering Services', 9, 'Devices', true, true, 'Protect', 4),
  s('9.3', 'Maintain and Enforce Network-Based URL Filters', 9, 'Network', false, true, 'Protect', 1),
  s('9.4', 'Restrict Unnecessary or Unauthorized Browser and Email Client Extensions', 9, 'Software', false, true, 'Protect', 2),
  s('9.5', 'Implement DMARC', 9, 'Network', false, true, 'Protect', 1),
  s('9.6', 'Block Unnecessary File Types', 9, 'Network', false, true, 'Protect', 1),
  s('9.7', 'Deploy and Maintain Email Server Anti-Malware Protections', 9, 'Network', false, true, 'Protect', 1),
  // Control 10: Malware Defenses
  s('10.1', 'Deploy and Maintain Anti-Malware Software', 10, 'Devices', true, true, 'Detect', 4),
  s('10.2', 'Configure Automatic Anti-Malware Signature Updates', 10, 'Devices', true, true, 'Protect', 4),
  s('10.3', 'Disable Autorun and Autoplay for Removable Media', 10, 'Devices', true, true, 'Protect', 4),
  s('10.4', 'Configure Automatic Anti-Malware Scanning of Removable Media', 10, 'Devices', false, true, 'Detect', 4),
  s('10.5', 'Enable Anti-Exploitation Features', 10, 'Devices', false, true, 'Protect', 4),
  s('10.6', 'Centrally Manage Anti-Malware Software', 10, 'Devices', false, true, 'Protect', 4),
  s('10.7', 'Use Behavior-Based Anti-Malware Software', 10, 'Devices', false, true, 'Detect', 4),
  // Control 11: Data Recovery
  s('11.1', 'Establish and Maintain a Data Recovery Process', 11, 'Documentation', true, true, 'Govern', 2),
  s('11.2', 'Perform Automated Backups', 11, 'Data', true, true, 'Recover', 2),
  s('11.3', 'Protect Recovery Data', 11, 'Data', true, true, 'Protect', 2),
  s('11.4', 'Establish and Maintain an Isolated Instance of Recovery Data', 11, 'Data', true, true, 'Recover', 2),
  s('11.5', 'Test Data Recovery', 11, 'Data', false, true, 'Recover', 2),
  // Control 12: Network Infrastructure Management
  s('12.1', 'Ensure Network Infrastructure is Up-to-Date', 12, 'Network', true, true, 'Protect', 1),
  s('12.2', 'Establish and Maintain a Secure Network Architecture', 12, 'Network', false, true, 'Protect', 1),
  s('12.3', 'Securely Manage Network Infrastructure', 12, 'Network', false, true, 'Protect', 1),
  s('12.4', 'Establish and Maintain Architecture Diagram(s)', 12, 'Documentation', false, true, 'Govern', 2),
  s('12.5', 'Centralize Network Authentication, Authorization, and Auditing (AAA)', 12, 'Network', false, true, 'Protect', 1),
  s('12.6', 'Use of Secure Network Management and Communication Protocols', 12, 'Network', false, true, 'Protect', 1),
  s('12.7', "Ensure Remote Devices Utilize a VPN and are Connecting to an Enterprise's AAA Infrastructure", 12, 'Devices', false, true, 'Protect', 4),
  s('12.8', 'Establish and Maintain Dedicated Computing Resources for All Administrative Work', 12, 'Devices', false, false, 'Protect', 4),
  // Control 13: Network Monitoring and Defense
  s('13.1', 'Centralize Security Event Alerting', 13, 'Network', false, true, 'Detect', 1),
  s('13.2', 'Deploy a Host-Based Intrusion Detection Solution', 13, 'Devices', false, true, 'Detect', 4),
  s('13.3', 'Deploy a Network Intrusion Detection Solution', 13, 'Network', false, true, 'Detect', 1),
  s('13.4', 'Perform Traffic Filtering Between Network Segments', 13, 'Network', false, true, 'Protect', 1),
  s('13.5', 'Manage Access Control for Remote Assets', 13, 'Devices', false, true, 'Protect', 4),
  s('13.6', 'Collect Network Traffic Flow Logs', 13, 'Network', false, true, 'Detect', 1),
  s('13.7', 'Deploy a Host-Based Intrusion Prevention Solution', 13, 'Devices', false, false, 'Protect', 4),
  s('13.8', 'Deploy a Network Intrusion Prevention Solution', 13, 'Network', false, false, 'Protect', 1),
  s('13.9', 'Deploy Port-Level Access Control', 13, 'Devices', false, false, 'Protect', 4),
  s('13.10', 'Perform Application Layer Filtering', 13, 'Network', false, false, 'Protect', 1),
  s('13.11', 'Tune Security Event Alerting Thresholds', 13, 'Network', false, false, 'Detect', 1),
  // Control 14: Security Awareness and Skills Training
  s('14.1', 'Establish and Maintain a Security Awareness Program', 14, 'Documentation', true, true, 'Govern', 2),
  s('14.2', 'Train Workforce Members to Recognize Social Engineering Attacks', 14, 'Users', true, true, 'Protect', 2),
  s('14.3', 'Train Workforce Members on Authentication Best Practices', 14, 'Users', true, true, 'Protect', 2),
  s('14.4', 'Train Workforce on Data Handling Best Practices', 14, 'Users', true, true, 'Protect', 2),
  s('14.5', 'Train Workforce Members on Causes of Unintentional Data Exposure', 14, 'Users', true, true, 'Protect', 2),
  s('14.6', 'Train Workforce Members on Recognizing and Reporting Security Incidents', 14, 'Users', true, true, 'Protect', 2),
  s('14.7', 'Train Workforce on How to Identify and Report if Their Enterprise Assets are Missing Security Updates', 14, 'Users', true, true, 'Protect', 2),
  s('14.8', 'Train Workforce on the Dangers of Connecting to and Transmitting Data Over Insecure Networks', 14, 'Users', true, true, 'Protect', 2),
  s('14.9', 'Conduct Role-Specific Security Awareness and Skills Training', 14, 'Users', false, true, 'Protect', 2),
  // Control 15: Service Provider Management
  s('15.1', 'Establish and Maintain an Inventory of Service Providers', 15, 'Users', true, true, 'Identify', 2),
  s('15.2', 'Establish and Maintain a Service Provider Management Policy', 15, 'Documentation', false, true, 'Govern', 2),
  s('15.3', 'Classify Service Providers', 15, 'Users', false, true, 'Govern', 2),
  s('15.4', 'Ensure Service Provider Contracts Include Security Requirements', 15, 'Documentation', false, true, 'Govern', 2),
  s('15.5', 'Assess Service Providers', 15, 'Software', false, true, 'Identify', 2),
  s('15.6', 'Monitor Service Providers', 15, 'Software', false, false, 'Detect', 2),
  s('15.7', 'Securely Decommission Service Providers', 15, 'Software', false, false, 'Protect', 2),
  // Control 16: Application Software Security
  s('16.1', 'Establish and Maintain a Secure Application Development Process', 16, 'Documentation', false, true, 'Govern', 2),
  s('16.2', 'Establish and Maintain a Process to Accept and Address Software Vulnerabilities', 16, 'Documentation', false, true, 'Govern', 2),
  s('16.3', 'Perform Root Cause Analysis on Security Vulnerabilities', 16, 'Software', false, true, 'Detect', 2),
  s('16.4', 'Establish and Manage an Inventory of Third-Party Software Components', 16, 'Software', false, true, 'Identify', 2),
  s('16.5', 'Use Up-to-Date and Trusted Third-Party Software Components', 16, 'Software', false, true, 'Protect', 2),
  s('16.6', 'Establish and Maintain a Severity Rating System and Process for Application Vulnerabilities', 16, 'Documentation', false, true, 'Govern', 2),
  s('16.7', 'Use Standard Hardening Configuration Templates for Application Infrastructure', 16, 'Software', false, true, 'Protect', 2),
  s('16.8', 'Separate Production and Non-Production Systems', 16, 'Network', false, true, 'Protect', 1),
  s('16.9', 'Train Developers in Application Security Concepts and Secure Coding', 16, 'Users', false, true, 'Protect', 2),
  s('16.10', 'Apply Secure Design Principles in Application Architectures', 16, 'Software', false, true, 'Protect', 2),
  s('16.11', 'Leverage Vetted Modules or Services for Application Security Components', 16, 'Software', false, true, 'Protect', 2),
  s('16.12', 'Implement Code-Level Security Checks', 16, 'Software', false, false, 'Protect', 2),
  s('16.13', 'Conduct Application Penetration Testing', 16, 'Software', false, false, 'Detect', 2),
  s('16.14', 'Conduct Threat Modeling', 16, 'Software', false, false, 'Identify', 2),
  // Control 17: Incident Response Management
  s('17.1', 'Designate Personnel to Manage Incident Handling', 17, 'Users', true, true, 'Respond', 2),
  s('17.2', 'Establish and Maintain Contact Information for Reporting Security Incidents', 17, 'Documentation', true, true, 'Govern', 2),
  s('17.3', 'Establish and Maintain an Enterprise Process for Reporting Incidents', 17, 'Documentation', true, true, 'Govern', 2),
  s('17.4', 'Establish and Maintain an Incident Response Process', 17, 'Documentation', false, true, 'Govern', 2),
  s('17.5', 'Assign Key Roles and Responsibilities', 17, 'Users', false, true, 'Respond', 2),
  s('17.6', 'Define Mechanisms for Communicating During Incident Response', 17, 'Users', false, true, 'Respond', 2),
  s('17.7', 'Conduct Routine Incident Response Exercises', 17, 'Users', false, true, 'Recover', 2),
  s('17.8', 'Conduct Post-Incident Reviews', 17, 'Users', false, true, 'Recover', 2),
  s('17.9', 'Establish and Maintain Security Incident Thresholds', 17, 'Network', false, false, 'Respond', 1),
  // Control 18: Penetration Testing
  s('18.1', 'Establish and Maintain a Penetration Testing Program', 18, 'Documentation', false, true, 'Govern', 2),
  s('18.2', 'Perform Periodic External Penetration Tests', 18, 'Network', false, true, 'Detect', 1),
  s('18.3', 'Remediate Penetration Test Findings', 18, 'Network', false, true, 'Protect', 1),
  s('18.4', 'Validate Security Measures', 18, 'Network', false, false, 'Identify', 1),
  s('18.5', 'Perform Periodic Internal Penetration Tests', 18, 'Network', false, false, 'Identify', 1),
]
