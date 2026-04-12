import { useState, useEffect } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useOrganisation } from '@/hooks/useOrganisation'
import { useAuthStore } from '@/stores/auth'
import type { User, UserRole } from '@/types'

export default function SettingsPage() {
  const { currentOrg, members, fetchMembers } = useOrganisation()
  const user = useAuthStore((s) => s.user)
  const [orgName, setOrgName] = useState(currentOrg?.name ?? '')
  const [industry, setIndustry] = useState<string>(currentOrg?.industry ?? '')
  const [orgSize, setOrgSize] = useState<string>(currentOrg?.size ?? '')

  useEffect(() => {
    if (user?.organisationId) {
      fetchMembers(user.organisationId)
    }
  }, [user?.organisationId, fetchMembers])

  useEffect(() => {
    if (currentOrg) {
      setOrgName(currentOrg.name)
      if (currentOrg.industry) setIndustry(currentOrg.industry)
      if (currentOrg.size) setOrgSize(currentOrg.size)
    }
  }, [currentOrg])

  const [notifications, setNotifications] = useState({
    assessmentUpdates: true,
    taskAssignments: true,
    documentApprovals: true,
    weeklyDigest: false,
    aiRecommendations: true,
  })

  function toggleNotification(key: keyof typeof notifications) {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your organisation settings</p>
      </div>

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
          <TabsTrigger value="profile">Company Profile</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Organisation Details</CardTitle>
              <CardDescription>Basic information about your organisation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="orgName">Organisation Name</Label>
                <Input
                  id="orgName"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Industry</Label>
                  <Select value={industry} onValueChange={setIndustry}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="technology">Technology</SelectItem>
                      <SelectItem value="finance">Financial Services</SelectItem>
                      <SelectItem value="healthcare">Healthcare</SelectItem>
                      <SelectItem value="education">Education</SelectItem>
                      <SelectItem value="government">Government</SelectItem>
                      <SelectItem value="retail">Retail</SelectItem>
                      <SelectItem value="manufacturing">Manufacturing</SelectItem>
                      <SelectItem value="energy">Energy</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Company Size</Label>
                  <Select value={orgSize} onValueChange={setOrgSize}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">1-50 employees</SelectItem>
                      <SelectItem value="medium">51-200 employees</SelectItem>
                      <SelectItem value="large">201-1000 employees</SelectItem>
                      <SelectItem value="enterprise">1000+ employees</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end">
                <Button>Save Changes</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Team Members</CardTitle>
                  <CardDescription>Manage who has access to your organisation</CardDescription>
                </div>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Invite Member
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No team members found. Invite colleagues to collaborate on compliance.
                </p>
              ) : (
                <div className="space-y-4">
                  {members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-xs">
                            {member.name.split(' ').map((n: string) => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="capitalize text-xs">
                          {member.role}
                        </Badge>
                        {member.role !== 'owner' && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="profile" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Technology Stack</CardTitle>
              <CardDescription>Your current technology stack used for contextual recommendations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Identity Provider</p>
                  <p className="text-sm font-medium">{currentOrg?.technologyStack?.identityProvider ?? 'Not configured'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Endpoint Protection</p>
                  <p className="text-sm font-medium">{currentOrg?.technologyStack?.endpointProtection ?? 'Not configured'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Email Security</p>
                  <p className="text-sm font-medium">{currentOrg?.technologyStack?.emailSecurity ?? 'Not configured'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">SIEM</p>
                  <p className="text-sm font-medium">{currentOrg?.technologyStack?.siem ?? 'Not configured'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Cloud Providers</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {(currentOrg?.technologyStack?.cloudProviders ?? []).map((cp) => (
                      <Badge key={cp} variant="secondary" className="text-xs">{cp}</Badge>
                    ))}
                    {(!currentOrg?.technologyStack?.cloudProviders?.length) && (
                      <p className="text-sm font-medium">Not configured</p>
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">MFA</p>
                  <p className="text-sm font-medium">{currentOrg?.technologyStack?.mfa ?? 'Not configured'}</p>
                </div>
              </div>
              <Separator className="my-6" />
              <div className="flex justify-end">
                <Button variant="outline">Update Tech Stack</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Control which notifications you receive</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'assessmentUpdates' as const, label: 'Assessment Updates', desc: 'Get notified when safeguard statuses change' },
                { key: 'taskAssignments' as const, label: 'Task Assignments', desc: 'Get notified when tasks are assigned to you' },
                { key: 'documentApprovals' as const, label: 'Document Approvals', desc: 'Get notified when documents need review or are approved' },
                { key: 'weeklyDigest' as const, label: 'Weekly Digest', desc: 'Receive a weekly summary of compliance progress' },
                { key: 'aiRecommendations' as const, label: 'AI Recommendations', desc: 'Get notified when new AI recommendations are available' },
              ].map((pref) => (
                <div key={pref.key} className="flex items-start justify-between py-2">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">{pref.label}</p>
                    <p className="text-xs text-muted-foreground">{pref.desc}</p>
                  </div>
                  <Checkbox
                    checked={notifications[pref.key]}
                    onCheckedChange={() => toggleNotification(pref.key)}
                  />
                </div>
              ))}
              <Separator />
              <div className="flex justify-end">
                <Button>Save Preferences</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
