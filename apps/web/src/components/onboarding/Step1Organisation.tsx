import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Organisation } from '@/types'

interface Step1OrganisationProps {
  data: Partial<Organisation>
  onChange: (data: Partial<Organisation>) => void
}

export function Step1Organisation({ data, onChange }: Step1OrganisationProps) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Organisation Details</h3>
        <p className="text-sm text-muted-foreground">Tell us about your company</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="companyName">Company Name</Label>
          <Input
            id="companyName"
            placeholder="Enter your company name"
            value={data.name ?? ''}
            onChange={(e) => onChange({ ...data, name: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label>Industry</Label>
          <Select
            value={data.industry ?? ''}
            onValueChange={(value) => onChange({ ...data, industry: value as Organisation['industry'] })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select your industry" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="finance">Financial Services</SelectItem>
              <SelectItem value="healthcare">Healthcare</SelectItem>
              <SelectItem value="technology">Technology</SelectItem>
              <SelectItem value="manufacturing">Manufacturing</SelectItem>
              <SelectItem value="government">Government</SelectItem>
              <SelectItem value="education">Education</SelectItem>
              <SelectItem value="retail">Retail</SelectItem>
              <SelectItem value="energy">Energy</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Company Size</Label>
          <Select
            value={data.size ?? ''}
            onValueChange={(value) => onChange({ ...data, size: value as Organisation['size'] })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select company size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="small">1-50 employees</SelectItem>
              <SelectItem value="medium">51-200 employees</SelectItem>
              <SelectItem value="large">201-1000 employees</SelectItem>
              <SelectItem value="enterprise">1000+ employees</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Country</Label>
          <Select
            value={data.country ?? ''}
            onValueChange={(value) => onChange({ ...data, country: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="GB">United Kingdom</SelectItem>
              <SelectItem value="US">United States</SelectItem>
              <SelectItem value="CA">Canada</SelectItem>
              <SelectItem value="AU">Australia</SelectItem>
              <SelectItem value="DE">Germany</SelectItem>
              <SelectItem value="FR">France</SelectItem>
              <SelectItem value="NL">Netherlands</SelectItem>
              <SelectItem value="IE">Ireland</SelectItem>
              <SelectItem value="SG">Singapore</SelectItem>
              <SelectItem value="JP">Japan</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
