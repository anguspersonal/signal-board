export interface CommentNode {
  id: string
  parent_comment_id: string | null
  body: string | null
  created_at: string
  updated_at: string | null
  is_deleted: boolean
  user: { id: string; name?: string | null; avatar_url?: string | null } | null
  score: number
  my_vote: -1 | 0 | 1
  children: CommentNode[]
}

export function buildCommentTree(list: CommentNode[]): CommentNode[] {
  const byId = new Map<string, CommentNode>()
  const roots: CommentNode[] = []
  for (const c of list) byId.set(c.id, { ...c, children: [] })
  byId.forEach(node => {
    const parent = node.parent_comment_id ? byId.get(node.parent_comment_id) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  })
  return roots
}
