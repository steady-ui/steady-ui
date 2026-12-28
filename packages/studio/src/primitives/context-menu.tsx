import {
  Fragment,
  cloneElement,
  createElement,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  ComponentProps,
  ComponentType,
  MouseEvent as ReactMouseEvent,
  ReactElement,
  ReactNode,
} from "react";
import * as ContextMenu from "@radix-ui/react-context-menu";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import {
  MenuCheckboxItem,
  MenuContent,
  MenuFlyout,
  MenuItem,
  MenuTitle,
  MenuSeparator,
} from "./menu-primitives";
import { SourceTooltipAnchor } from "./tooltip";
import { SourceLoadingIndicator } from "../tokens/loading-icon";
import { useSteadyPortalTheme } from "../tokens/theme";
import assets from "../generated/menu-assets.generated.json";
import "../tokens/tokens.css";
import "../generated/menu-styles.generated.css";

export type SteadyContextMenuMessage = { id: string; defaultMessage?: string };
export type SteadyContextMenuItem = {
  id: string;
  label?: ReactNode;
  message?: SteadyContextMenuMessage;
  messageValues?: Record<string, unknown>;
  type?: "separator" | "label" | "checkbox" | "radio";
  enabled?: boolean;
  checked?: boolean;
  busy?: boolean;
  tone?: "default" | "danger";
  icon?: ReactNode | ComponentType;
  nativeIcon?: string;
  accelerator?: string;
  nativeRole?: string;
  tooltipMessage?: SteadyContextMenuMessage;
  tooltipMessageValues?: Record<string, unknown>;
  tooltipText?: ReactNode;
  submenu?: readonly SteadyContextMenuItem[];
  href?: string;
  closeOnSelect?: boolean;
  selectAfterClose?: boolean;
  onSelect?: () => void;
  onClick?: ComponentProps<"div">["onClick"];
  onSelectWhileOpen?: () => void | Promise<void>;
  renderWithPresentation?: (
    render: (overrides?: Partial<SteadyContextMenuItem>) => ReactNode,
  ) => ReactNode;
};
export type SteadyNativeMenuItem = {
  id: string;
  type?: "separator" | "radio";
  checked?: boolean;
  label: string;
  icon?: string;
  accelerator?: string;
  role?: string;
  enabled: boolean;
  toolTip?: string;
  submenu?: SteadyNativeMenuItem[];
};
export type SteadyNativeMenuHost = {
  showContextMenu: (
    items: SteadyNativeMenuItem[],
    position: { x: number; y: number },
  ) => Promise<{ id?: string } | undefined>;
};
export type SteadyContextMenuDropdown = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus: (event: Event) => void;
  triggerButton: ReactElement;
  modal?: boolean;
  modalBackdropClassName?: string;
  align?: "start" | "center" | "end";
  contentWidth: "menu" | "menuWide" | "panel" | "panelWide";
  onOpenAutoFocus?: (event: Event) => void;
  children: ReactNode;
  items: readonly SteadyContextMenuItem[];
  onSelect: (item: SteadyContextMenuItem, event: Event) => void;
  renderItemContent: (item: SteadyContextMenuItem) => ReactNode;
  renderSubmenu: (
    item: SteadyContextMenuItem,
    onSelect?: (item: SteadyContextMenuItem, event: Event) => void,
  ) => ReactNode;
};
export type SteadyContextMenuProps = {
  children: ReactElement;
  items?: readonly SteadyContextMenuItem[];
  getItems?: () =>
    readonly SteadyContextMenuItem[] | Promise<readonly SteadyContextMenuItem[]>;
  trigger?: "contextmenu" | "click";
  nativeHost?: SteadyNativeMenuHost;
  disableNative?: boolean;
  preserveBrowserContextMenu?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onAfterClose?: () => void;
  onBeforeOpen?: () => void | Promise<void>;
  awaitBeforeOpen?: boolean;
  loadingMessage?: SteadyContextMenuMessage;
  align?: "start" | "center" | "end";
  contentWidth?: "menu" | "menuWide" | "panel" | "panelWide";
  modal?: boolean;
  defaultOpenSubmenuId?: string;
  shortcuts?: Readonly<Record<string, string | undefined>>;
  windowZoom?: number;
  platform?: "macOS" | "windows" | "linux";
  formatMessage?: (
    message: SteadyContextMenuMessage,
    values?: Record<string, unknown>,
  ) => string;
  renderItem?: (
    item: SteadyContextMenuItem,
    onSelect: (item: SteadyContextMenuItem, event: Event) => void,
  ) => ReactNode;
  renderDropdown?: (props: SteadyContextMenuDropdown) => ReactNode;
  onError?: (error: unknown) => void;
};
type PreparedItem = SteadyContextMenuItem & {
  nativeLabel: string;
  nativeTooltip?: string;
  submenu?: PreparedItem[];
};
const classes = (...values: unknown[]) => values.filter(Boolean).join(" ");
const surface =
  "z-50 m-px flex min-w-[180px] flex-col rounded-2xl bg-surface-elevated-secondary p-[var(--app-menu-gutter,var(--spacing))] text-default shadow-lg ring-[0.5px] ring-border select-none";
