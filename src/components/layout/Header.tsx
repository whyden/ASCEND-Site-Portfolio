"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import { ArrowUpRight, Mark } from "@/components/brand/Logo";
import { TransitionLink } from "@/components/fx/TransitionLink";
import { basePath, nav, pagePath } from "@/config/site";
import { pauseScroll, resumeScroll, scrollToId } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/motion";

const links = [
  { href: "/", label: "Вернуться в начало" },
  ...nav,
  { href: "/#contact", label: "Контакты" },
];

function revealSection(id: string) {
  const section = document.getElementById(id);
  if (!section || prefersReducedMotion()) return;
  // Keep the sticky section and its scroll measurements in place.
  const content = section.querySelector(".wrap, .studio-stage") ?? section;
  content.animate([
    { opacity: 0, translate: "0 26px" },
    { opacity: 1, translate: "0 0" },
  ], { delay: 220, duration: 780, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
}

export function Header() {
  const pathname = pagePath(usePathname());
  const menu = useRef<HTMLDialogElement>(null);
  const destination = useRef("");

  function close() {
    if (!menu.current?.open) return;
    menu.current.close();
    resumeScroll();
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const [path, id] = href.split("#");
    if (path !== "/") return close();
    if (!id) {
      event.preventDefault();
      close();
      if (pathname === "/") {
        window.history.replaceState(null, "", `${basePath}/`);
        window.location.reload();
      } else {
        // Full reload to land cleanly in the open Hero Section on the home page.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`${basePath}/#hero`);
      }
      return;
    }
    if (pathname !== "/") {
      // Keep the panel over the route change until the home page mounts.
      destination.current = id;
      return;
    }
    event.preventDefault();
    close();
    window.history.replaceState(window.history.state, "", event.currentTarget.href);
    scrollToId(id, true);
    revealSection(id);
  }

  useEffect(() => {
    const dialog = menu.current;
    if (pathname === "/" && destination.current) revealSection(destination.current);
    destination.current = "";
    return () => {
      if (dialog?.open) {
        dialog.close();
        resumeScroll();
      }
    };
  }, [pathname]);

  return (
    <>
      <button className="corner-menu" type="button" aria-haspopup="dialog" aria-controls="navigation"
        onClick={() => {
          menu.current?.showModal();
          pauseScroll();
        }}>
        <span>Меню</span>
      </button>
      <dialog id="navigation" ref={menu} className="site-menu" aria-label="Меню"
        onCancel={event => { event.preventDefault(); close(); }}>
        <button type="button" className="corner-menu" onClick={close}><span>Закрыть</span></button>
        <Mark className="menu-relief" aria-hidden="true" />
        <nav aria-label="Основная навигация">
          {links.map(({ href, label }) => (
            <TransitionLink key={href} href={href} onClick={event => navigate(event, href)}
              aria-current={href === "/cases" && pathname === href ? "page" : undefined}>
              {href === "/" && <Mark aria-hidden="true" />}
              {label}
              {href === "/cases" && <ArrowUpRight aria-hidden="true" />}
            </TransitionLink>
          ))}
        </nav>
      </dialog>
    </>
  );
}
