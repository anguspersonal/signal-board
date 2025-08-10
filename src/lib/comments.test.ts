import { buildCommentTree, CommentNode } from './comment-utils'

describe('buildCommentTree', () => {
  const base = (overrides: Partial<CommentNode>): CommentNode => ({
    id: overrides.id || Math.random().toString(),
    parent_comment_id: overrides.parent_comment_id ?? null,
    body: overrides.body !== undefined ? overrides.body : 'body',
    created_at: overrides.created_at || new Date().toISOString(),
    updated_at: overrides.updated_at ?? null,
    is_deleted: overrides.is_deleted ?? false,
    user: overrides.user ?? null,
    score: overrides.score ?? 0,
    my_vote: overrides.my_vote ?? 0,
    children: [],
  })

  it('nests children under their parents', () => {
    const flat: CommentNode[] = [
      base({ id: '1' }),
      base({ id: '2', parent_comment_id: '1' }),
      base({ id: '3', parent_comment_id: '2' }),
    ]

    const tree = buildCommentTree(flat)
    expect(tree).toHaveLength(1)
    expect(tree[0].children[0].id).toBe('2')
    expect(tree[0].children[0].children[0].id).toBe('3')
  })

  it('keeps children even if parent is deleted', () => {
    const flat: CommentNode[] = [
      base({ id: '1', is_deleted: true, body: null }),
      base({ id: '2', parent_comment_id: '1' }),
    ]
    const tree = buildCommentTree(flat)
    expect(tree[0].is_deleted).toBe(true)
    expect(tree[0].body).toBeNull()
    expect(tree[0].children[0].id).toBe('2')
  })
})
