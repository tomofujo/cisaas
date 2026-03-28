import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Sparkles, X } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

interface ChatPanelProps {
  open: boolean
  onClose: () => void
  context?: string
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: 'msg-1',
    role: 'assistant',
    content:
      'Hello! I am your CIS Controls AI assistant. I can help you with implementation guidance, policy recommendations, evidence suggestions, and compliance questions. How can I help you today?',
    timestamp: new Date().toISOString(),
  },
]

export function ChatPanel({ open, onClose, context }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  async function handleSend() {
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    // Simulate AI response
    await new Promise((resolve) => setTimeout(resolve, 1500))

    const aiMessage: Message = {
      id: `msg-${Date.now() + 1}`,
      role: 'assistant',
      content: getSimulatedResponse(userMessage.content),
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, aiMessage])
    setIsLoading(false)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
        <SheetHeader className="p-4 pb-3 border-b">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <SheetTitle className="text-base">AI Assistant</SheetTitle>
              <SheetDescription className="text-xs">
                CIS Controls implementation guidance
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4">
          <div ref={scrollRef} className="space-y-4 py-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'flex gap-3',
                  message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                )}
              >
                <div
                  className={cn(
                    'flex items-center justify-center w-7 h-7 rounded-full shrink-0',
                    message.role === 'assistant'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  )}
                >
                  {message.role === 'assistant' ? (
                    <Bot className="h-4 w-4" />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </div>
                <div
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm max-w-[85%] leading-relaxed',
                    message.role === 'assistant'
                      ? 'bg-muted text-foreground'
                      : 'bg-primary text-primary-foreground'
                  )}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3">
                <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-lg bg-muted px-3 py-2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="p-4 border-t">
          <div className="flex gap-2">
            <Textarea
              placeholder="Ask about CIS Controls, implementation guidance..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="min-h-[60px] max-h-[120px] text-sm resize-none"
              disabled={isLoading}
            />
            <Button
              size="icon"
              className="shrink-0 h-[60px] w-10"
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function getSimulatedResponse(userInput: string): string {
  const lower = userInput.toLowerCase()

  if (lower.includes('mfa') || lower.includes('multi-factor')) {
    return 'For CIS Safeguard 6.5 (Require MFA for Administrative Access), I recommend implementing MFA using your identity provider (e.g., Microsoft Entra ID). Start with privileged accounts first, then expand to all users. Consider hardware security keys for admin accounts and push notifications for general users. This is an IG1 safeguard and should be prioritised.'
  }

  if (lower.includes('asset') || lower.includes('inventory')) {
    return 'For asset inventory (CIS Control 1), I recommend using automated discovery tools alongside your CMDB. Key steps: 1) Deploy network scanning tools to discover all connected devices, 2) Maintain a centralised inventory with owner, location, and classification, 3) Reconcile weekly to identify unauthorised assets. Tools like Microsoft Intune or CrowdStrike can help with endpoint visibility.'
  }

  if (lower.includes('policy') || lower.includes('document')) {
    return 'I can help you draft security policies aligned with CIS Controls. Key policies to prioritise: Acceptable Use Policy (Control 1), Data Classification Policy (Control 3), Access Control Policy (Control 6), and Incident Response Plan (Control 17). Would you like me to generate a template for any of these?'
  }

  return 'That is a great question. Based on the CIS Controls v8.1 framework, I would recommend focusing on your Implementation Group safeguards in priority order. Start with the controls that have the highest risk reduction potential for your specific technology stack and industry. Would you like me to provide more specific guidance on a particular control or safeguard?'
}
