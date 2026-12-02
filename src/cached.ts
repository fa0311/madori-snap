/** load の結果(Promise)を ttlMs の間だけ使い回す。失敗した Promise は次の呼び出しで捨てる。 */
export const createCached = <T>(load: () => Promise<T>, ttlMs: number) => {
  let entry: { at: number; value: Promise<T> } | undefined;
  return () => {
    const now = Date.now();
    if (entry && now - entry.at < ttlMs) return entry.value;
    const value = load();
    entry = { at: now, value };
    value.catch(() => {
      if (entry?.value === value) entry = undefined;
    });
    return value;
  };
};
