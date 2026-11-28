/** Substituto de next/link para o protótipo em arquivo único. */
import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { navigate } from "../router";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  children?: ReactNode;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
};

const Link = forwardRef<HTMLAnchorElement, Props>(function Link(
  { href, onClick, prefetch: _p, replace, scroll: _s, ...rest },
  ref,
) {
  return (
    <a
      ref={ref}
      href={"#" + href.replace(/^\/nova/, "")}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate(href, !!replace);
      }}
      {...rest}
    />
  );
});
export default Link;
