type Style = Record<string, string | number>;
type Element = { type: string; props: Record<string, unknown> };
type Child = Element | string | undefined;

/** satori が受け取る React 互換の要素を作る。 */
export const h = (type: string, props: Record<string, unknown> & { style?: Style }, ...children: Child[]): Element => {
  const kids = children.filter((child) => child !== undefined);
  return { type, props: { ...props, children: kids.length === 1 ? kids[0] : kids } };
};
