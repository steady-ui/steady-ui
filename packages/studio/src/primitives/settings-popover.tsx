import { useImperativeHandle, useLayoutEffect, useState } from "react";
import type { ComponentProps, ReactNode, Ref } from "react";
import { createPortal } from "react-dom";
import * as Popover from "@radix-ui/react-popover";
import { useSteadyConfig } from "../tokens/provider";
import { useSteadyPortalTheme } from "../tokens/theme";
import "../tokens/tokens.css";
import "../generated/overlay-styles.generated.css";

const classes = (...values: unknown[]) =>
  values.flat(Infinity).filter(Boolean).join(" ");
const persistentHosts = new WeakMap<HTMLElement, HTMLDivElement>();
function SettingsPortalHost({
  children,
  container,
  usePersistentHost,
}: {
  children: ReactNode;
  container: HTMLElement;
  usePersistentHost: boolean;
}) {
  const [element] = useState(() => {
    const node = container.ownerDocument.createElement("div");
    node.className = "contents";
    return node;
  });
  useLayoutEffect(() => {
    let host: HTMLElement = container;
    if (usePersistentHost) {
      let shared = persistentHosts.get(container);
      if (!shared) {
        shared = container.ownerDocument.createElement("div");
        shared.className = "contents";
        persistentHosts.set(container, shared);
      }
      if (shared.parentElement !== container) container.appendChild(shared);
      host = shared;
    }
    host.appendChild(element);
  }, [container, element, usePersistentHost]);
  useLayoutEffect(() => () => element.remove(), [element]);
  return createPortal(children, element);
}
export function SteadySettingsPopover({
  open,
  defaultOpen = false,
  onOpenChange,
  registerOpen,
  ...props
}: ComponentProps<typeof Popover.Root> & {
  registerOpen?: () => void | (() => void);
}) {
  const [internal, setInternal] = useState(defaultOpen),
    visible = open ?? internal;
  useLayoutEffect(() => {
    if (visible) return registerOpen?.();
  }, [visible, registerOpen]);
  return (
    <Popover.Root
      {...props}
      open={visible}
      onOpenChange={(next) => {
        if (open === undefined) setInternal(next);
        onOpenChange?.(next);
      }}
    />
  );
}
export function SteadySettingsPopoverTrigger(
  props: ComponentProps<typeof Popover.Trigger>,
) {
  return <Popover.Trigger data-slot="popover-trigger" {...props} />;
}
export function SteadySettingsPopoverAnchor(
  props: ComponentProps<typeof Popover.Anchor>,
) {
  return <Popover.Anchor data-slot="popover-anchor" {...props} />;
}
export function SteadySettingsPopoverTitle({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-title"
      className={classes("font-medium", className)}
      {...props}
    />
  );
}
const sizes = {
  anchor: "w-[var(--radix-popover-trigger-width)]",
  content: "w-fit",
  default: "w-72",
  extraLarge: "w-[408px]",
  large: "w-96",
  menuWide: "w-60",
  railMenu: "w-57",
  wide: "w-160",
  workspace: "w-65",
} as const;
export type SteadySettingsPopoverContentProps = ComponentProps<
  typeof Popover.Content
