import { A } from '@/components/site/ui'

// Copy kept in data files writes its links as [text](url). This renders each
// one as a link and the rest as plain text, so a sentence stays one string in
// the data, word for word.
export function Linked({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]\(([^)]+)\)/g)
  if (parts.length === 1) return <>{text}</>
  const out: React.ReactNode[] = []
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push(parts[i])
    if (parts[i + 1] && parts[i + 2]) {
      out.push(
        <A key={i} href={parts[i + 2]}>
          {parts[i + 1]}
        </A>,
      )
    }
  }
  return <>{out}</>
}
