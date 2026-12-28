import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ComponentProps, ReactElement, ReactNode, Ref } from "react";
import { flushSync } from "react-dom";
import { Slot } from "@radix-ui/react-slot";
import * as Tooltip from "@radix-ui/react-tooltip";
import { SteadyIconButton } from "./button";
import { useSteadyPortalTheme } from "../tokens/theme";
import "../generated/overlay-styles.generated.css";

type TriggerProps = Omit<ComponentProps<"button">, "color">;
function createTooltipBinding() {
  let element: HTMLElement | null = null,
    props: TriggerProps | undefined;
  const listeners = new Set<() => void>(),
    notify = () => listeners.forEach((listener) => listener());
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getElement: () => element,
    getProps: () => props,
    setElement: (next: HTMLElement | null) => {
      element = next;
      notify();
    },
    publish: (next: TriggerProps | undefined) => {
      props = next;
      notify();
    },
  };
}
type TooltipBinding = ReturnType<typeof createTooltipBinding>;
function TooltipTriggerBridge({
  binding,
  ref,
  ...props
}: { binding: TooltipBinding; ref?: Ref<HTMLElement> } & TriggerProps) {
  const element = useSyncExternalStore(
    binding.subscribe,
    binding.getElement,
    binding.getElement,
  );
  useImperativeHandle(ref, () => element!, [element]);
  useLayoutEffect(() => {
    binding.publish(props);
    return () => binding.publish(undefined);
  }, [binding, props]);
  return null;
}
function LazyTooltipTrigger({
  binding,
  children,
  activate,
}: {
  binding: TooltipBinding;
  children: ReactElement;
  activate: () => void;
}) {
  const props = useSyncExternalStore(
      binding.subscribe,
      binding.getProps,
      binding.getProps,
    ),
    element = useSyncExternalStore(
      binding.subscribe,
      binding.getElement,
      binding.getElement,
    ),
    firstMove = useRef(false);
  useLayoutEffect(() => {
    const describedBy = props?.["aria-describedby"];
    if (!element || describedBy == null) return;
    const previous = element.getAttribute("aria-describedby"),
      combined = [
        ...new Set(`${previous ?? ""} ${describedBy}`.trim().split(/\s+/)),
      ].join(" ");
    element.setAttribute("aria-describedby", combined);
    return () => {
      if (element.getAttribute("aria-describedby") === combined) {
        if (previous === null) element.removeAttribute("aria-describedby");
        else element.setAttribute("aria-describedby", previous);
      }
    };
  }, [element, props]);
  return (
    <Slot
      data-state="closed"
      {...props}
      ref={binding.setElement}
      onPointerMoveCapture={() => {
        if (!binding.getProps()) firstMove.current = true;
        activate();
      }}
      onPointerDownCapture={activate}
      onPointerMove={(event) => {
        if (firstMove.current) {
          firstMove.current = false;
          return;
        }
        props?.onPointerMove?.(event as React.PointerEvent<HTMLButtonElement>);
      }}
      onFocus={
        props?.onFocus ??
        ((event) => {
          const target = event.currentTarget;
          queueMicrotask(() => {
            if (!event.defaultPrevented && target.matches(":focus-within")) {
              activate();
              flushSync(() =>
                binding
                  .getProps()
                  ?.onFocus?.(event as React.FocusEvent<HTMLButtonElement>),
              );
            }
          });
        })
      }
    >
      {children}
    </Slot>
  );
}
export type SourceTooltipAnchorProps = {
  children: ReactElement;
  content?: ReactNode;
  shortcut?: ReactNode;
  disabled?: boolean;
  openDelay?: number;
  side?: ComponentProps<typeof Tooltip.Content>["side"];
  sideOffset?: number;
  align?: ComponentProps<typeof Tooltip.Content>["align"];
  alignOffset?: number;
  maxWidth?: number | "none";
  interactive?: boolean;
  requiresFocus?: boolean;
  contentClassName?: string;
};
/** slpy.m: one lazy trigger bridge shared by menu, summary slots and icon tips. */
export function SourceTooltipAnchor({
  children,
  content,
  shortcut,
  disabled = false,
  openDelay = 150,
  side,
  sideOffset,
  align,
  alignOffset = 0,
  maxWidth = 320,
  interactive = false,
  requiresFocus = false,
  contentClassName = "",
}: SourceTooltipAnchorProps) {
  const [requestedOpen, setOpen] = useState(false),
    [active, setActive] = useState(false),
    [binding] = useState(createTooltipBinding),
    theme = useSteadyPortalTheme(),
    pointerDown = useRef(false),
    contentRef = useRef<HTMLDivElement>(null);
  const unavailable = disabled || content == null,
    open = !unavailable && requestedOpen;
  const activate = () => {
    if (!active) flushSync(() => setActive(true));
  };
  const changeOpen = (next: boolean) => {
    if (next && unavailable) return;
    if (next || !pointerDown.current) {
      if (
        interactive &&
        !next &&
        contentRef.current?.contains(
          contentRef.current.ownerDocument.activeElement,
        )
      )
        binding.getElement()?.focus();
      setOpen(next);
    }
  };
  useEffect(() => {
    if (unavailable) setOpen(false);
  }, [unavailable]);
  useEffect(() => {
    if (!open) return;
    const dismiss = () => setOpen(false);
    window.addEventListener("blur", dismiss);
    window.addEventListener("oai:dismiss-tooltips", dismiss);
    return () => {
      window.removeEventListener("blur", dismiss);
      window.removeEventListener("oai:dismiss-tooltips", dismiss);
    };
  }, [open]);
  return (
    <>
      <LazyTooltipTrigger binding={binding} activate={activate}>
        {children}
      </LazyTooltipTrigger>
      {active && (
        <Tooltip.Provider>
          <Tooltip.Root
            open={open}
            onOpenChange={changeOpen}
            delayDuration={openDelay}
            disableHoverableContent={!interactive}
          >
            <Tooltip.Trigger
              asChild
              onFocus={(event) => {
                if (!event.target.matches(":focus-visible"))
                  event.preventDefault();
              }}
              onPointerMove={
                requiresFocus ? (event) => event.preventDefault() : undefined
              }
              onPointerDown={(event) => {
                if (!event.defaultPrevented && event.button === 0) {
                  pointerDown.current = true;
                  queueMicrotask(() => {
                    pointerDown.current = false;
                  });
                }
              }}
            >
              <TooltipTriggerBridge binding={binding} />
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <div {...theme} style={{ ...theme.style, display: "contents" }}>
                <Tooltip.Content
                  ref={contentRef}
                  className={"cx-tooltip " + contentClassName}
                  side={side}
                  sideOffset={sideOffset ?? 2}
                  align={align}
                  alignOffset={alignOffset}
                  collisionPadding={8}
                  hideWhenDetached
                  data-default-side-offset={sideOffset == null}
                  data-interactive={interactive}
                  data-tooltip-keyboard-navigation={interactive || undefined}
                  style={{
                    maxWidth:
                      maxWidth === "none"
                        ? "none"
                        : `min(${maxWidth}px, var(--radix-tooltip-content-available-width))`,
                  }}
                  onEscapeKeyDown={(event) => event.stopPropagation()}
                  onBlur={(event) => {
                    if (
                      interactive &&
                      !event.currentTarget.contains(event.relatedTarget) &&
                      !binding.getElement()?.contains(event.relatedTarget)
                    )
                      setOpen(false);
                  }}
                  onKeyDown={(event) => {
                    if (
                      !interactive ||
                      event.key !== "Tab" ||
                      event.altKey ||
                      event.ctrlKey ||
                      event.metaKey ||
                      event.defaultPrevented
                    )
                      return;
                    const targets = [
                      ...event.currentTarget.querySelectorAll<HTMLElement>(
                        'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
                      ),
                    ];
                    if (
                      event.target ===
                      (event.shiftKey ? targets[0] : targets.at(-1))
                    ) {
                      binding.getElement()?.focus({ preventScroll: true });
                      if (event.shiftKey) event.preventDefault();
                      else setOpen(false);
                    }
                  }}
                >
                  {shortcut ? (
                    <div className="cx-tooltip-shortcut-layout">
                      <div className="cx-tooltip-copy">{content}</div>
                      <kbd className="cx-tooltip-shortcut">{shortcut}</kbd>
                    </div>
                  ) : (
                    content
                  )}
                </Tooltip.Content>
              </div>
            </Tooltip.Portal>
          </Tooltip.Root>
        </Tooltip.Provider>
      )}
    </>
  );
}
export function SourceTooltip({
  label,
  icon,
  text,
  shortcut,
}: {
  label: string;
  icon: ReactNode;
  text: string;
  shortcut?: string;
}) {
  return (
    <SourceTooltipAnchor content={text} shortcut={shortcut}>
      <SteadyIconButton label={label} icon={icon} />
    </SourceTooltipAnchor>
  );
}
