import { useState } from 'react'
import { Search, ChevronDown, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { ImplementationGroup } from '@/types'

interface Safeguard {
  id: string
  title: string
  ig: ImplementationGroup
  assetType: string
  securityFunction: string
}

interface Control {
  id: number
  title: string
  safeguards: Safeguard[]
}

const CIS_CONTROLS: Control[] = [
  {
    id: 1, title: 'Inventory and Control of Enterprise Assets',
    safeguards: [
      { id: '1.1', title: 'Establish and Maintain Detailed Enterprise Asset Inventory', ig: 'IG1', assetType: 'Devices', securityFunction: 'Identify' },
      { id: '1.2', title: 'Address Unauthorized Assets', ig: 'IG1', assetType: 'Devices', securityFunction: 'Respond' },
      { id: '1.3', title: 'Utilize an Active Discovery Tool', ig: 'IG2', assetType: 'Devices', securityFunction: 'Detect' },
      { id: '1.4', title: 'Use Dynamic Host Configuration Protocol (DHCP) Logging', ig: 'IG2', assetType: 'Devices', securityFunction: 'Identify' },
      { id: '1.5', title: 'Use a Passive Asset Discovery Tool', ig: 'IG3', assetType: 'Devices', securityFunction: 'Detect' },
    ],
  },
  {
    id: 2, title: 'Inventory and Control of Software Assets',
    safeguards: [
      { id: '2.1', title: 'Establish and Maintain a Software Inventory', ig: 'IG1', assetType: 'Applications', securityFunction: 'Identify' },
      { id: '2.2', title: 'Ensure Authorized Software is Currently Supported', ig: 'IG1', assetType: 'Applications', securityFunction: 'Identify' },
      { id: '2.3', title: 'Address Unauthorized Software', ig: 'IG1', assetType: 'Applications', securityFunction: 'Respond' },
      { id: '2.4', title: 'Utilize Automated Software Inventory Tools', ig: 'IG2', assetType: 'Applications', securityFunction: 'Identify' },
      { id: '2.5', title: 'Allowlist Authorized Software', ig: 'IG2', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '2.6', title: 'Allowlist Authorized Libraries', ig: 'IG2', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '2.7', title: 'Allowlist Authorized Scripts', ig: 'IG3', assetType: 'Applications', securityFunction: 'Protect' },
    ],
  },
  {
    id: 3, title: 'Data Protection',
    safeguards: [
      { id: '3.1', title: 'Establish and Maintain a Data Management Process', ig: 'IG1', assetType: 'Data', securityFunction: 'Identify' },
      { id: '3.2', title: 'Establish and Maintain a Data Inventory', ig: 'IG1', assetType: 'Data', securityFunction: 'Identify' },
      { id: '3.3', title: 'Configure Data Access Control Lists', ig: 'IG1', assetType: 'Data', securityFunction: 'Protect' },
      { id: '3.4', title: 'Enforce Data Retention', ig: 'IG1', assetType: 'Data', securityFunction: 'Protect' },
      { id: '3.5', title: 'Securely Dispose of Data', ig: 'IG1', assetType: 'Data', securityFunction: 'Protect' },
      { id: '3.6', title: 'Encrypt Data on End-User Devices', ig: 'IG1', assetType: 'Data', securityFunction: 'Protect' },
    ],
  },
  {
    id: 4, title: 'Secure Configuration of Enterprise Assets and Software',
    safeguards: [
      { id: '4.1', title: 'Establish and Maintain a Secure Configuration Process', ig: 'IG1', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '4.2', title: 'Establish and Maintain a Secure Configuration Process for Network Infrastructure', ig: 'IG1', assetType: 'Network', securityFunction: 'Protect' },
      { id: '4.3', title: 'Configure Automatic Session Locking on Enterprise Assets', ig: 'IG1', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '4.4', title: 'Implement and Manage a Firewall on Servers', ig: 'IG1', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '4.5', title: 'Implement and Manage a Firewall on End-User Devices', ig: 'IG1', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '4.6', title: 'Securely Manage Enterprise Assets and Software', ig: 'IG1', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '4.7', title: 'Manage Default Accounts on Enterprise Assets and Software', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
    ],
  },
  {
    id: 5, title: 'Account Management',
    safeguards: [
      { id: '5.1', title: 'Establish and Maintain an Inventory of Accounts', ig: 'IG1', assetType: 'Users', securityFunction: 'Identify' },
      { id: '5.2', title: 'Use Unique Passwords', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '5.3', title: 'Disable Dormant Accounts', ig: 'IG1', assetType: 'Users', securityFunction: 'Respond' },
      { id: '5.4', title: 'Restrict Administrator Privileges to Dedicated Administrator Accounts', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '5.5', title: 'Establish and Maintain an Inventory of Service Accounts', ig: 'IG2', assetType: 'Users', securityFunction: 'Identify' },
    ],
  },
  {
    id: 6, title: 'Access Control Management',
    safeguards: [
      { id: '6.1', title: 'Establish an Access Granting Process', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '6.2', title: 'Establish an Access Revoking Process', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '6.3', title: 'Require MFA for Externally-Exposed Applications', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '6.4', title: 'Require MFA for Remote Network Access', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '6.5', title: 'Require MFA for Administrative Access', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
    ],
  },
  {
    id: 7, title: 'Continuous Vulnerability Management',
    safeguards: [
      { id: '7.1', title: 'Establish and Maintain a Vulnerability Management Process', ig: 'IG1', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '7.2', title: 'Establish and Maintain a Remediation Process', ig: 'IG1', assetType: 'Applications', securityFunction: 'Respond' },
      { id: '7.3', title: 'Perform Automated Operating System Patch Management', ig: 'IG1', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '7.4', title: 'Perform Automated Application Patch Management', ig: 'IG1', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '7.5', title: 'Perform Automated Vulnerability Scans of Internal Enterprise Assets', ig: 'IG2', assetType: 'Devices', securityFunction: 'Detect' },
      { id: '7.6', title: 'Perform Automated Vulnerability Scans of Externally-Exposed Enterprise Assets', ig: 'IG2', assetType: 'Devices', securityFunction: 'Detect' },
      { id: '7.7', title: 'Remediate Detected Vulnerabilities', ig: 'IG2', assetType: 'Applications', securityFunction: 'Respond' },
    ],
  },
  {
    id: 8, title: 'Audit Log Management',
    safeguards: [
      { id: '8.1', title: 'Establish and Maintain an Audit Log Management Process', ig: 'IG1', assetType: 'Network', securityFunction: 'Protect' },
      { id: '8.2', title: 'Collect Audit Logs', ig: 'IG1', assetType: 'Network', securityFunction: 'Detect' },
      { id: '8.3', title: 'Ensure Adequate Audit Log Storage', ig: 'IG1', assetType: 'Network', securityFunction: 'Protect' },
      { id: '8.5', title: 'Collect Detailed Audit Logs', ig: 'IG2', assetType: 'Network', securityFunction: 'Detect' },
    ],
  },
  {
    id: 9, title: 'Email and Web Browser Protections',
    safeguards: [
      { id: '9.1', title: 'Ensure Use of Only Fully Supported Browsers and Email Clients', ig: 'IG1', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '9.2', title: 'Use DNS Filtering Services', ig: 'IG1', assetType: 'Network', securityFunction: 'Protect' },
      { id: '9.3', title: 'Maintain and Enforce Network-Based URL Filters', ig: 'IG2', assetType: 'Network', securityFunction: 'Protect' },
      { id: '9.4', title: 'Restrict Unnecessary or Unauthorized Browser and Email Client Extensions', ig: 'IG2', assetType: 'Applications', securityFunction: 'Protect' },
    ],
  },
  {
    id: 10, title: 'Malware Defenses',
    safeguards: [
      { id: '10.1', title: 'Deploy and Maintain Anti-Malware Software', ig: 'IG1', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '10.2', title: 'Configure Automatic Anti-Malware Signature Updates', ig: 'IG1', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '10.3', title: 'Disable Autorun and Autoplay for Removable Media', ig: 'IG1', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '10.4', title: 'Configure Automatic Anti-Malware Scanning of Removable Media', ig: 'IG2', assetType: 'Devices', securityFunction: 'Detect' },
    ],
  },
  {
    id: 11, title: 'Data Recovery',
    safeguards: [
      { id: '11.1', title: 'Establish and Maintain a Data Recovery Process', ig: 'IG1', assetType: 'Data', securityFunction: 'Recover' },
      { id: '11.2', title: 'Perform Automated Backups', ig: 'IG1', assetType: 'Data', securityFunction: 'Recover' },
      { id: '11.3', title: 'Protect Recovery Data', ig: 'IG1', assetType: 'Data', securityFunction: 'Protect' },
      { id: '11.4', title: 'Establish and Maintain an Isolated Instance of Recovery Data', ig: 'IG1', assetType: 'Data', securityFunction: 'Recover' },
    ],
  },
  {
    id: 12, title: 'Network Infrastructure Management',
    safeguards: [
      { id: '12.1', title: 'Ensure Network Infrastructure is Up-to-Date', ig: 'IG1', assetType: 'Network', securityFunction: 'Protect' },
      { id: '12.2', title: 'Establish and Maintain a Secure Network Architecture', ig: 'IG2', assetType: 'Network', securityFunction: 'Protect' },
      { id: '12.3', title: 'Securely Manage Network Infrastructure', ig: 'IG2', assetType: 'Network', securityFunction: 'Protect' },
      { id: '12.4', title: 'Establish and Maintain Architecture Diagram(s)', ig: 'IG2', assetType: 'Network', securityFunction: 'Identify' },
    ],
  },
  {
    id: 13, title: 'Network Monitoring and Defense',
    safeguards: [
      { id: '13.1', title: 'Centralize Security Event Alerting', ig: 'IG2', assetType: 'Network', securityFunction: 'Detect' },
      { id: '13.2', title: 'Deploy a Host-Based Intrusion Detection Solution', ig: 'IG2', assetType: 'Devices', securityFunction: 'Detect' },
      { id: '13.3', title: 'Deploy a Network Intrusion Detection Solution', ig: 'IG2', assetType: 'Network', securityFunction: 'Detect' },
      { id: '13.4', title: 'Perform Traffic Filtering Between Network Segments', ig: 'IG2', assetType: 'Network', securityFunction: 'Protect' },
      { id: '13.5', title: 'Manage Access Control for Remote Assets', ig: 'IG2', assetType: 'Devices', securityFunction: 'Protect' },
      { id: '13.6', title: 'Collect Network Traffic Flow Logs', ig: 'IG2', assetType: 'Network', securityFunction: 'Detect' },
    ],
  },
  {
    id: 14, title: 'Security Awareness and Skills Training',
    safeguards: [
      { id: '14.1', title: 'Establish and Maintain a Security Awareness Program', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.2', title: 'Train Workforce Members to Recognize Social Engineering Attacks', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.3', title: 'Train Workforce Members on Authentication Best Practices', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.4', title: 'Train Workforce on Data Handling Best Practices', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.5', title: 'Train Workforce Members on Causes of Unintentional Data Exposure', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.6', title: 'Train Workforce Members on Recognizing and Reporting Security Incidents', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.7', title: 'Train Workforce on How to Identify and Report if Their Assets are Missing Security Updates', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.8', title: 'Train Workforce on the Dangers of Connecting to and Transmitting Data Over Insecure Networks', ig: 'IG1', assetType: 'Users', securityFunction: 'Protect' },
      { id: '14.9', title: 'Conduct Role-Specific Security Awareness and Skills Training', ig: 'IG2', assetType: 'Users', securityFunction: 'Protect' },
    ],
  },
  {
    id: 15, title: 'Service Provider Management',
    safeguards: [
      { id: '15.1', title: 'Establish and Maintain an Inventory of Service Providers', ig: 'IG1', assetType: 'Data', securityFunction: 'Identify' },
      { id: '15.2', title: 'Establish and Maintain a Service Provider Management Policy', ig: 'IG2', assetType: 'Data', securityFunction: 'Identify' },
      { id: '15.3', title: 'Classify Service Providers', ig: 'IG2', assetType: 'Data', securityFunction: 'Identify' },
      { id: '15.4', title: 'Ensure Service Provider Contracts Include Security Requirements', ig: 'IG2', assetType: 'Data', securityFunction: 'Protect' },
    ],
  },
  {
    id: 16, title: 'Application Software Security',
    safeguards: [
      { id: '16.1', title: 'Establish and Maintain a Secure Application Development Process', ig: 'IG2', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '16.2', title: 'Establish and Maintain a Process to Accept and Address Software Vulnerabilities', ig: 'IG2', assetType: 'Applications', securityFunction: 'Protect' },
      { id: '16.3', title: 'Perform Root Cause Analysis on Security Vulnerabilities', ig: 'IG2', assetType: 'Applications', securityFunction: 'Respond' },
      { id: '16.4', title: 'Establish and Manage an Inventory of Third-Party Software Components', ig: 'IG2', assetType: 'Applications', securityFunction: 'Identify' },
      { id: '16.5', title: 'Use Up-to-Date and Trusted Third-Party Software Components', ig: 'IG2', assetType: 'Applications', securityFunction: 'Protect' },
    ],
  },
  {
    id: 17, title: 'Incident Response Management',
    safeguards: [
      { id: '17.1', title: 'Designate Personnel to Manage Incident Handling', ig: 'IG1', assetType: 'Users', securityFunction: 'Respond' },
      { id: '17.2', title: 'Establish and Maintain Contact Information for Reporting Security Incidents', ig: 'IG1', assetType: 'Users', securityFunction: 'Respond' },
      { id: '17.3', title: 'Establish and Maintain an Enterprise Process for Reporting Incidents', ig: 'IG1', assetType: 'Users', securityFunction: 'Respond' },
      { id: '17.4', title: 'Establish and Maintain an Incident Response Process', ig: 'IG2', assetType: 'Users', securityFunction: 'Respond' },
      { id: '17.5', title: 'Assign Key Roles and Responsibilities', ig: 'IG2', assetType: 'Users', securityFunction: 'Respond' },
      { id: '17.6', title: 'Define Mechanisms for Communicating During Incident Response', ig: 'IG2', assetType: 'Users', securityFunction: 'Respond' },
      { id: '17.7', title: 'Conduct Routine Incident Response Exercises', ig: 'IG2', assetType: 'Users', securityFunction: 'Respond' },
    ],
  },
  {
    id: 18, title: 'Penetration Testing',
    safeguards: [
      { id: '18.1', title: 'Establish and Maintain a Penetration Testing Program', ig: 'IG2', assetType: 'Network', securityFunction: 'Identify' },
      { id: '18.2', title: 'Perform Periodic External Penetration Tests', ig: 'IG2', assetType: 'Network', securityFunction: 'Identify' },
      { id: '18.3', title: 'Remediate Penetration Test Findings', ig: 'IG2', assetType: 'Network', securityFunction: 'Respond' },
      { id: '18.4', title: 'Validate Security Measures', ig: 'IG3', assetType: 'Network', securityFunction: 'Protect' },
      { id: '18.5', title: 'Perform Periodic Internal Penetration Tests', ig: 'IG3', assetType: 'Network', securityFunction: 'Identify' },
    ],
  },
]

const igOrder: Record<ImplementationGroup, number> = { IG1: 1, IG2: 2, IG3: 3 }

function getIGBadgeVariant(ig: ImplementationGroup): 'default' | 'secondary' | 'outline' {
  if (ig === 'IG1') return 'default'
  if (ig === 'IG2') return 'secondary'
  return 'outline'
}

const sfColors: Record<string, string> = {
  Identify: 'bg-blue-100 text-blue-700',
  Protect: 'bg-green-100 text-green-700',
  Detect: 'bg-yellow-100 text-yellow-700',
  Respond: 'bg-orange-100 text-orange-700',
  Recover: 'bg-purple-100 text-purple-700',
}

export default function ReferencePage() {
  const [search, setSearch] = useState('')
  const [igFilter, setIgFilter] = useState<'all' | ImplementationGroup>('all')
  const [expandedControls, setExpandedControls] = useState<Set<number>>(new Set())

  function toggleControl(id: number) {
    setExpandedControls((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const filteredControls = CIS_CONTROLS.map((control) => {
    const filteredSafeguards = control.safeguards.filter((sg) => {
      if (igFilter !== 'all' && igOrder[sg.ig] > igOrder[igFilter]) return false
      if (search) {
        const q = search.toLowerCase()
        return (
          sg.id.toLowerCase().includes(q) ||
          sg.title.toLowerCase().includes(q) ||
          control.title.toLowerCase().includes(q)
        )
      }
      return true
    })
    return { ...control, safeguards: filteredSafeguards }
  }).filter((c) => c.safeguards.length > 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">CIS Controls Reference Library</h1>
        <p className="text-muted-foreground">CIS Controls v8.1 - 18 Controls and their Safeguards</p>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[250px] max-w-lg">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search controls and safeguards..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1">
          {(['all', 'IG1', 'IG2', 'IG3'] as const).map((ig) => (
            <Button
              key={ig}
              variant={igFilter === ig ? 'default' : 'outline'}
              size="sm"
              onClick={() => setIgFilter(ig)}
            >
              {ig === 'all' ? 'All IGs' : ig}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {filteredControls.map((control) => {
          const isExpanded = expandedControls.has(control.id)

          return (
            <Card key={control.id}>
              <button
                className="w-full flex items-center gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
                onClick={() => toggleControl(control.id)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span className="font-mono text-sm font-bold text-primary w-6 shrink-0">
                  {control.id}
                </span>
                <span className="font-semibold text-sm flex-1">{control.title}</span>
                <Badge variant="secondary" className="text-xs shrink-0">
                  {control.safeguards.length} safeguards
                </Badge>
              </button>

              {isExpanded && (
                <CardContent className="pt-0 pb-4">
                  <div className="space-y-2 ml-11">
                    {control.safeguards.map((sg) => (
                      <div
                        key={sg.id}
                        className="flex items-start gap-3 p-3 rounded-md border bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <span className="font-mono text-xs font-bold text-primary shrink-0 w-8 pt-0.5">
                          {sg.id}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{sg.title}</p>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <Badge variant={getIGBadgeVariant(sg.ig)} className="text-xs">
                              {sg.ig}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {sg.assetType}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn('text-xs', sfColors[sg.securityFunction])}
                            >
                              {sg.securityFunction}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
