'use client'

import { useEffect, useState } from 'react'
import {
  CommentNode,
  CommentSort,
  getCommentsTree,
  createComment,
  updateComment,
  softDeleteComment,
  setVote,
} from '@/lib/comments'
import { createBrowserSupabaseClient } from '@/lib/supabase-client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'

interface CommentThreadProps {
  startupId: string
}

export function CommentThread({ startupId }: CommentThreadProps) {
  const [comments, setComments] = useState<CommentNode[]>([])
  const [loading, setLoading] = useState(true)
  const sort: CommentSort = 'top'
  const [cursor, setCursor] = useState<string | null>(null)

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startupId])

  async function load(next = false) {
    setLoading(true)
    const { comments: data, nextCursor } = await getCommentsTree(startupId, {
      sort,
      cursor: next ? cursor || undefined : undefined,
    })
    setComments(next ? [...comments, ...data] : data)
    setCursor(nextCursor)
    setLoading(false)
  }

  return (
    <div className="space-y-2">
      {comments.map((c) => (
        <CommentItem
          key={c.id}
          node={c}
          depth={0}
          refresh={() => load()}
          startupId={startupId}
        />
      ))}
      {cursor && (
        <Button variant="outline" onClick={() => load(true)}>
          Load more
        </Button>
      )}
      {loading && <Skeleton className="h-20 w-full" />}
    </div>
  )
}

interface CommentItemProps {
  node: CommentNode
  depth: number
  refresh: () => void
  startupId: string
}

function CommentItem({ node, depth, refresh, startupId }: CommentItemProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [replying, setReplying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [editText, setEditText] = useState(node.body || '')
  const [pending, setPending] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createBrowserSupabaseClient()
    supabase.auth.getUser()
      .then(({ data }) => setUserId(data.user?.id ?? null))
      .catch(() => setUserId(null))
  }, [])

  const onVote = async (val: -1 | 1) => {
    setPending(true)
    const next = node.my_vote === val ? 0 : val
    node.score += next - node.my_vote
    node.my_vote = next
    setPending(false)
    const ok = await setVote(node.id, next)
    if (!ok) refresh()
  }

  const onReply = async () => {
    if (!text.trim()) return
    if (!userId) return
    setPending(true)
    await createComment({
      startup_id: startupId,
      parent_comment_id: node.id,
      content: text.trim(),
      user_id: userId,
    })
    setPending(false)
    setReplying(false)
    setText('')
    refresh()
  }

  const onEdit = async () => {
    if (!editText.trim()) return
    setPending(true)
    await updateComment(node.id, editText.trim())
    setPending(false)
    setEditing(false)
    refresh()
  }

  const onDelete = async () => {
    setPending(true)
    await softDeleteComment(node.id)
    setPending(false)
    refresh()
  }

  return (
    <div style={{ marginLeft: depth * 16 }} id={`comment-${node.id}`} className="space-y-1">
      <div className="flex items-start gap-2">
        <Avatar className="h-6 w-6">
          {node.user?.avatar_url && <AvatarImage src={node.user.avatar_url} />}
          <AvatarFallback>{node.user?.name?.[0] ?? '?'}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="text-sm text-muted-foreground">{node.user?.name}</div>
          {!node.is_deleted && !editing && <p className="text-sm">{node.body}</p>}
          {!node.is_deleted && editing && (
            <div className="space-y-2">
              <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} />
              <div className="flex gap-2">
                <Button size="sm" onClick={onEdit} disabled={pending}>
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
          {node.is_deleted && <p className="text-sm italic text-muted-foreground">[deleted]</p>}
          <div className="flex items-center gap-2 mt-1 text-xs">
            <Button size="sm" variant="ghost" aria-pressed={node.my_vote === 1} onClick={() => onVote(1)} disabled={pending}>
              ▲
            </Button>
            <span aria-live="polite">{node.score}</span>
            <Button size="sm" variant="ghost" aria-pressed={node.my_vote === -1} onClick={() => onVote(-1)} disabled={pending}>
              ▼
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setReplying(!replying)} disabled={!userId}>
              Reply
            </Button>
            {!node.is_deleted && (
              <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                Edit
              </Button>
            )}
            {!node.is_deleted && (
              <Button size="sm" variant="ghost" onClick={onDelete}>
                Delete
              </Button>
            )}
            {node.children.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed}>
                {collapsed ? 'Expand' : 'Collapse'}
              </Button>
            )}
          </div>
        </div>
      </div>
      {replying && (
        <div className="ml-8 space-y-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setReplying(false)
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                onReply()
              }
            }}
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={onReply} disabled={pending}>
              Submit
            </Button>
            <Button size="sm" variant="outline" onClick={() => setReplying(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      {!collapsed &&
        node.children.map((child) => (
          <CommentItem
            key={child.id}
            node={child}
            depth={depth + 1}
            refresh={refresh}
            startupId={startupId}
          />
        ))}
    </div>
  )
}
