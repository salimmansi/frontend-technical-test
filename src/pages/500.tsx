import { StandalonePage } from '../components/EmptyState/StandalonePage'

export default function ServerErrorPage() {
  return (
    <StandalonePage
      title="Nos serveurs font une petite pause"
      englishNote="It's not you, it's me 🙂"
      description="Réessayez dans quelques instants."
    />
  )
}