const itemClass =
  "outline-hidden flex min-h-[var(--app-menu-item-height,0px)] items-center justify-center rounded-xl p-[var(--app-menu-item-padding,calc(var(--spacing)*1.5))] text-sm cursor-interaction hover:bg-secondary-ghost-hover focus:bg-secondary-ghost-hover";
function shortcutKeys(value: string | undefined, mac: boolean) {
  return value
    ?.split("+")
    .map((key) =>
      key === "CmdOrCtrl" || key === "CommandOrControl"
        ? mac
          ? "Meta"
          : "Control"
        : key === "Command" || key === "Cmd"
          ? "Meta"
          : key === "Ctrl"
            ? "Control"
            : key === "Option"
              ? "Alt"
              : key,
    )
    .join("+");
}
/** jDEJ.X: platform modifier order and multi-stroke accelerator labels. */
export function formatSteadyAccelerator(
  value: string,
  mac = typeof navigator !== "undefined" &&
    navigator.platform.startsWith("Mac"),
  linux = !mac &&
    typeof navigator !== "undefined" &&
    navigator.platform.startsWith("Linux"),
): string {
  const paired: Record<string, string> = {
    "LeftOption+RightOption": "⌥ + ⌥",
    "LeftAlt+RightAlt": "⌥ + ⌥",
    "LeftCommand+RightCommand": "⌘ + ⌘",
    "LeftCmd+RightCmd": "⌘ + ⌘",
    "LeftMeta+RightMeta": "⌘ + ⌘",
    "LeftShift+RightShift": "⇧ + ⇧",
  };
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((chord) => {
      if (mac && paired[chord]) return paired[chord];
      const modifiers = new Set<string>(),
        keys: string[] = [];
      for (const key of chord.split("+").filter(Boolean)) {
        if (key === "CmdOrCtrl") modifiers.add(mac ? "Command" : "Ctrl");
        else if (["Command", "Cmd", "Super"].includes(key))
          modifiers.add(mac ? "Command" : linux ? "Super" : "Win");
        else if (["Control", "Ctrl"].includes(key)) modifiers.add("Ctrl");
        else if (["Alt", "Option"].includes(key)) modifiers.add("Alt");
        else if (key === "Shift") modifiers.add("Shift");
        else keys.push(key);
      }
      if (
        mac &&
        keys.length === 1 &&
        keys[0] === "/" &&
        modifiers.has("Shift")
      ) {
        modifiers.delete("Shift");
        keys[0] = "?";
      }
      const keyLabels: Record<string, string> = {
        Enter: "⏎",
        Escape: "Esc",
        Left: "←",
        Right: "→",
        Up: "↑",
        Down: "↓",
        LeftOption: mac ? "Left ⌥" : "Left Alt",
        RightOption: mac ? "Right ⌥" : "Right Alt",
        DoubleOption: mac ? "⌥ + ⌥" : "Double Option",
        OptionTapHold: "⌥ ⌥",
        LeftCommand: mac ? "Left ⌘" : linux ? "Left Super" : "Left Win",
        RightCommand: mac ? "Right ⌘" : linux ? "Right Super" : "Right Win",
        DoubleCommand: mac ? "⌘ + ⌘" : "Double Command",
        LeftControl: mac ? "Left ⌃" : "Left Control",
        RightControl: mac ? "Right ⌃" : "Right Control",
        LeftShift: mac ? "Left ⇧" : "Left Shift",
        RightShift: mac ? "Right ⇧" : "Right Shift",
        DoubleShift: mac ? "⇧ + ⇧" : "Double Shift",
        Dictation: "F5",
        Fn: "Fn",
        MouseBack: "Mouse Back",
        MouseForward: "Mouse Forward",
      };
      const text = keys
        .map((key) => (mac && key === "Plus" ? "+" : (keyLabels[key] ?? key)))
        .join("+");
      if (mac) {
        const glyphs: Record<string, string> = {
          Ctrl: "⌃",
          Alt: "⌥",
          Shift: "⇧",
          Command: "⌘",
        };
        return (
          ["Ctrl", "Alt", "Shift", "Command"]
            .filter((key) => modifiers.has(key))
            .map((key) => glyphs[key])
            .join("") + text
        );
      }
      return [
        ...["Ctrl", "Alt", "Shift", "Cmd", "Super", "Win"].filter((key) =>
          modifiers.has(key),
        ),
        text,
      ]
        .filter(Boolean)
        .join("+");
    })
    .join(" ");
}
const nativeIconCache = new WeakMap<ComponentType, string>();
function nativeIcon(item: SteadyContextMenuItem) {
  if (item.nativeIcon != null) return item.nativeIcon;
  if (typeof item.icon === "string") return item.icon;
  if (typeof item.icon !== "function") return undefined;
  const icon = item.icon as ComponentType & {
    createElement?: (document: Document) => Element;
  };
  if (!icon.createElement) return undefined;
  let uri = nativeIconCache.get(icon);
  if (!uri) {
    uri = `data:image/svg+xml;utf8,${encodeURIComponent(new XMLSerializer().serializeToString(icon.createElement(document)))}`;
    nativeIconCache.set(icon, uri);
  }
  return uri;
}
function ItemContent({
  item,
  reserveIcon = false,
  showCheckbox = false,
  showChevron = false,
  shortcut,
  icon: itemIcon = item.icon,
}: {
  item: PreparedItem;
  reserveIcon?: boolean;
  showCheckbox?: boolean;
  showChevron?: boolean;
  shortcut?: string;
  icon?: SteadyContextMenuItem["icon"];
}) {
  let icon: ReactNode =
    typeof itemIcon === "function" ? createElement(itemIcon) : itemIcon;
  if (
    typeof icon === "string" &&
    icon &&
    !icon.startsWith("data:image/svg+xml")
  )
    icon = (
      <img className="icon-sm shrink-0 object-contain" alt="" src={icon} />
    );
  const leading = (content: ReactNode) => (
    <span className="cx-menu-leading" data-leading-icon-slot="menu">
      {content}
    </span>
  );
  return (
    <span className="flex w-full items-center gap-1.5">
      {showCheckbox
        ? leading(
            item.checked ? (
              <svg {...assets.check.svg} aria-hidden className="icon-xs">
                <path {...assets.check.path} />
              </svg>
            ) : null,
          )
        : null}
      {itemIcon || (reserveIcon && !showCheckbox)
        ? leading(
            icon != null && typeof icon !== "string" ? (
              icon
            ) : (
              <span
                aria-hidden
                className={classes("icon-sm shrink-0", icon && "bg-current")}
                style={
                  typeof icon === "string"
                    ? {
                        maskImage: `url("${icon}")`,
                        maskPosition: "center",
                        maskRepeat: "no-repeat",
                        maskSize: "contain",
                      }
                    : undefined
                }
              />
            ),
          )
        : null}
      <span className="truncate">{item.label ?? item.nativeLabel}</span>
      {shortcut == null ? null : (
        <span
          aria-hidden
          className="ms-auto shrink-0 text-xs text-codex-description"
        >
          {shortcut}
        </span>
      )}
      {showChevron ? (
        <svg
          {...assets.contextChevron.svg}
          data-rtl-flip=""
          className="icon-xs ms-auto opacity-50"
        >
          <path {...assets.contextChevron.path} />
        </svg>
      ) : null}
    </span>
  );
}
/** Shared preparation/abort/selection state machine for browser and native
 * context-menu presentation. Native transport and message resolution are explicit hosts. */
