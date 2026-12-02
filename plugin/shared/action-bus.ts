/** Delivers an action to the first handler that accepts it; otherwise keeps the latest until `flush`. */
export function createActionBus<A>() {
  const handlers = new Set<(a: A) => boolean>();
  let pending: { a: A } | null = null;
  const dispatch = (a: A): boolean => {
    for (const h of handlers) if (h(a)) return true;
    pending = { a };
    return false;
  };
  return {
    dispatch,
    subscribe(h: (a: A) => boolean): () => void {
      handlers.add(h);
      return () => void handlers.delete(h);
    },
    flush(): void {
      if (!pending) return;
      const { a } = pending;
      pending = null;
      dispatch(a);
    },
  };
}