> & {
  trigger?: Ref<HTMLButtonElement>;
  size?: keyof typeof sizes;
  contentOverflow?: "auto" | "visible";
  disablePadding?: boolean;
  disablePortal?: boolean;
  animation?: "slide-from-left";
  opaque?: boolean;
  portalContainer?: HTMLElement;
  usePersistentHost?: boolean;
  unstyled?: boolean;
  variant?: "default" | "menu" | "comment";
  windowZoom?: number;
  /** EGCJ saved-focus host; omitted outside a managing overlay scope. */
  returnFocusRef?: { current: Element | undefined };
};
/** Shared settings popover content supporting sizing, surface, and portal branches. */
export function SourceSettingsPopoverContent({
  trigger,
  ref,
  side = "bottom",
  align = "start",
  sideOffset,
  size = "default",
  contentOverflow = "auto",
  disablePadding = false,
  disablePortal = false,
  animation,
  opaque = true,
  portalContainer: target,
  usePersistentHost = false,
  unstyled = false,
  variant = "default",
  windowZoom = 1,
  returnFocusRef,
  children,
  className = "",
  style,
  ...props
}: SteadySettingsPopoverContentProps) {
  const config = useSteadyConfig();
  const portalContainer = target ?? config.portalContainer;
  const theme = useSteadyPortalTheme(),
    [content, setContent] = useState<HTMLDivElement | null>(null),
    [offset, setOffset] = useState(0);
  useImperativeHandle(ref, () => content!, [content]);
  useLayoutEffect(() => {
    if (!content || sideOffset != null) return;
    let anchor = typeof trigger === "object" ? trigger?.current : null;
    anchor ??= content.ownerDocument.querySelector<HTMLButtonElement>(
      `[aria-controls="${CSS.escape(content.id)}"]`,
    );
    while (anchor && getComputedStyle(anchor).display === "contents")
      anchor =
        anchor.firstElementChild instanceof HTMLButtonElement
          ? anchor.firstElementChild
          : null;
    const surface = anchor?.closest<HTMLElement>("[data-menu-overlay-surface]");
    if (!anchor || !surface) {
      setOffset(0);
      return;
    }
    const node = anchor,
      measure = () => {
        const a = node.getBoundingClientRect(),
          s = surface.getBoundingClientRect();
        setOffset(
          Math.max(
            0,
            side === "top" || side === "left"
              ? a[side] - s[side]
              : s[side] - a[side],
          ),
        );
      };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(surface);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [content, side, sideOffset, trigger, windowZoom]);
  const [focusHandlers] = useState(() => {
    let previous: HTMLElement | null = null,
      content: HTMLElement | null = null,
      interacted = false;
    return {
      onOpenAutoFocus(event: Event) {
        if (!returnFocusRef) return;
        const target = returnFocusRef.current ?? document.activeElement;
        returnFocusRef.current = undefined;
        previous = target instanceof HTMLElement ? target : null;
        content = event.target instanceof HTMLElement ? event.target : null;
        interacted = false;
      },
      onInteractOutside(event: Event) {
        if (!event.defaultPrevented) interacted = true;
      },
      onCloseAutoFocus(event: Event) {
        if (!returnFocusRef || event.defaultPrevented) return;
        returnFocusRef.current = undefined;
        if (!document.hasFocus()) {
          event.preventDefault();
          return;
        }
        const active = document.activeElement;
        if (
          active === document.body ||
          active === previous ||
          content?.contains(active)
        ) {
          if (
            !interacted &&
            previous?.isConnected &&
            previous !== document.body &&
            !previous.closest("[inert]")
          ) {
            event.preventDefault();
            previous.focus({ preventScroll: true });
          }
        } else event.preventDefault();
      },
    };
  });
  const surface = (
    <div {...theme} style={{ ...theme.style, display: "contents" }}>
      <Popover.Content
        {...props}
        ref={setContent}
        onOpenAutoFocus={(event) => {
          focusHandlers.onOpenAutoFocus(event);
          props.onOpenAutoFocus?.(event);
        }}
        onInteractOutside={(event) => {
          props.onInteractOutside?.(event);
          focusHandlers.onInteractOutside(event);
        }}
        onCloseAutoFocus={(event) => {
          props.onCloseAutoFocus?.(event);
          focusHandlers.onCloseAutoFocus(event);
        }}
        data-slot="popover-content"
        side={side}
        align={align}
        sideOffset={sideOffset ?? 5 + offset}
        collisionPadding={props.collisionPadding ?? 6}
        className={classes(
          animation === "slide-from-left" && "cx-settings-popover-slide",
          !unstyled && [
            "text-default z-50 flex origin-[var(--radix-popover-content-transform-origin)] flex-col outline-hidden",
            contentOverflow === "auto" ? "overflow-y-auto" : "overflow-visible",
            variant === "menu"
              ? [
                  "bg-surface-elevated-secondary text-default shadow-(--shadow-dropdown-overlay) rounded-2xl p-[var(--app-menu-gutter,var(--spacing))]",
                  !disablePadding && "p-2",
                ]
              : [
                  variant === "comment"
                    ? "ring-border-subtle rounded-2xl shadow-lg-stronger ring-1"
                    : "ring-(--color-border-overlay) rounded-xl shadow-(--shadow-popover-overlay) ring-(length:--popover-overlay-ring-width)",
                  !disablePadding && "px-1 py-1",
                  opaque
                    ? "bg-surface-elevated-secondary"
                    : "bg-surface-elevated-secondary/90",
                ],
            sizes[size],
          ],
          className,
        )}
        style={{
          zoom:
            portalContainer == null && windowZoom !== 1
              ? windowZoom
              : undefined,
          maxWidth: `min(calc(var(--radix-popover-content-available-width) / ${windowZoom}), calc((100vw - 16px) / ${windowZoom}))`,
          maxHeight: `min(${size === "railMenu" ? "var(--app-menu-rail-max-height), " : ""}calc(var(--radix-popover-content-available-height) / ${windowZoom}), calc((100vh - 16px) / ${windowZoom}))`,
          ...style,
        }}
      >
        {children}
      </Popover.Content>
    </div>
  );
  if (disablePortal) return surface;
  if (portalContainer)
    return (
      <Popover.Portal container={portalContainer} forceMount={props.forceMount}>
        {surface}
      </Popover.Portal>
    );
  return (
    <Popover.Portal forceMount={props.forceMount}>
      <SettingsPortalHost
        container={document.body}
        usePersistentHost={usePersistentHost}
      >
        {surface}
      </SettingsPortalHost>
    </Popover.Portal>
  );
}
export { SourceSettingsPopoverContent as SteadySettingsPopoverContent };
