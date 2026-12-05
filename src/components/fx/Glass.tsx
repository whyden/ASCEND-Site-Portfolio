import type { ElementType, HTMLAttributes } from "react";

type GlassProps = HTMLAttributes<HTMLElement> & { as?: ElementType };

// Static glass surface. Scroll-driven scenes remain owned by their own components.
export function Glass({ as: Tag = "div", className = "", children, ...rest }: GlassProps) {
  return <Tag className={`glass-surface ${className}`} {...rest}>{children}</Tag>;
}