export function SteadyContextMenu({
  children,
  items = [],
  getItems,
  trigger = "contextmenu",
  nativeHost,
  disableNative = false,
  preserveBrowserContextMenu: _preserve,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  onCloseAutoFocus,
  onAfterClose,
  onBeforeOpen,
  awaitBeforeOpen = true,
  loadingMessage,
  align,
  contentWidth = "menu",
  modal,
  defaultOpenSubmenuId,
  shortcuts,
  windowZoom = 1,
  platform = typeof navigator !== "undefined" &&
  navigator.platform.startsWith("Mac")
    ? "macOS"
    : typeof navigator !== "undefined" && navigator.platform.startsWith("Linux")
      ? "linux"
      : "windows",
  formatMessage = (message) => message.defaultMessage ?? message.id,
  renderItem,
  renderDropdown,
  onError,
}: SteadyContextMenuProps) {
  const [mode, setMode] = useState<"dropdown" | "native" | null>(
      defaultOpen ? "dropdown" : null,
    ),
    [resolved, setResolved] = useState<PreparedItem[]>(),
    [pendingAction, setPendingAction] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null),
    selectAfterClose = useRef<(() => void) | undefined>(undefined),
    theme = useSteadyPortalTheme(),
    mac = platform === "macOS",
    native = disableNative ? undefined : nativeHost;
  const prepare = (rows: readonly SteadyContextMenuItem[]): PreparedItem[] =>
    rows.map((item) => ({
      ...item,
      nativeLabel:
        item.type === "separator"
          ? ""
          : typeof item.label === "string"
            ? item.label
            : item.message
              ? formatMessage(item.message, item.messageValues)
              : item.id,
      nativeTooltip: item.tooltipMessage
        ? formatMessage(item.tooltipMessage, item.tooltipMessageValues)
        : typeof item.tooltipText === "string"
          ? item.tooltipText
          : undefined,
      submenu: item.submenu ? prepare(item.submenu) : undefined,
    }));
  const prepared =
      getItems && resolved !== undefined ? resolved : prepare(items),
    visible = mode !== "native" && (controlled ?? mode === "dropdown");
  const afterCloseRef = useRef(onAfterClose);
  afterCloseRef.current = onAfterClose;
  const after = (controller: AbortController | null) => {
    if (controller && request.current === controller) {
      request.current = null;
      afterCloseRef.current?.();
    }
  };
  const begin = () => {
    request.current?.abort();
    selectAfterClose.current = undefined;
    setPendingAction(null);
    const next = new AbortController();
    request.current = next;
    return next;
  };
  useEffect(
    () => () => {
      const active = request.current;
      active?.abort();
      selectAfterClose.current = undefined;
      after(active);
    },
    [],
  );
  const close = () => {
    setMode(null);
    onOpenChange?.(false);
    request.current?.abort();
  };
  const fail = (controller: AbortController, error: unknown) => {
    if (controller.signal.aborted) return;
    onError?.(error);
    controller.abort();
    if (
      (!native && trigger === "contextmenu") ||
      (trigger === "click" && loadingMessage != null)
    ) {
      setResolved([]);
      setMode(null);
      onOpenChange?.(false);
    }
  };
  const accept = (
    rows: readonly SteadyContextMenuItem[],
    controller: AbortController,
  ) => {
    if (controller.signal.aborted) return [];
    const result = prepare(rows);
    if (getItems) setResolved(result);
    if (
      (!native && trigger === "contextmenu") ||
      (trigger === "click" && loadingMessage != null && rows.length === 0)
    ) {
      setMode(rows.length ? "dropdown" : null);
      if (!rows.length) onOpenChange?.(false);
    }
    return result;
  };
  const retrieve = (
    controller: AbortController,
    wait = false,
  ): PreparedItem[] | Promise<PreparedItem[]> => {
    if (controller.signal.aborted) return [];
    const result = getItems ? getItems() : items;
    if (result && "then" in result) {
      if (wait)
        return Promise.resolve(result).then((rows) => accept(rows, controller));
      const fallback = !native && items.length ? items : undefined;
      setResolved(
        prepare(
          fallback ??
            (loadingMessage
              ? [
                  {
                    id: "context-menu-loading",
                    message: loadingMessage,
                    enabled: false,
                  },
                ]
              : []),
        ),
      );
      if (fallback) setMode("dropdown");
      const pending = new AbortController();
      const cancel = () => {
        controller.abort();
        setMode(null);
        onOpenChange?.(false);
      };
      if (
        !native &&
        trigger === "contextmenu" &&
        !loadingMessage &&
        !fallback
      ) {
        const options = { capture: true, signal: pending.signal };
        document.addEventListener("pointerdown", cancel, options);
        document.addEventListener("contextmenu", cancel, options);
        document.addEventListener(
          "keydown",
          (event) => {
            if (event.key === "Escape") cancel();
          },
          options,
        );
        window.addEventListener("blur", cancel, { signal: pending.signal });
      }
      controller.signal.addEventListener("abort", () => pending.abort(), {
        once: true,
      });
      Promise.resolve(result)
        .then((rows) => accept(rows, controller))
        .catch((error) => fail(controller, error))
        .finally(() => pending.abort());
      return [];
    }
    return accept(result, controller);
  };
  const refresh = (controller: AbortController, wait = false) => {
    if (awaitBeforeOpen) {
      const task = onBeforeOpen?.();
      if (task != null)
        Promise.resolve(task)
          .then(() => retrieve(controller, wait))
          .catch((error) => fail(controller, error));
      return retrieve(controller, wait);
    }
    const result = retrieve(controller, wait),
      task = onBeforeOpen?.();
    if (task != null)
      Promise.resolve(task)
        .then(() => retrieve(controller, wait))
        .catch((error) => fail(controller, error));
    return result;
  };
  const change = (next: boolean) => {
    if (!next) {
      close();
      return;
    }
    const controller = begin();
    setMode("dropdown");
    onOpenChange?.(true);
    try {
      refresh(controller);
    } catch (error) {
      fail(controller, error);
    }
  };
  const select = (item: SteadyContextMenuItem, event: Event) => {
    if (item.enabled === false) event.preventDefault();
    else if (item.selectAfterClose) selectAfterClose.current = item.onSelect;
    else item.onSelect?.();
  };
  const focusState = useRef({ mode, visible, onCloseAutoFocus });
  focusState.current = { mode, visible, onCloseAutoFocus };
  const closeFocus = (event: Event) => {
    if (focusState.current.mode === "native") {
      event.preventDefault();
      return;
    }
    const queued = selectAfterClose.current;
    selectAfterClose.current = undefined;
    if (queued) {
      event.preventDefault();
      queued();
    }
    focusState.current.onCloseAutoFocus?.(event);
    if (!focusState.current.visible) after(request.current);
  };
  const nativeOpen = async (
    event: ReactMouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>,
  ) => {
    if (!native) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect(),
      position =
        event.type === "contextmenu" && "clientX" in event
          ? { x: event.clientX, y: event.clientY }
          : { x: rect.left, y: rect.bottom };
    document.dispatchEvent(new PointerEvent("pointercancel"));
    const previous = document.activeElement,
      controller = begin(),
      listeners = new AbortController();
    let shown = false;
    const dismiss = () => {
      if (shown) {
        shown = false;
        setMode(null);
        onOpenChange?.(false);
      }
    };
    const abort = () => {
      listeners.abort();
      dismiss();
    };
    controller.signal.addEventListener("abort", abort, { once: true });
    const cancel = () => controller.abort();
    document.addEventListener("pointerdown", cancel, {
      capture: true,
      signal: listeners.signal,
    });
    document.addEventListener("contextmenu", cancel, {
      capture: true,
      signal: listeners.signal,
    });
    document.addEventListener(
      "keydown",
      (event) => {
        if (
          event.key === "Escape" ||
          event.key === "ContextMenu" ||
          (event.key === "F10" && event.shiftKey)
        )
          cancel();
      },
      { capture: true, signal: listeners.signal },
    );
    window.addEventListener("blur", cancel, { signal: listeners.signal });
    try {
      const rows = await (awaitBeforeOpen
        ? (async () => {
            await onBeforeOpen?.();
            return controller.signal.aborted
              ? []
              : accept(await (getItems ? getItems() : items), controller);
          })()
        : refresh(controller, true));
      listeners.abort();
      if (controller.signal.aborted || !rows.length) return;
      shown = true;
      setMode("native");
      onOpenChange?.(true);
      const serialize = (values: PreparedItem[]): SteadyNativeMenuItem[] =>
        values.map((item) => ({
          id: item.id,
          type:
            item.type === "separator" || item.type === "radio"
              ? item.type
              : undefined,
          checked: item.type === "radio" ? item.checked === true : undefined,
          label:
            item.type === "separator"
              ? ""
              : item.type !== "radio" && item.checked === true
                ? `✓ ${item.nativeLabel}`
                : item.nativeLabel,
          icon: nativeIcon(item),
          accelerator: item.accelerator,
          role: item.nativeRole,
          enabled: item.type !== "label" && (item.enabled ?? true),
          toolTip: item.nativeTooltip,
          submenu: item.submenu ? serialize(item.submenu) : undefined,
        }));
      const result = await native.showContextMenu(serialize(rows), position);
      if (controller.signal.aborted) return;
      const find = (
        values: PreparedItem[],
        id: string,
      ): PreparedItem | undefined => {
        for (const item of values)
          if (item.type !== "label" && item.type !== "separator") {
            if (item.id === id) return item;
            const found = item.submenu ? find(item.submenu, id) : undefined;
            if (found) return found;
          }
      };
      const selected = result?.id ? find(rows, result.id) : undefined;
      dismiss();
      const focusEvent = new Event("closeAutoFocus", { cancelable: true });
      if (selected?.selectAfterClose) focusEvent.preventDefault();
      onCloseAutoFocus?.(focusEvent);
      if (
        !focusEvent.defaultPrevented &&
        previous instanceof HTMLElement &&
        previous.isConnected
      )
        previous.focus();
      if (selected?.enabled !== false && selected?.nativeRole == null)
        selected?.onSelect?.();
    } catch (error) {
      fail(controller, error);
    } finally {
      listeners.abort();
      controller.signal.removeEventListener("abort", abort);
      dismiss();
      controller.abort();
      after(controller);
    }
  };
  const original = children.props as ComponentProps<"div">;
  const keyDown: ComponentProps<"div">["onKeyDown"] = (event) => {
    original.onKeyDown?.(event);
    if (
      !event.defaultPrevented &&
      event.target === event.currentTarget &&
      (event.key === "ContextMenu" ||
        (event.key === "F10" && event.shiftKey)) &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      event.stopPropagation();
      if (native) void nativeOpen(event);
      else if (trigger === "click") change(true);
      else {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: rect.left,
            clientY: rect.bottom,
          }),
        );
      }
    }
  };
  const context: ComponentProps<"div">["onContextMenu"] = (event) => {
    original.onContextMenu?.(event);
    event.stopPropagation();
    if (event.defaultPrevented) return;
    if (native) void nativeOpen(event);
    else if (trigger === "click") {
      event.preventDefault();
      change(true);
    } else if (mode === "dropdown") change(true);
  };
  const child = cloneElement(children as ReactElement<ComponentProps<"div">>, {
    ...(native && trigger === "contextmenu"
      ? {}
      : {
          "aria-expanded":
            mode === "native" || (controlled ?? mode === "dropdown"),
        }),
    onContextMenu: context,
    onKeyDown: keyDown,
  });
  if (native && trigger === "contextmenu") return child;
  const renderRows = (
    rows: PreparedItem[],
    click: boolean,
    onSelect = select,
  ): ReactNode =>
    rows.map((item) => {
      const render = (value: PreparedItem): ReactNode => {
        if (value.type === "separator")
          return click ? (
            <MenuSeparator />
          ) : (
            <ContextMenu.Separator className="mx-1 my-[var(--app-menu-separator-gutter,var(--spacing))] border-t border-border/60" />
          );
        if (value.type === "label")
          return <MenuTitle>{value.label ?? value.nativeLabel}</MenuTitle>;
        const reserveIcon = rows.some((item) => item.icon != null),
          shortcut =
            click && shortcuts && Object.hasOwn(shortcuts, value.id)
              ? shortcuts[value.id]
              : value.accelerator == null
                ? undefined
                : formatSteadyAccelerator(
                    value.accelerator,
                    mac,
                    platform === "linux",
                  ),
          content = (
            <ItemContent
              item={value}
              reserveIcon={reserveIcon}
              showCheckbox={
                !click && (value.type === "checkbox" || value.type === "radio")
              }
              shortcut={shortcut}
            />
          );
        if (value.submenu) {
          if (click)
            return (
              <MenuFlyout
                label={<ItemContent item={value} reserveIcon={reserveIcon} />}
                disabled={value.enabled === false}
                defaultOpen={value.id === defaultOpenSubmenuId}
              >
                {renderRows(value.submenu, true, onSelect)}
              </MenuFlyout>
            );
          return (
            <ContextMenu.Sub>
              <ContextMenu.SubTrigger
                className="flex min-h-[var(--app-menu-item-height,0px)] cursor-interaction items-center justify-between gap-1.5 rounded-xl p-[var(--app-menu-item-padding,calc(var(--spacing)*1.5))] text-sm text-default outline-hidden hover:bg-secondary-ghost-hover focus:bg-secondary-ghost-hover data-[state=open]:bg-secondary-ghost-hover"
                disabled={value.enabled === false}
              >
                <ItemContent
                  item={value}
                  reserveIcon={reserveIcon}
                  showChevron
                />
              </ContextMenu.SubTrigger>
              <ContextMenu.Portal>
                <div {...theme} style={{ ...theme.style, display: "contents" }}>
                  <ContextMenu.SubContent
                    className={surface.replace(
                      "min-w-[180px]",
                      "min-w-[200px]",
                    )}
                    alignOffset={-11}
                    collisionPadding={6}
                    style={{ zoom: windowZoom !== 1 ? windowZoom : undefined }}
                  >
                    {renderRows(value.submenu, false)}
                  </ContextMenu.SubContent>
                </div>
              </ContextMenu.Portal>
            </ContextMenu.Sub>
          );
        }
        let rendered: ReactElement;
        if (value.type === "checkbox")
          rendered = click ? (
            <MenuCheckboxItem
              checked={value.checked}
              closeOnSelect={value.closeOnSelect}
              disabled={value.enabled === false}
              aria-keyshortcuts={shortcutKeys(value.accelerator, mac)}
              onSelect={(event) => onSelect(value, event)}
            >
              {value.accelerator == null && value.icon == null
                ? (value.label ?? value.nativeLabel)
                : content}
            </MenuCheckboxItem>
          ) : (
            <ContextMenu.CheckboxItem
              checked={value.checked ?? false}
              disabled={value.enabled === false}
              className={classes(
                "text-default",
                itemClass,
                value.enabled === false && "cursor-default opacity-50",
              )}
              aria-keyshortcuts={shortcutKeys(value.accelerator, mac)}
              onSelect={(event) => onSelect(value, event)}
            >
              {content}
            </ContextMenu.CheckboxItem>
          );
        else if (click)
          rendered = (
            <MenuItem
              disabled={value.enabled === false || pendingAction === value.id}
              aria-busy={pendingAction === value.id || value.busy}
              role={value.type === "radio" ? "menuitemradio" : "menuitem"}
              aria-checked={
                value.type === "radio" ? value.checked === true : undefined
              }
              aria-keyshortcuts={shortcutKeys(value.accelerator, mac)}
              danger={value.tone === "danger"}
              onClick={value.onClick}
              href={value.href}
              trailing={
                value.checked === true ? (
                  <svg
                    {...assets.check.svg}
                    className="icon-xs shrink-0 opacity-75 group-focus:opacity-100 group-hover:opacity-100"
                  >
                    <path {...assets.check.path} />
                  </svg>
                ) : undefined
              }
              onSelect={
                value.onClick
                  ? undefined
                  : (event) => {
                      if (value.onSelectWhileOpen) {
                        event.preventDefault();
                        const controller = request.current;
                        setPendingAction(value.id);
                        void (async () => {
                          try {
                            await value.onSelectWhileOpen?.();
                          } catch (error) {
                            onError?.(error);
                          }
                          if (
                            controller &&
                            !controller.signal.aborted &&
                            request.current === controller
                          )
                            change(false);
                        })();
                      } else onSelect(value, event);
                    }
              }
            >
              <ItemContent
                item={value}
                reserveIcon={reserveIcon}
                shortcut={shortcut}
                icon={
                  pendingAction === value.id ? <SourceLoadingIndicator as="span" /> : value.icon
                }
              />
            </MenuItem>
          );
        else
          rendered = (
            <ContextMenu.Item
              className={classes(
                itemClass,
                value.tone === "danger" ? "text-danger" : "text-default",
                value.enabled === false && "cursor-default opacity-50",
              )}
              onSelect={(event) => onSelect(value, event)}
              aria-disabled={value.enabled === false}
              aria-busy={value.busy}
              role={value.type === "radio" ? "menuitemradio" : "menuitem"}
              aria-checked={
                value.type === "radio" ? value.checked === true : undefined
              }
              aria-keyshortcuts={shortcutKeys(value.accelerator, mac)}
            >
              {content}
            </ContextMenu.Item>
          );
        const tooltip = value.tooltipText ?? value.nativeTooltip;
        return click && value.type !== "checkbox" && !tooltip ? (
          rendered
        ) : (
          <SourceTooltipAnchor content={tooltip}>
            {rendered}
          </SourceTooltipAnchor>
        );
      };
      const custom = click ? renderItem?.(item, select) : undefined,
        node =
          custom ??
          (item.renderWithPresentation
            ? item.renderWithPresentation((overrides) =>
                render(prepare([{ ...item, ...overrides }])[0]),
              )
            : render(item));
      return <Fragment key={item.id}>{node}</Fragment>;
    });
  const openAutoFocus = (event: Event) => {
    const target = event.target;
    if (defaultOpenSubmenuId && target instanceof HTMLElement) {
      const expanded = target.querySelector<HTMLElement>(
        '[role="menuitem"][aria-haspopup="menu"][aria-expanded="true"]',
      );
      if (expanded) {
        event.preventDefault();
        expanded.focus({ preventScroll: true });
      }
    }
  };
  if (trigger === "click" && renderDropdown)
    return renderDropdown({
      open: visible,
      onOpenChange: change,
      onCloseAutoFocus: closeFocus,
      triggerButton: child,
      modal,
      modalBackdropClassName: modal ? "z-50" : undefined,
      align,
      contentWidth,
      onOpenAutoFocus: defaultOpenSubmenuId ? openAutoFocus : undefined,
      children: renderRows(
        controlled && items.length ? prepare(items) : prepared,
        true,
      ),
      items: controlled && items.length ? items : prepared,
      onSelect: select,
      renderItemContent: (item) => (
        <ItemContent
          item={prepare([item])[0]}
          showCheckbox={item.type === "checkbox"}
          shortcut={
            shortcuts && Object.hasOwn(shortcuts, item.id)
              ? shortcuts[item.id]
              : item.accelerator == null
                ? undefined
                : formatSteadyAccelerator(
                    item.accelerator,
                    mac,
                    platform === "linux",
                  )
          }
        />
      ),
      renderSubmenu: (item, onSelect) =>
        item.submenu ? renderRows(prepare(item.submenu), true, onSelect) : null,
    });
  if (trigger === "click")
    return (
      <Dropdown.Root
        open={visible}
        onOpenChange={change}
        modal={modal ?? false}
      >
        <Dropdown.Trigger asChild>{child}</Dropdown.Trigger>
        <MenuContent
          align={align ?? "start"}
          className={
            contentWidth === "menu"
              ? "cx-thread-menu"
              : contentWidth === "menuWide"
                ? "w-60"
                : contentWidth === "panel"
                  ? "w-70"
                  : "w-90"
          }
          onCloseAutoFocus={closeFocus}
          onOpenAutoFocus={defaultOpenSubmenuId ? openAutoFocus : undefined}
        >
          {renderRows(
            controlled && items.length ? prepare(items) : prepared,
            true,
          )}
        </MenuContent>
      </Dropdown.Root>
    );
  return (
    <ContextMenu.Root
      open={controlled ?? mode === "dropdown"}
      onOpenChange={change}
    >
      <ContextMenu.Trigger asChild>{child}</ContextMenu.Trigger>
      {prepared.length > 0 ? (
        <ContextMenu.Portal>
          <div {...theme} style={{ ...theme.style, display: "contents" }}>
            <ContextMenu.Content
              className={surface}
              collisionPadding={6}
              onCloseAutoFocus={closeFocus}
              style={{ zoom: windowZoom !== 1 ? windowZoom : undefined }}
            >
              {renderRows(prepared, false)}
            </ContextMenu.Content>
          </div>
        </ContextMenu.Portal>
      ) : null}
    </ContextMenu.Root>
  );
}
