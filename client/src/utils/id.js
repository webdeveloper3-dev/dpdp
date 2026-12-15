export function nextId(items, field, prefix, pad = 2) {
  const maxNum = (items || []).reduce((max, item) => {
    const m = String(item?.[field] || "").match(new RegExp(`^${prefix}(\\d+)$`));
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0);
  return prefix + (maxNum + 1).toString().padStart(pad, "0");
}
