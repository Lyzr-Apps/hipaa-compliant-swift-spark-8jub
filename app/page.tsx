'use client'

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { callAIAgent, extractText } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  Home,
  FileText,
  Users,
  Calendar,
  Shield,
  Bell,
  User,
  TrendingUp,
  Loader2,
  Send,
  Plus,
  Search,
  Check,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Mail,
  Activity,
  Eye,
  Lock,
  Database,
  Download,
  RefreshCw,
  X,
  MessageSquare,
  CheckCircle2,
  XCircle
} from 'lucide-react'

// ==================== TYPES ====================

interface IntakeRecord {
  id: string
  patient_name: string
  date: string
  status: 'complete' | 'incomplete' | 'flagged'
  intake_summary: string
  missing_fields: string
  compliance_notes: string
  next_steps: string
  completeness: number
}

interface Lead {
  id: string
  name: string
  email: string
  phone: string
  specialty_interest: 'chiropractic' | 'plastic_surgery' | 'general_medicine' | 'other'
  inquiry_source: string
  notes: string
  days_since_inquiry: number
  engagement_score: 'hot' | 'warm' | 'cold'
  status: 'new' | 'contacted' | 'nurturing' | 'converted' | 'lost'
  created_at: string
}

interface Appointment {
  id: string
  patient_name: string
  date: string
  time: string
  type: string
  status: 'confirmed' | 'pending' | 'cancelled'
  provider: string
  email_sent: boolean
}

