# Comments

## Node Shape
```ts
interface CommentNode {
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
```

`body` is `null` when a comment has been soft deleted. Deleted parents remain in the tree so replies stay visible.

## Sorting & Pagination
`getCommentsTree(startupId, { sort, limit, cursor })` sorts by:
- `top` – score descending
- `new` – newest first
- `old` – oldest first

Results include `nextCursor` for cursor based pagination. Pass that value back as `cursor` to fetch the next page.

## UX States
- Pending actions disable buttons.
- Deleted comments render a `[deleted]` placeholder.
- Votes optimistically update the score; clicking the same vote removes it.

## Testing
```
npm run lint
npm run test
npx playwright test tests/e2e/comments.spec.ts
```
