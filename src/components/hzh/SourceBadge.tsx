import { SOURCE_LABEL, type SourceKind } from '../../lib/hzh/sources'

export function SourceBadge({ kind }: { kind: SourceKind }) {
  return <span className={`source-badge source-${kind}`}>{SOURCE_LABEL[kind]}</span>
}