interface AuditLog {
  id: string
  timestamp: string
  user: string
  action_type: string
  record_affected: string
  data_category: 'PHI' | 'Scheduling' | 'Communication'
  status: 'success' | 'error'
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

interface StatusMessage {
  type: 'success' | 'error' | 'loading'
  text: string
}

// ==================== CONSTANTS ====================

const PATIENT_INTAKE_AGENT_ID = '69a02f9d63ea1b2a091a1cf0'
const LEAD_NURTURE_AGENT_ID = '69a02f9e63ea1b2a091a1cf2'
const APPOINTMENT_MANAGER_AGENT_ID = '69a02f9ea9b1c4f41f5f8772'

// ==================== SAMPLE DATA ====================

const sampleLeads: Lead[] = [
  { id: 'l1', name: 'Sarah Johnson', email: 'sarah.j@email.com', phone: '(555) 234-5678', specialty_interest: 'chiropractic', inquiry_source: 'Website Form', notes: 'Chronic lower back pain, interested in non-surgical treatment options', days_since_inquiry: 3, engagement_score: 'warm', status: 'contacted', created_at: '2026-02-23' },
  { id: 'l2', name: 'Michael Chen', email: 'mchen@email.com', phone: '(555) 345-6789', specialty_interest: 'plastic_surgery', inquiry_source: 'Google Ads', notes: 'Rhinoplasty consultation, researching providers in the area', days_since_inquiry: 1, engagement_score: 'hot', status: 'new', created_at: '2026-02-25' },
  { id: 'l3', name: 'Emily Davis', email: 'emily.d@email.com', phone: '(555) 456-7890', specialty_interest: 'general_medicine', inquiry_source: 'Referral', notes: 'New patient looking for a primary care physician, recently relocated', days_since_inquiry: 12, engagement_score: 'cold', status: 'nurturing', created_at: '2026-02-14' },
  { id: 'l4', name: 'Robert Wilson', email: 'rwilson@email.com', phone: '(555) 567-8901', specialty_interest: 'chiropractic', inquiry_source: 'Insurance Directory', notes: 'Sports injury rehabilitation, former athlete, seeking long-term care plan', days_since_inquiry: 5, engagement_score: 'warm', status: 'contacted', created_at: '2026-02-21' },
  { id: 'l5', name: 'Jessica Martinez', email: 'jmartinez@email.com', phone: '(555) 678-9012', specialty_interest: 'plastic_surgery', inquiry_source: 'Social Media', notes: 'Mommy makeover package, multiple procedures, high-value patient', days_since_inquiry: 2, engagement_score: 'hot', status: 'new', created_at: '2026-02-24' },
]

const sampleAppointments: Appointment[] = [
  { id: 'a1', patient_name: 'James Thompson', date: '2026-02-26', time: '09:00 AM', type: 'General Checkup', status: 'confirmed', provider: 'Dr. Williams', email_sent: true },
  { id: 'a2', patient_name: 'Lisa Park', date: '2026-02-26', time: '10:30 AM', type: 'Chiropractic', status: 'pending', provider: 'Dr. Garcia', email_sent: false },
  { id: 'a3', patient_name: 'David Brown', date: '2026-02-26', time: '02:00 PM', type: 'Follow-up', status: 'confirmed', provider: 'Dr. Williams', email_sent: true },
  { id: 'a4', patient_name: 'Maria Gonzalez', date: '2026-02-27', time: '11:00 AM', type: 'Initial Assessment', status: 'pending', provider: 'Dr. Patel', email_sent: false },
]

// ==================== HELPERS ====================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function generateId() {
  return Math.random().toString(36).substring(2, 11)
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'complete': case 'confirmed': case 'success': return 'bg-green-100 text-green-800 border-green-200'
    case 'incomplete': case 'pending': return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'flagged': case 'cancelled': case 'error': return 'bg-red-100 text-red-800 border-red-200'
    default: return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

function getEngagementColor(score: string): string {
  switch (score) {
    case 'hot': return 'bg-red-100 text-red-800 border-red-200'
    case 'warm': return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'cold': return 'bg-blue-100 text-blue-800 border-blue-200'
    default: return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

function getSpecialtyLabel(s: string): string {
  switch (s) {
    case 'chiropractic': return 'Chiropractic'
    case 'plastic_surgery': return 'Plastic Surgery'
    case 'general_medicine': return 'General Medicine'
    default: return 'Other'
  }
}

function getTypeColor(type: string): string {
  switch (type) {
    case 'General Checkup': return 'border-l-blue-500'
    case 'Chiropractic': return 'border-l-green-500'
    case 'Plastic Surgery Consultation': return 'border-l-purple-500'
    case 'Follow-up': return 'border-l-amber-500'
    case 'Initial Assessment': return 'border-l-teal-500'
    default: return 'border-l-gray-500'
  }
}

// ==================== ERROR BOUNDARY ====================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== SUB-COMPONENTS ====================

function StatusIndicator({ message }: { message: StatusMessage | null }) {
  if (!message) return null
  return (
    <div className={cn('flex items-center gap-2 text-sm px-3 py-2 rounded-md', message.type === 'success' && 'bg-green-50 text-green-700', message.type === 'error' && 'bg-red-50 text-red-700', message.type === 'loading' && 'bg-amber-50 text-amber-700')}>
      {message.type === 'success' && <Check className="h-4 w-4 flex-shrink-0" />}
      {message.type === 'error' && <AlertCircle className="h-4 w-4 flex-shrink-0" />}
      {message.type === 'loading' && <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />}
      <span>{message.text}</span>
    </div>
  )
}

function AgentStatusCard({ agents, activeAgentId }: { agents: { id: string; name: string; purpose: string }[]; activeAgentId: string | null }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs font-semibold flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-primary" />
          AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0 space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2 text-[11px]">
            <div className={cn('h-2 w-2 rounded-full flex-shrink-0', activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
            <div className="min-w-0">
              <span className="font-medium">{agent.name}</span>
              <span className="text-muted-foreground"> - {agent.purpose}</span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// ==================== DASHBOARD SCREEN ====================

function DashboardScreen({
  intakeRecords,
  leads,
  appointments,
  auditLogs,
  onNavigate,
  sampleDataOn,
}: {
  intakeRecords: IntakeRecord[]
  leads: Lead[]
  appointments: Appointment[]
  auditLogs: AuditLog[]
  onNavigate: (screen: string) => void
  sampleDataOn: boolean
}) {
  const todayAppointments = appointments.filter((a) => a.date === '2026-02-26')
  const pendingIntakes = intakeRecords.filter((r) => r.status === 'incomplete' || r.status === 'flagged')
  const activeLeads = leads.filter((l) => l.status !== 'converted' && l.status !== 'lost')
  const convertedLeads = leads.filter((l) => l.status === 'converted')

  const metrics = [
    { label: "Today's Appointments", value: todayAppointments.length, icon: Calendar, trend: sampleDataOn ? '+2 from yesterday' : '' },
    { label: 'Pending Intakes', value: pendingIntakes.length, icon: FileText, trend: sampleDataOn ? '3 awaiting review' : '' },
    { label: 'Active Leads', value: activeLeads.length, icon: Users, trend: sampleDataOn ? '+5 this week' : '' },
    { label: 'Weekly Conversions', value: convertedLeads.length, icon: TrendingUp, trend: sampleDataOn ? '12% conversion rate' : '' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground text-sm mt-1">Overview of your healthcare practice operations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m, i) => (
          <Card key={i} className="border-border/50 hover:shadow-md transition-shadow">
            <CardContent className="pt-5 pb-4 px-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{m.label}</p>
                  <p className="text-3xl font-bold mt-1">{m.value}</p>
                  {m.trend && <p className="text-xs text-muted-foreground mt-1">{m.trend}</p>}
                </div>
                <div className="p-2 bg-primary/10 rounded-lg">
                  <m.icon className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Upcoming Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No appointments scheduled for today</p>
            ) : (
              <div className="space-y-3">
                {todayAppointments.map((apt) => (
                  <div key={apt.id} className={cn('flex items-center gap-3 p-3 rounded-lg bg-background border-l-4', getTypeColor(apt.type))}>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{apt.patient_name}</p>
                      <p className="text-xs text-muted-foreground">{apt.time} - {apt.type}</p>
                    </div>
                    <Badge className={cn('text-[10px]', getStatusColor(apt.status))} variant="outline">{apt.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Recent Lead Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {leads.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No lead activity yet</p>
            ) : (
              <div className="space-y-3">
                {leads.slice(0, 4).map((lead) => (
                  <div key={lead.id} className="flex items-center gap-3 p-3 rounded-lg bg-background">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{lead.name}</p>
                      <p className="text-xs text-muted-foreground">{lead.inquiry_source} - {lead.days_since_inquiry}d ago</p>
                    </div>
                    <Badge className={cn('text-[10px]', getEngagementColor(lead.engagement_score))} variant="outline">{lead.engagement_score}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50 bg-green-50/50">
        <CardContent className="py-4 px-5">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-green-600" />
            <div>
              <p className="font-medium text-sm text-green-800">Compliance Status: All Systems Operational</p>
              <p className="text-xs text-green-600">HIPAA compliant - Last audit: Feb 26, 2026</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => onNavigate('intake')} className="gap-2">
          <FileText className="h-4 w-4" />
          New Intake
        </Button>
        <Button onClick={() => onNavigate('leads')} variant="outline" className="gap-2">
          <Users className="h-4 w-4" />
          Add Lead
        </Button>
        <Button onClick={() => onNavigate('appointments')} variant="outline" className="gap-2">
          <Calendar className="h-4 w-4" />
          Schedule Appointment
        </Button>
      </div>
    </div>
  )
}

// ==================== PATIENT INTAKE SCREEN ====================

function IntakeScreen({
  intakeRecords,
  setIntakeRecords,
  addAuditLog,
  setActiveAgentId,
}: {
  intakeRecords: IntakeRecord[]
  setIntakeRecords: React.Dispatch<React.SetStateAction<IntakeRecord[]>>
  addAuditLog: (action: string, record: string, category: AuditLog['data_category']) => void
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
}) {
  const [selectedRecord, setSelectedRecord] = useState<IntakeRecord | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState<StatusMessage | null>(null)
  const [searchFilter, setSearchFilter] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')
  const [showEmailInput, setShowEmailInput] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const filteredRecords = intakeRecords.filter((r) =>
    r.patient_name.toLowerCase().includes(searchFilter.toLowerCase())
  )

  const handleSendMessage = useCallback(async () => {
    if (!chatInput.trim() || loading) return
    const userMsg: ChatMessage = { id: generateId(), role: 'user', content: chatInput.trim(), timestamp: new Date().toLocaleTimeString() }
    setChatMessages((prev) => [...prev, userMsg])
    const messageText = chatInput.trim()
    setChatInput('')
    setLoading(true)
    setStatusMsg({ type: 'loading', text: 'Processing intake information...' })
    setActiveAgentId(PATIENT_INTAKE_AGENT_ID)

    try {
      const result = await callAIAgent(messageText, PATIENT_INTAKE_AGENT_ID)
      if (result.success && result?.response?.status === 'success') {
        const data = result.response.result
        const intakeSummary = data?.intake_summary ?? ''
        const patientName = data?.patient_name ?? 'Unknown Patient'
        const intakeStatus = (data?.status ?? 'incomplete') as IntakeRecord['status']
        const missingFields = data?.missing_fields ?? 'none'
        const complianceNotes = data?.compliance_notes ?? ''
        const nextSteps = data?.next_steps ?? ''

        const responseText = [
          patientName !== 'Unknown Patient' ? `**Patient:** ${patientName}` : '',
          `**Status:** ${intakeStatus}`,
          intakeSummary ? `\n${intakeSummary}` : '',
          missingFields && missingFields !== 'none' ? `\n**Missing Fields:** ${missingFields}` : '',
          complianceNotes ? `\n**Compliance:** ${complianceNotes}` : '',
          nextSteps ? `\n**Next Steps:** ${nextSteps}` : '',
        ].filter(Boolean).join('\n')

        const assistantMsg: ChatMessage = { id: generateId(), role: 'assistant', content: responseText, timestamp: new Date().toLocaleTimeString() }
        setChatMessages((prev) => [...prev, assistantMsg])

        const completeness = intakeStatus === 'complete' ? 100 : intakeStatus === 'flagged' ? 60 : 40

        const newRecord: IntakeRecord = {
          id: generateId(),
          patient_name: patientName,
          date: new Date().toLocaleDateString(),
          status: intakeStatus,
          intake_summary: intakeSummary,
          missing_fields: missingFields,
          compliance_notes: complianceNotes,
          next_steps: nextSteps,
          completeness,
        }

        setIntakeRecords((prev) => {
          const existing = prev.findIndex((r) => r.patient_name === patientName)
          if (existing >= 0) {
            const updated = [...prev]
            updated[existing] = newRecord
            return updated
          }
          return [...prev, newRecord]
        })
        setSelectedRecord(newRecord)
        addAuditLog('Patient Intake Processed', patientName, 'PHI')
        setStatusMsg({ type: 'success', text: `Intake ${intakeStatus} for ${patientName}` })
        if (intakeStatus === 'complete') setShowEmailInput(true)
      } else {
        const fallbackText = extractText(result.response) || result?.error || 'Unable to process intake'
        const assistantMsg: ChatMessage = { id: generateId(), role: 'assistant', content: fallbackText, timestamp: new Date().toLocaleTimeString() }
        setChatMessages((prev) => [...prev, assistantMsg])
        setStatusMsg({ type: 'error', text: fallbackText })
      }
    } catch (err) {
      setStatusMsg({ type: 'error', text: 'Failed to connect to agent' })
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [chatInput, loading, setIntakeRecords, addAuditLog, setActiveAgentId])

  const handleSendConfirmation = useCallback(async () => {
    if (!confirmEmail.trim() || !selectedRecord) return
    setLoading(true)
    setStatusMsg({ type: 'loading', text: 'Sending confirmation email...' })
    setActiveAgentId(PATIENT_INTAKE_AGENT_ID)
    try {
      const msg = `Send confirmation email to ${confirmEmail} for patient ${selectedRecord.patient_name}. Intake summary: ${selectedRecord.intake_summary}`
      const result = await callAIAgent(msg, PATIENT_INTAKE_AGENT_ID)
      if (result.success) {
        setStatusMsg({ type: 'success', text: `Confirmation email sent to ${confirmEmail}` })
        addAuditLog('Confirmation Email Sent', selectedRecord.patient_name, 'Communication')
        setShowEmailInput(false)
        setConfirmEmail('')
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to send confirmation email' })
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to send email' })
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [confirmEmail, selectedRecord, addAuditLog, setActiveAgentId])

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Patient Intake</h2>
        <p className="text-muted-foreground text-sm mt-1">Process and manage patient intake records with AI assistance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4" style={{ height: 'calc(100vh - 13rem)' }}>
        <div className="lg:col-span-2 flex flex-col">
          <Card className="flex-1 flex flex-col border-border/50 overflow-hidden">
            <CardHeader className="pb-2 pt-4 px-4 flex-shrink-0">
              <CardTitle className="text-sm font-semibold">Intake Records</CardTitle>
              <div className="relative mt-2">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search patients..." className="pl-9 h-9 text-sm" value={searchFilter} onChange={(e) => setSearchFilter(e.target.value)} />
              </div>
            </CardHeader>
            <CardContent className="flex-1 px-2 pb-2 overflow-hidden">
              <ScrollArea className="h-full">
                {filteredRecords.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No intake records yet</p>
                    <p className="text-xs mt-1">Start a conversation to create one</p>
                  </div>
                ) : (
                  <div className="space-y-1 p-1">
                    {filteredRecords.map((record) => (
                      <button key={record.id} onClick={() => setSelectedRecord(record)} className={cn('w-full text-left p-3 rounded-lg transition-colors text-sm', selectedRecord?.id === record.id ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted/50')}>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{record.patient_name}</span>
                          <Badge className={cn('text-[10px]', getStatusColor(record.status))} variant="outline">{record.status}</Badge>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-muted-foreground">{record.date}</span>
                          <span className="text-xs text-muted-foreground">{record.completeness}%</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3 flex flex-col">
          <Card className="flex-1 flex flex-col border-border/50 overflow-hidden">
            <CardHeader className="pb-2 pt-4 px-4 flex-shrink-0">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                {selectedRecord ? `Intake: ${selectedRecord.patient_name}` : 'Intake Conversation'}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col px-4 pb-4 overflow-hidden">
              <ScrollArea className="flex-1 mb-3">
                <div className="space-y-3 pr-2">
                  {chatMessages.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground">
                      <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
                      <p className="font-medium">Start Patient Intake</p>
                      <p className="text-xs mt-1 max-w-xs mx-auto">Type patient information below. The AI agent will process demographics, insurance, medical history, and validate compliance.</p>
                    </div>
                  )}
                  {chatMessages.map((msg) => (
                    <div key={msg.id} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                      <div className={cn('max-w-[85%] p-3 rounded-lg text-sm', msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                        {msg.role === 'assistant' ? renderMarkdown(msg.content) : <p>{msg.content}</p>}
                        <p className={cn('text-[10px] mt-1.5', msg.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground')}>{msg.timestamp}</p>
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-muted p-3 rounded-lg"><Loader2 className="h-4 w-4 animate-spin" /></div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              </ScrollArea>

              <StatusIndicator message={statusMsg} />

              {showEmailInput && selectedRecord && (
                <div className="flex items-center gap-2 mt-2 p-2 bg-green-50 rounded-lg">
                  <Mail className="h-4 w-4 text-green-600 flex-shrink-0" />
                  <Input placeholder="Recipient email" type="email" className="h-8 text-sm flex-1" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} />
                  <Button size="sm" className="h-8 text-xs" onClick={handleSendConfirmation} disabled={loading || !confirmEmail.trim()}>
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Send Confirmation'}
                  </Button>
                </div>
              )}

              <div className="flex items-center gap-2 mt-2">
                <Textarea placeholder="Enter patient information (name, DOB, insurance, symptoms, medical history...)" className="min-h-[60px] text-sm resize-none flex-1" value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage() } }} />
                <Button onClick={handleSendMessage} disabled={loading || !chatInput.trim()} className="h-[60px] w-[60px] flex-shrink-0">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ==================== LEADS SCREEN ====================

function LeadsScreen({
  leads,
  setLeads,
  addAuditLog,
  setActiveAgentId,
}: {
  leads: Lead[]
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>
  addAuditLog: (action: string, record: string, category: AuditLog['data_category']) => void
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
}) {
  const [searchFilter, setSearchFilter] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState<StatusMessage | null>(null)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [nurtureResult, setNurtureResult] = useState<Record<string, string> | null>(null)
  const [sendEmailInput, setSendEmailInput] = useState('')
  const [activeTab, setActiveTab] = useState('all')

  const [newLead, setNewLead] = useState({
    name: '', email: '', phone: '', specialty_interest: 'general_medicine', inquiry_source: '', notes: '',
  })

  const filteredLeads = leads.filter((l) => {
    const matchSearch = l.name.toLowerCase().includes(searchFilter.toLowerCase())
    const matchSpecialty = specialtyFilter === 'all' || l.specialty_interest === specialtyFilter
    const matchStatus = statusFilter === 'all' || l.status === statusFilter
    const matchTab = activeTab === 'all' || l.status === activeTab
    return matchSearch && matchSpecialty && matchStatus && matchTab
  })

  const handleAddLead = useCallback(() => {
    if (!newLead.name.trim()) return
    const lead: Lead = {
      id: generateId(),
      name: newLead.name,
      email: newLead.email,
      phone: newLead.phone,
      specialty_interest: newLead.specialty_interest as Lead['specialty_interest'],
      inquiry_source: newLead.inquiry_source,
      notes: newLead.notes,
      days_since_inquiry: 0,
      engagement_score: 'warm',
      status: 'new',
      created_at: new Date().toISOString().split('T')[0],
    }
    setLeads((prev) => [...prev, lead])
    addAuditLog('Lead Added', lead.name, 'Communication')
    setNewLead({ name: '', email: '', phone: '', specialty_interest: 'general_medicine', inquiry_source: '', notes: '' })
    setAddDialogOpen(false)
  }, [newLead, setLeads, addAuditLog])

  const handleNurtureLead = useCallback(async (lead: Lead) => {
    setSelectedLead(lead)
    setSheetOpen(true)
    setNurtureResult(null)
    setLoading(true)
    setStatusMsg({ type: 'loading', text: 'Generating nurture email...' })
    setActiveAgentId(LEAD_NURTURE_AGENT_ID)
    setSendEmailInput(lead.email)

    try {
      const msg = `Generate a follow-up email for lead: ${lead.name}, specialty interest: ${getSpecialtyLabel(lead.specialty_interest)}, inquiry source: ${lead.inquiry_source}, inquiry details: ${lead.notes}, email: ${lead.email}`
      const result = await callAIAgent(msg, LEAD_NURTURE_AGENT_ID)
      if (result.success && result?.response?.status === 'success') {
        const data = result.response.result ?? {}
        setNurtureResult({
          lead_analysis: data?.lead_analysis ?? '',
          email_subject: data?.email_subject ?? '',
          email_body: data?.email_body ?? '',
          specialty_category: data?.specialty_category ?? '',
          engagement_score: data?.engagement_score ?? lead.engagement_score,
          recommended_action: data?.recommended_action ?? '',
          email_sequence_position: data?.email_sequence_position ?? '',
        })
        setStatusMsg({ type: 'success', text: 'Nurture email generated' })
        addAuditLog('Lead Nurture Generated', lead.name, 'Communication')
      } else {
        const fallbackText = extractText(result.response) || result?.error || 'Failed to generate nurture email'
        setStatusMsg({ type: 'error', text: fallbackText })
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to connect to agent' })
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [addAuditLog, setActiveAgentId])

  const handleSendFollowUp = useCallback(async () => {
    if (!sendEmailInput.trim() || !nurtureResult || !selectedLead) return
    setLoading(true)
    setStatusMsg({ type: 'loading', text: 'Sending follow-up email...' })
    setActiveAgentId(LEAD_NURTURE_AGENT_ID)

    try {
      const msg = `Send email to ${sendEmailInput} with subject: ${nurtureResult.email_subject} and body: ${nurtureResult.email_body}`
      const result = await callAIAgent(msg, LEAD_NURTURE_AGENT_ID)
      if (result.success) {
        setStatusMsg({ type: 'success', text: `Follow-up email sent to ${sendEmailInput}` })
        setLeads((prev) => prev.map((l) => l.id === selectedLead.id ? { ...l, status: 'contacted' as Lead['status'] } : l))
        addAuditLog('Follow-up Email Sent', selectedLead.name, 'Communication')
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to send email' })
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to send email' })
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [sendEmailInput, nurtureResult, selectedLead, setLeads, addAuditLog, setActiveAgentId])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Leads</h2>
          <p className="text-muted-foreground text-sm mt-1">Track and nurture prospective patient leads</p>
        </div>
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> Add Lead</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Lead</DialogTitle>
              <DialogDescription>Enter the lead details below to add them to your pipeline.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div><Label htmlFor="lead-name">Full Name *</Label><Input id="lead-name" placeholder="John Smith" value={newLead.name} onChange={(e) => setNewLead((p) => ({ ...p, name: e.target.value }))} /></div>
              <div><Label htmlFor="lead-email">Email</Label><Input id="lead-email" type="email" placeholder="john@example.com" value={newLead.email} onChange={(e) => setNewLead((p) => ({ ...p, email: e.target.value }))} /></div>
              <div><Label htmlFor="lead-phone">Phone</Label><Input id="lead-phone" placeholder="(555) 123-4567" value={newLead.phone} onChange={(e) => setNewLead((p) => ({ ...p, phone: e.target.value }))} /></div>
              <div>
                <Label>Specialty Interest</Label>
                <Select value={newLead.specialty_interest} onValueChange={(v) => setNewLead((p) => ({ ...p, specialty_interest: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="chiropractic">Chiropractic</SelectItem>
                    <SelectItem value="plastic_surgery">Plastic Surgery</SelectItem>
                    <SelectItem value="general_medicine">General Medicine</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label htmlFor="lead-source">Inquiry Source</Label><Input id="lead-source" placeholder="Website, Referral, Google Ads..." value={newLead.inquiry_source} onChange={(e) => setNewLead((p) => ({ ...p, inquiry_source: e.target.value }))} /></div>
              <div><Label htmlFor="lead-notes">Notes</Label><Textarea id="lead-notes" placeholder="Describe the patient's inquiry..." value={newLead.notes} onChange={(e) => setNewLead((p) => ({ ...p, notes: e.target.value }))} rows={3} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddLead} disabled={!newLead.name.trim()}>Add Lead</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search leads..." className="pl-9 h-9 text-sm" value={searchFilter} onChange={(e) => setSearchFilter(e.target.value)} />
        </div>
        <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
          <SelectTrigger className="w-[160px] h-9 text-sm"><SelectValue placeholder="Specialty" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Specialties</SelectItem>
            <SelectItem value="chiropractic">Chiropractic</SelectItem>
            <SelectItem value="plastic_surgery">Plastic Surgery</SelectItem>
            <SelectItem value="general_medicine">General Medicine</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px] h-9 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="contacted">Contacted</SelectItem>
            <SelectItem value="nurturing">Nurturing</SelectItem>
            <SelectItem value="converted">Converted</SelectItem>
            <SelectItem value="lost">Lost</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All ({leads.length})</TabsTrigger>
          <TabsTrigger value="new">New Inquiry</TabsTrigger>
          <TabsTrigger value="contacted">Contacted</TabsTrigger>
          <TabsTrigger value="nurturing">Nurturing</TabsTrigger>
          <TabsTrigger value="converted">Converted</TabsTrigger>
          <TabsTrigger value="lost">Lost</TabsTrigger>
        </TabsList>
      </Tabs>

      {filteredLeads.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No leads found</p>
          <p className="text-xs mt-1">Add a new lead or adjust your filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLeads.map((lead) => (
            <Card key={lead.id} className="border-border/50 hover:shadow-md transition-shadow">
              <CardContent className="pt-4 pb-4 px-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm">{lead.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{lead.email}</p>
                    </div>
                  </div>
                  <Badge className={cn('text-[10px] flex-shrink-0', getEngagementColor(lead.engagement_score))} variant="outline">{lead.engagement_score}</Badge>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <Badge variant="secondary" className="text-[10px]">{getSpecialtyLabel(lead.specialty_interest)}</Badge>
                  <Badge variant="outline" className="text-[10px]">{lead.inquiry_source}</Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{lead.notes}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{lead.days_since_inquiry}d since inquiry</span>
                  <Button size="sm" className="h-7 text-xs gap-1" onClick={() => handleNurtureLead(lead)} disabled={loading}>
                    <Mail className="h-3 w-3" /> Nurture
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Lead Nurture: {selectedLead?.name ?? ''}</SheetTitle>
            <SheetDescription>AI-generated follow-up for {selectedLead?.email ?? ''}</SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            {selectedLead && (
              <Card className="border-border/50">
                <CardContent className="pt-3 pb-3 px-4">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div><span className="text-muted-foreground">Phone:</span> <span className="font-medium">{selectedLead.phone}</span></div>
                    <div><span className="text-muted-foreground">Source:</span> <span className="font-medium">{selectedLead.inquiry_source}</span></div>
                    <div><span className="text-muted-foreground">Specialty:</span> <span className="font-medium">{getSpecialtyLabel(selectedLead.specialty_interest)}</span></div>
                    <div className="flex items-center gap-1"><span className="text-muted-foreground">Score:</span> <Badge className={cn('text-[10px]', getEngagementColor(selectedLead.engagement_score))} variant="outline">{selectedLead.engagement_score}</Badge></div>
                  </div>
                </CardContent>
              </Card>
            )}

            <StatusIndicator message={statusMsg} />

            {loading && !nurtureResult && (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-40 w-full" />
              </div>
            )}

            {nurtureResult && (
              <>
                {nurtureResult.lead_analysis && (
                  <Card className="border-border/50">
                    <CardHeader className="py-2 px-4"><CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Lead Analysis</CardTitle></CardHeader>
                    <CardContent className="px-4 pb-3">{renderMarkdown(nurtureResult.lead_analysis)}</CardContent>
                  </Card>
                )}

                <div className="flex flex-wrap gap-2">
                  {nurtureResult.specialty_category && <Badge variant="secondary" className="text-xs">{getSpecialtyLabel(nurtureResult.specialty_category)}</Badge>}
                  {nurtureResult.engagement_score && <Badge className={cn('text-xs', getEngagementColor(nurtureResult.engagement_score))} variant="outline">{nurtureResult.engagement_score}</Badge>}
                  {nurtureResult.email_sequence_position && <Badge variant="outline" className="text-xs">{nurtureResult.email_sequence_position.replace(/_/g, ' ')}</Badge>}
                </div>

                {nurtureResult.recommended_action && (
                  <div className="bg-amber-50 p-3 rounded-lg text-sm">
                    <p className="font-semibold text-xs text-amber-800 mb-1">Recommended Action</p>
                    <p className="text-xs text-amber-700">{nurtureResult.recommended_action}</p>
                  </div>
                )}

                <Card className="border-border/50">
                  <CardHeader className="py-2 px-4"><CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Email Preview</CardTitle></CardHeader>
                  <CardContent className="px-4 pb-3">
                    <div className="bg-background p-3 rounded-lg border">
                      <p className="text-xs text-muted-foreground mb-1">Subject:</p>
                      <p className="text-sm font-medium mb-3">{nurtureResult.email_subject}</p>
                      <Separator className="mb-3" />
                      <div className="text-sm">{renderMarkdown(nurtureResult.email_body)}</div>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-2 pt-2">
                  <Label className="text-xs">Recipient Email</Label>
                  <div className="flex gap-2">
                    <Input type="email" className="h-9 text-sm flex-1" value={sendEmailInput} onChange={(e) => setSendEmailInput(e.target.value)} placeholder="recipient@email.com" />
                    <Button onClick={handleSendFollowUp} disabled={loading || !sendEmailInput.trim()} className="h-9 gap-1">
                      {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Send className="h-3 w-3" /> Send</>}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

// ==================== APPOINTMENTS SCREEN ====================

function AppointmentsScreen({
  appointments,
  setAppointments,
  addAuditLog,
  setActiveAgentId,
}: {
  appointments: Appointment[]
  setAppointments: React.Dispatch<React.SetStateAction<Appointment[]>>
  addAuditLog: (action: string, record: string, category: AuditLog['data_category']) => void
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
}) {
  const [viewMode, setViewMode] = useState('day')
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState<StatusMessage | null>(null)
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false)
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null)
  const [rescheduleInput, setRescheduleInput] = useState('')
  const chatEndRef = useRef<HTMLDivElement>(null)

  const [scheduleForm, setScheduleForm] = useState({
    patientName: '',
    dateTime: '',
    appointmentType: 'General Checkup',
    recipientEmail: '',
  })

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleSchedule = useCallback(async () => {
    if (!scheduleForm.patientName.trim() || !scheduleForm.dateTime.trim()) return
    setLoading(true)
    setStatusMsg({ type: 'loading', text: 'Scheduling appointment...' })
    setActiveAgentId(APPOINTMENT_MANAGER_AGENT_ID)

    const userMsg: ChatMessage = {
      id: generateId(), role: 'user',
      content: `Schedule: ${scheduleForm.patientName} - ${scheduleForm.appointmentType} at ${scheduleForm.dateTime}`,
      timestamp: new Date().toLocaleTimeString(),
    }
    setChatMessages((prev) => [...prev, userMsg])

    try {
      let msg = `Schedule an appointment for ${scheduleForm.patientName}. Preferred date/time: ${scheduleForm.dateTime}. Appointment type: ${scheduleForm.appointmentType}.`
      if (scheduleForm.recipientEmail.trim()) {
        msg += ` Send confirmation email to ${scheduleForm.recipientEmail}.`
      }
      const result = await callAIAgent(msg, APPOINTMENT_MANAGER_AGENT_ID)
      if (result.success && result?.response?.status === 'success') {
        const data = result.response.result ?? {}
        const actionTaken = data?.action_taken ?? 'information_provided'
        const appointmentDetails = data?.appointment_details ?? ''
        const availableSlots = data?.available_slots ?? ''
        const patientName = data?.patient_name ?? scheduleForm.patientName
        const confirmationMessage = data?.confirmation_message ?? ''
        const emailSent = data?.email_sent ?? 'no'
        const nextSteps = data?.next_steps ?? ''

        const responseText = [
          `**Action:** ${actionTaken}`,
          patientName ? `**Patient:** ${patientName}` : '',
          appointmentDetails ? `\n**Details:**\n${appointmentDetails}` : '',
          availableSlots && availableSlots !== 'N/A' ? `\n**Available Slots:**\n${availableSlots}` : '',
          confirmationMessage ? `\n${confirmationMessage}` : '',
          emailSent !== 'no' ? `\n**Email Sent:** ${emailSent}` : '',
          nextSteps ? `\n**Next Steps:** ${nextSteps}` : '',
        ].filter(Boolean).join('\n')

        const assistantMsg: ChatMessage = { id: generateId(), role: 'assistant', content: responseText, timestamp: new Date().toLocaleTimeString() }
        setChatMessages((prev) => [...prev, assistantMsg])

        if (actionTaken === 'scheduled' || actionTaken === 'rescheduled') {
          const newApt: Appointment = {
            id: generateId(),
            patient_name: patientName,
            date: new Date().toISOString().split('T')[0],
            time: scheduleForm.dateTime,
            type: scheduleForm.appointmentType,
            status: 'confirmed',
            provider: 'Dr. Williams',
            email_sent: emailSent === 'yes',
          }
          setAppointments((prev) => [...prev, newApt])
        }

        addAuditLog(`Appointment ${actionTaken}`, patientName, 'Scheduling')
        setStatusMsg({ type: 'success', text: `Appointment ${actionTaken} for ${patientName}` })
        setScheduleForm({ patientName: '', dateTime: '', appointmentType: 'General Checkup', recipientEmail: '' })
      } else {
        const fallbackText = extractText(result.response) || result?.error || 'Failed to schedule'
        const assistantMsg: ChatMessage = { id: generateId(), role: 'assistant', content: fallbackText, timestamp: new Date().toLocaleTimeString() }
        setChatMessages((prev) => [...prev, assistantMsg])
        setStatusMsg({ type: 'error', text: fallbackText })
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to connect to agent' })
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [scheduleForm, setAppointments, addAuditLog, setActiveAgentId])

  const handleReschedule = useCallback(async () => {
    if (!selectedApt || !rescheduleInput.trim()) return
    setLoading(true)
    setStatusMsg({ type: 'loading', text: 'Rescheduling appointment...' })
    setActiveAgentId(APPOINTMENT_MANAGER_AGENT_ID)

    try {
      const msg = `Reschedule appointment for ${selectedApt.patient_name}. Currently scheduled at ${selectedApt.time} on ${selectedApt.date}. New preferred time: ${rescheduleInput}`
      const result = await callAIAgent(msg, APPOINTMENT_MANAGER_AGENT_ID)
      if (result.success) {
        setAppointments((prev) => prev.map((a) => a.id === selectedApt.id ? { ...a, time: rescheduleInput, status: 'pending' as Appointment['status'] } : a))
        addAuditLog('Appointment Rescheduled', selectedApt.patient_name, 'Scheduling')
        setStatusMsg({ type: 'success', text: `Appointment rescheduled for ${selectedApt.patient_name}` })
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to reschedule' })
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to reschedule' })
    }
    setLoading(false)
    setActiveAgentId(null)
    setRescheduleDialogOpen(false)
    setRescheduleInput('')
  }, [selectedApt, rescheduleInput, setAppointments, addAuditLog, setActiveAgentId])

  const handleCancel = useCallback(async (apt: Appointment) => {
    setLoading(true)
    setStatusMsg({ type: 'loading', text: 'Cancelling appointment...' })
    setActiveAgentId(APPOINTMENT_MANAGER_AGENT_ID)

    try {
      const msg = `Cancel appointment for ${apt.patient_name} scheduled at ${apt.time} on ${apt.date}`
      const result = await callAIAgent(msg, APPOINTMENT_MANAGER_AGENT_ID)
      if (result.success) {
        setAppointments((prev) => prev.map((a) => a.id === apt.id ? { ...a, status: 'cancelled' as Appointment['status'] } : a))
        addAuditLog('Appointment Cancelled', apt.patient_name, 'Scheduling')
        setStatusMsg({ type: 'success', text: `Appointment cancelled for ${apt.patient_name}` })
      } else {
        setStatusMsg({ type: 'error', text: 'Failed to cancel' })
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to cancel' })
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [setAppointments, addAuditLog, setActiveAgentId])

  const displayAppointments = viewMode === 'day' ? appointments.filter((a) => a.date === '2026-02-26') : appointments

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Appointments</h2>
        <p className="text-muted-foreground text-sm mt-1">Schedule and manage patient appointments with AI</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" style={{ height: 'calc(100vh - 13rem)' }}>
        <div className="flex flex-col">
          <Card className="flex-1 flex flex-col border-border/50 overflow-hidden">
            <CardHeader className="pb-2 pt-4 px-4 flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Calendar className="h-4 w-4" /> Appointments
                </CardTitle>
                <Tabs value={viewMode} onValueChange={setViewMode}>
                  <TabsList className="h-7">
                    <TabsTrigger value="day" className="text-xs px-2 h-5">Day</TabsTrigger>
                    <TabsTrigger value="week" className="text-xs px-2 h-5">Week</TabsTrigger>
                    <TabsTrigger value="month" className="text-xs px-2 h-5">All</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardHeader>
            <CardContent className="flex-1 px-4 pb-4 overflow-hidden">
              <ScrollArea className="h-full">
                {displayAppointments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No appointments found</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {displayAppointments.map((apt) => (
                      <div key={apt.id} className={cn('p-3 rounded-lg bg-background border-l-4', getTypeColor(apt.type))}>
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-sm">{apt.patient_name}</p>
                            <p className="text-xs text-muted-foreground">{apt.time} - {apt.date}</p>
                            <p className="text-xs text-muted-foreground">{apt.type} / {apt.provider}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <Badge className={cn('text-[10px]', getStatusColor(apt.status))} variant="outline">{apt.status}</Badge>
                            {apt.email_sent && <span className="text-[10px] text-green-600 flex items-center gap-0.5"><Mail className="h-2.5 w-2.5" /> Sent</span>}
                          </div>
                        </div>
                        {apt.status !== 'cancelled' && (
                          <div className="flex gap-1.5 mt-2">
                            <Button size="sm" variant="outline" className="h-6 text-[10px] px-2" onClick={() => { setSelectedApt(apt); setRescheduleDialogOpen(true) }}>
                              <RefreshCw className="h-2.5 w-2.5 mr-1" /> Reschedule
                            </Button>
                            <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 text-red-600 hover:text-red-700" onClick={() => handleCancel(apt)} disabled={loading}>
                              <X className="h-2.5 w-2.5 mr-1" /> Cancel
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col">
          <Card className="flex-1 flex flex-col border-border/50 overflow-hidden">
            <CardHeader className="pb-2 pt-4 px-4 flex-shrink-0">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Plus className="h-4 w-4" /> Schedule Appointment
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col px-4 pb-4 overflow-hidden">
              <div className="space-y-3 mb-4 flex-shrink-0">
                <div>
                  <Label className="text-xs">Patient Name *</Label>
                  <Input placeholder="Patient full name" className="h-9 text-sm" value={scheduleForm.patientName} onChange={(e) => setScheduleForm((p) => ({ ...p, patientName: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Preferred Date/Time *</Label>
                  <Input placeholder="e.g., next Tuesday at 2pm" className="h-9 text-sm" value={scheduleForm.dateTime} onChange={(e) => setScheduleForm((p) => ({ ...p, dateTime: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Appointment Type</Label>
                  <Select value={scheduleForm.appointmentType} onValueChange={(v) => setScheduleForm((p) => ({ ...p, appointmentType: v }))}>
                    <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="General Checkup">General Checkup</SelectItem>
                      <SelectItem value="Chiropractic">Chiropractic</SelectItem>
                      <SelectItem value="Plastic Surgery Consultation">Plastic Surgery Consultation</SelectItem>
                      <SelectItem value="Follow-up">Follow-up</SelectItem>
                      <SelectItem value="Initial Assessment">Initial Assessment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Confirmation Email</Label>
                  <Input placeholder="patient@email.com" type="email" className="h-9 text-sm" value={scheduleForm.recipientEmail} onChange={(e) => setScheduleForm((p) => ({ ...p, recipientEmail: e.target.value }))} />
                </div>
                <Button onClick={handleSchedule} disabled={loading || !scheduleForm.patientName.trim() || !scheduleForm.dateTime.trim()} className="w-full gap-2">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                  Schedule Appointment
                </Button>
              </div>

              <Separator className="mb-3 flex-shrink-0" />
              <div className="flex-shrink-0">
                <StatusIndicator message={statusMsg} />
              </div>

              <ScrollArea className="flex-1 mt-2">
                <div className="space-y-3 pr-2">
                  {chatMessages.length === 0 && (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                      <p className="text-xs">Scheduling responses will appear here</p>
                    </div>
                  )}
                  {chatMessages.map((msg) => (
                    <div key={msg.id} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                      <div className={cn('max-w-[90%] p-3 rounded-lg text-sm', msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                        {msg.role === 'assistant' ? renderMarkdown(msg.content) : <p>{msg.content}</p>}
                        <p className={cn('text-[10px] mt-1.5', msg.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground')}>{msg.timestamp}</p>
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-muted p-3 rounded-lg"><Loader2 className="h-4 w-4 animate-spin" /></div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={rescheduleDialogOpen} onOpenChange={setRescheduleDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>Rescheduling for {selectedApt?.patient_name ?? ''} (currently {selectedApt?.time ?? ''} on {selectedApt?.date ?? ''})</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>New Preferred Date/Time</Label>
              <Input placeholder="e.g., next Wednesday at 3pm" value={rescheduleInput} onChange={(e) => setRescheduleInput(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleReschedule} disabled={loading || !rescheduleInput.trim()}>
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Rescheduling...</> : 'Reschedule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== COMPLIANCE SCREEN ====================

function ComplianceScreen({
  auditLogs,
}: {
  auditLogs: AuditLog[]
}) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const filteredLogs = auditLogs.filter((log) => {
    const matchAction = actionFilter === 'all' || log.action_type.toLowerCase().includes(actionFilter.toLowerCase())
    const matchCategory = categoryFilter === 'all' || log.data_category === categoryFilter
    return matchAction && matchCategory
  })

  const complianceCards = [
    { label: 'HIPAA Compliance', icon: Shield, status: 'Active', color: 'text-green-600 bg-green-50' },
    { label: 'Data Encryption', icon: Lock, status: 'Active', color: 'text-green-600 bg-green-50' },
    { label: 'Access Control', icon: Eye, status: 'Active', color: 'text-green-600 bg-green-50' },
    { label: 'Audit Trail', icon: Database, status: 'Active', color: 'text-green-600 bg-green-50' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2"><Shield className="h-6 w-6 text-primary" /> Compliance & Audit Logs</h2>
          <p className="text-muted-foreground text-sm mt-1">View all system activity for audit compliance</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => alert('Audit log export prepared. Contact your administrator for download.')}>
          <Download className="h-4 w-4" /> Export Logs
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {complianceCards.map((c, i) => (
          <Card key={i} className="border-border/50">
            <CardContent className="pt-4 pb-3 px-4">
              <div className="flex items-center gap-2">
                <div className={cn('p-1.5 rounded-md', c.color)}>
                  <c.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{c.label}</p>
                  <Badge variant="outline" className="text-[10px] mt-0.5 bg-green-50 text-green-700 border-green-200">{c.status}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input type="date" className="w-[150px] h-9 text-sm" placeholder="From" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <Input type="date" className="w-[150px] h-9 text-sm" placeholder="To" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-[160px] h-9 text-sm"><SelectValue placeholder="Action Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="intake">Intake</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="appointment">Appointment</SelectItem>
            <SelectItem value="lead">Lead</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[160px] h-9 text-sm"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="PHI">PHI</SelectItem>
            <SelectItem value="Scheduling">Scheduling</SelectItem>
            <SelectItem value="Communication">Communication</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-border/50">
        <CardContent className="p-0">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Database className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="font-medium text-sm">No audit logs yet</p>
              <p className="text-xs mt-1">Logs will appear as you interact with the system</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Timestamp</TableHead>
                    <TableHead className="text-xs">User</TableHead>
                    <TableHead className="text-xs">Action Type</TableHead>
                    <TableHead className="text-xs">Record Affected</TableHead>
                    <TableHead className="text-xs">Category</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{log.timestamp}</TableCell>
                      <TableCell className="text-xs">{log.user}</TableCell>
                      <TableCell className="text-xs font-medium">{log.action_type}</TableCell>
                      <TableCell className="text-xs">{log.record_affected}</TableCell>
                      <TableCell>
                        <Badge variant={log.data_category === 'PHI' ? 'destructive' : 'secondary'} className="text-[10px]">{log.data_category}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className={cn('flex items-center gap-1 text-xs', log.status === 'success' ? 'text-green-600' : 'text-red-600')}>
                          {log.status === 'success' ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {log.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ==================== MAIN PAGE ====================

export default function Page() {
  const [activeScreen, setActiveScreen] = useState('dashboard')
  const [intakeRecords, setIntakeRecords] = useState<IntakeRecord[]>([])
  const [leads, setLeads] = useState<Lead[]>(sampleLeads)
  const [appointments, setAppointments] = useState<Appointment[]>(sampleAppointments)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleDataOn, setSampleDataOn] = useState(false)

  const agents = [
    { id: PATIENT_INTAKE_AGENT_ID, name: 'Patient Intake', purpose: 'Intake processing & validation' },
    { id: LEAD_NURTURE_AGENT_ID, name: 'Lead Nurture', purpose: 'Email generation & follow-ups' },
    { id: APPOINTMENT_MANAGER_AGENT_ID, name: 'Appointment Manager', purpose: 'Scheduling & calendar' },
  ]

  const addAuditLog = useCallback((action: string, record: string, category: AuditLog['data_category']) => {
    const log: AuditLog = {
      id: generateId(),
      timestamp: new Date().toLocaleString(),
      user: 'System Admin',
      action_type: action,
      record_affected: record,
      data_category: category,
      status: 'success',
    }
    setAuditLogs((prev) => [log, ...prev])
  }, [])

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'intake', label: 'Patient Intake', icon: FileText },
    { id: 'leads', label: 'Leads', icon: Users },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'compliance', label: 'Compliance', icon: Shield },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <aside className={cn('h-screen sticky top-0 flex flex-col bg-card border-r border-border/50 transition-all duration-300 flex-shrink-0', sidebarCollapsed ? 'w-16' : 'w-60')}>
          <div className={cn('flex items-center gap-2 p-4 border-b border-border/30', sidebarCollapsed && 'justify-center px-2')}>
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="font-bold text-sm leading-tight">SMG Solutions</p>
                <p className="text-[10px] text-muted-foreground">Healthcare AI</p>
              </div>
            )}
          </div>

          <nav className="flex-1 p-2 space-y-1">
            {navItems.map((item) => (
              <button key={item.id} onClick={() => setActiveScreen(item.id)} className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors', activeScreen === item.id ? 'bg-primary text-primary-foreground font-medium' : 'text-foreground hover:bg-muted/60', sidebarCollapsed && 'justify-center px-2')} title={sidebarCollapsed ? item.label : undefined}>
                <item.icon className="h-4 w-4 flex-shrink-0" />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </button>
            ))}
          </nav>

          <div className="p-2">
            {!sidebarCollapsed && (
              <AgentStatusCard agents={agents} activeAgentId={activeAgentId} />
            )}
            <button onClick={() => setSidebarCollapsed((p) => !p)} className="w-full flex items-center justify-center gap-2 px-3 py-2 mt-2 rounded-lg text-xs text-muted-foreground hover:bg-muted/60 transition-colors">
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /> Collapse</>}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="sticky top-0 z-10 bg-card/80 backdrop-blur-sm border-b border-border/30 px-6 py-3 flex items-center justify-between flex-shrink-0">
            <div>
              <h1 className="text-lg font-bold">SMG Solutions</h1>
              <p className="text-xs text-muted-foreground">Healthcare AI Platform</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
              </div>
              <button className="relative p-2 rounded-lg hover:bg-muted/60 transition-colors">
                <Bell className="h-5 w-5 text-muted-foreground" />
                {auditLogs.length > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />}
              </button>
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-4 w-4 text-primary" />
              </div>
            </div>
          </header>

          {/* Screen Content */}
          <main className="flex-1 p-6 overflow-y-auto">
            {activeScreen === 'dashboard' && (
              <DashboardScreen
                intakeRecords={intakeRecords}
                leads={sampleDataOn ? sampleLeads : leads}
                appointments={sampleDataOn ? sampleAppointments : appointments}
                auditLogs={auditLogs}
                onNavigate={setActiveScreen}
                sampleDataOn={sampleDataOn}
              />
            )}
            {activeScreen === 'intake' && (
              <IntakeScreen
                intakeRecords={intakeRecords}
                setIntakeRecords={setIntakeRecords}
                addAuditLog={addAuditLog}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activeScreen === 'leads' && (
              <LeadsScreen
                leads={sampleDataOn ? sampleLeads : leads}
                setLeads={setLeads}
                addAuditLog={addAuditLog}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activeScreen === 'appointments' && (
              <AppointmentsScreen
                appointments={sampleDataOn ? sampleAppointments : appointments}
                setAppointments={setAppointments}
                addAuditLog={addAuditLog}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activeScreen === 'compliance' && (
              <ComplianceScreen auditLogs={auditLogs} />
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
