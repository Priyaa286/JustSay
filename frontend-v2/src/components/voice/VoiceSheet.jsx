import { Sheet } from '../ui/Sheet'
import { VoicePanel } from './VoicePanel'

export function VoiceSheet({ onClose, initialText }) {
  return (
    <Sheet open onClose={onClose} title="Just say it" description="Speak a credit, payment, or question. Nothing is saved until you confirm.">
      <VoicePanel initialText={initialText} size="sm" />
    </Sheet>
  )
}
