// smallest number of typos needed to find word q somewhere inside word w
function typos(q, w) {
  let row = Array(w.length + 1).fill(0)
  for (let i = 1; i <= q.length; i++) {
    const next = [i]
    for (let j = 1; j <= w.length; j++) next[j] = Math.min(row[j - 1] + (q[i - 1] !== w[j - 1]), row[j] + 1, next[j - 1] + 1)
    row = next
  }
  return Math.min(...row)
}
// exact matches first; only when there are none, forgive spelling mistakes ("dopin" finds "dolphin")
export function search(list, find) {
  const q = find.trim().toLowerCase()
  const exact = list.filter(g => g.text.includes(q))
  if (exact.length) return exact
  const words = q.split(/\s+/)
  return list.filter(g => {
    const have = g.text.split(/[\s()[\],-]+/)
    return words.every(a => have.some(w => typos(a, w) <= (a.length < 4 ? 0 : a.length < 5 ? 1 : 2)))
  })
}
