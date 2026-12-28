import { useSteadyText } from '../tokens/locale'
import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";
import { SourceButton } from "../primitives/button";
import type { SteadyButtonColor } from "../primitives/button";
import { SourceTooltipAnchor } from "../primitives/overlay-primitives";
import { SteadyMarqueeText } from "../primitives/marquee-text";
import { SteadyContextMenu } from "../primitives/context-menu";
import type { SteadyContextMenuProps } from "../primitives/context-menu";
import assets from "../generated/menu-assets.generated.json";
import "../tokens/tokens.css";
import "../generated/summary-styles.generated.css";

const classes = (...values: unknown[]) =>
  values.flat(Infinity).filter(Boolean).join(" ");
const row =
  "group group/summary-panel-item relative isolate flex min-h-token-button-composer w-full min-w-0 items-center data-[multiline=true]:items-start gap-token-button-composer-gap group-data-[summary-row-density=comfortable]/summary-row-density:gap-2 rounded-sm border-0 bg-transparent px-0 py-1 text-start group-data-[summary-panel-variant=dynamic-isle]/summary-panel:min-h-0 group-data-[summary-panel-variant=dynamic-isle]/summary-panel:text-dynamic-isle-row group-data-[variant=card]/summary-card:min-h-10 group-data-[variant=card]/summary-card:gap-3 group-data-[variant=card]/summary-card:rounded-none group-data-[variant=card]/summary-card:px-3 group-data-[variant=card]/summary-card:py-2 group-data-[variant=card]/summary-card:after:pointer-events-none group-data-[variant=card]/summary-card:after:absolute group-data-[variant=card]/summary-card:after:end-0 group-data-[variant=card]/summary-card:after:start-10 group-data-[variant=card]/summary-card:after:top-full group-data-[variant=card]/summary-card:after:h-px group-data-[variant=card]/summary-card:after:bg-border";
const hover =
  "cursor-interaction before:absolute before:inset-y-0 before:-inset-x-2 before:-z-10 before:rounded-sm before:content-[''] hover:before:bg-secondary-ghost-hover group-data-[variant=card]/summary-card:before:inset-x-0 group-data-[variant=card]/summary-card:before:rounded-none";
const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring";
const icon =
  "icon-sm flex items-center justify-center browser:group-data-[summary-panel-variant=dynamic-isle]/summary-panel:size-4 [&_svg]:size-full";
const tones = {
  "conversation-summary": "text-text/40",
  critical: "text-chart-red",
  default: "text-default",
  muted: "text-secondary",
  tertiary: "text-tertiary",
} as const;
export type SteadySummaryTone = keyof typeof tones;
function Chevron() {
  return (
    <svg
      viewBox={assets.chevronRight.viewBox}
      width={16}
      height={16}
      aria-hidden="true"
      focusable="false"
      className="cx-summary-glyph hidden text-tertiary group-data-[variant=card]/summary-card:block"
      dangerouslySetInnerHTML={{ __html: assets.chevronRight.body }}
    />
  );
}

/** Interactive summary row rendered as a native button. */
export function SteadySummaryItemButton({
  className,
  disabled = false,
  interaction = "background",
  multiline = false,
  showChevron = true,
  tone = "default",
  type = "button",
  unread = false,
  children,
  ...props
}: ComponentProps<"button"> & {
  interaction?: "background" | "foreground";
  multiline?: boolean;
  showChevron?: boolean;
  tone?: SteadySummaryTone;
  unread?: boolean;
}) {
  const translate = useSteadyText()
  const unreadId = useId();
  return (
    <button
      {...props}
      aria-describedby={
        unread
          ? [props["aria-describedby"], unreadId].filter(Boolean).join(" ")
          : props["aria-describedby"]
      }
      className={classes(
        row,
        !disabled &&
          (interaction === "background"
            ? hover
            : "cursor-interaction hover:text-default"),
        focus,
        "disabled:cursor-not-allowed disabled:not-aria-busy:text-tertiary",
        tones[tone],
        className,
      )}
      data-slot="thread-summary-panel-item-button"
      data-multiline={multiline || undefined}
      disabled={disabled}
      type={type}
    >
      {children}
      {unread ? (
        <>
          <span
            aria-hidden
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
          />
          <span id={unreadId} className="sr-only">
            {translate('Unread updates', '尚未阅读的更新')}
          </span>
        </>
      ) : null}
      {showChevron ? <Chevron /> : null}
    </button>
  );
}
/** Structural summary row, preserving aria-disabled semantics. */
export function SteadySummaryItem({
  className,
  disabled = false,
  interactive = false,
  multiline = false,
  showChevron = true,
  tone = "default",
  children,
  ...props
}: ComponentProps<"div"> & {
  disabled?: boolean;
  interactive?: boolean;
  multiline?: boolean;
  showChevron?: boolean;
  tone?: SteadySummaryTone;
}) {
  return (
    <div
      {...props}
      aria-disabled={disabled || undefined}
      className={classes(
        row,
        tones[tone],
        !disabled && interactive && hover,
        disabled && "cursor-not-allowed text-tertiary",
        className,
      )}
      data-slot="thread-summary-panel-item"
      data-multiline={multiline || undefined}
    >
      {children}
      {interactive && showChevron ? <Chevron /> : null}
    </div>
  );
}
/** Clickable label area for a summary row with separate trailing action controls. */
export function SteadySummaryItemTrigger({
  className,
  type = "button",
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      {...props}
      className={classes(
        "flex min-w-0 flex-1 self-stretch cursor-interaction items-center gap-token-button-composer-gap group-data-[summary-row-density=comfortable]/summary-row-density:gap-2 group-data-[variant=card]/summary-card:gap-3 border-0 bg-transparent p-0 text-start text-inherit disabled:cursor-not-allowed after:absolute after:inset-y-0 after:-inset-x-2 after:-z-10 after:content-[''] group-data-[variant=card]/summary-card:after:inset-x-0",
        focus,
        className,
      )}
      data-slot="thread-summary-panel-item-trigger"
      type={type}
    />
  );
}
/** Summary item group sharing density across child slots. */
export function SteadySummaryItemGroup({
  className,
  density,
  ...props
}: ComponentProps<"div"> & { density?: "default" | "comfortable" }) {
  return (
    <div
      {...props}
      className={classes(
        "relative z-10 flex min-w-0 flex-col gap-0.5 group-data-[summary-panel-variant=dynamic-isle]/summary-panel:gap-0 group-data-[variant=card]/summary-card:mx-0 group-data-[variant=card]/summary-card:gap-0 group-data-[variant=card]/summary-card:px-0",
        "group/summary-row-density",
        className,
      )}
      data-slot="thread-summary-panel-item-group"
      data-summary-row-density={density}
    />
  );
}
export function SteadySummarySectionActions({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={classes("ms-auto flex items-center gap-0.5", className)}
      data-slot="thread-summary-panel-section-actions"
    />
  );
}
const leadingOuter = {
  intrinsic: null,
  custom:
    "w-[18px] group-data-[summary-row-density=comfortable]/summary-row-density:w-4 group-data-[summary-panel-variant=dynamic-isle]/summary-panel:w-4",
  glyph:
    "w-[18px] group-data-[summary-row-density=comfortable]/summary-row-density:w-4 browser:group-data-[summary-panel-variant=dynamic-isle]/summary-panel:w-4",
  preview:
    "icon-sm overflow-hidden rounded-sm browser:group-data-[summary-panel-variant=dynamic-isle]/summary-panel:size-4 browser:group-data-[summary-panel-variant=dynamic-isle]/summary-panel:[&>svg]:size-full",
  status:
    "w-[18px] group-data-[summary-row-density=comfortable]/summary-row-density:w-4 group-data-[summary-panel-variant=dynamic-isle]/summary-panel:w-4",
  thumbnail: null,
} as const;
const leadingInner = {
  intrinsic: null,
  custom: null,
  glyph:
    "icon-sm browser:group-data-[summary-panel-variant=dynamic-isle]/summary-panel:size-4 [&>*]:size-full [&_svg]:size-full",
  preview: null,
  status: "icon-xs [&>*]:size-full [&_svg]:size-full",
  thumbnail:
    "relative size-12 overflow-hidden rounded-xl bg-surface-secondary text-default",
} as const;
export function SteadySummaryLeading({
  className,
  variant = "glyph",
  children,
  ...props
}: ComponentProps<"span"> & { variant?: keyof typeof leadingOuter }) {
  const inner = leadingInner[variant];
  return (
    <span
      {...props}
      className={classes(
        "me-2 flex shrink-0 items-center justify-center group-data-[multiline=true]/summary-panel-item:h-lh group-data-[summary-row-density=comfortable]/summary-row-density:me-0 group-data-[variant=card]/summary-card:me-0 group-data-[variant=card]/summary-card:w-4",
        leadingOuter[variant],
        className,
      )}
      data-slot="thread-summary-panel-item-leading"
    >
      {inner == null ? (
        children
      ) : (
        <span
          className={classes(
            "flex shrink-0 items-center justify-center",
            inner,
          )}
        >
          {children}
        </span>
      )}
    </span>
  );
}
const metaVariants = {
  "action-preview":
    "min-w-token-button-composer justify-end overflow-hidden text-sm group-focus-within/summary-panel-item:w-token-button-composer group-hover/summary-panel-item:w-token-button-composer group-has-[[aria-expanded=true]]/summary-panel-item:w-token-button-composer",
  icon: "icon-xs [&>*]:size-full [&_svg]:size-full",
  "section-status":
    "-me-1 w-5 justify-center empty:hidden group-data-[summary-panel-variant=dynamic-isle]/summary-panel:group-data-[summary-panel-density=default]/summary-panel:me-0",
  text: "text-sm",
  thumbnail:
    "relative size-10 justify-center overflow-hidden rounded-xl bg-surface-secondary",
} as const;
export function SteadySummaryMeta({
  className,
  tone = "muted",
  truncate = false,
  variant = "text",
  visibility = "always",
  children,
  ...props
}: ComponentProps<"span"> & {
  tone?: "critical" | "default" | "muted";
  truncate?: boolean;
  variant?: keyof typeof metaVariants;
  visibility?: "always" | "interaction" | "rest";
}) {
  return (
    <span
      {...props}
      className={classes(
        "flex items-center group-data-[summary-panel-variant=dynamic-isle]/summary-panel:text-dynamic-isle-row",
        truncate ? "max-w-1/2 min-w-0 shrink" : "shrink-0",
        tone === "critical"
          ? "text-chart-red"
          : tone === "default"
            ? "text-default"
            : "text-tertiary",
        metaVariants[variant],
        visibility === "interaction" &&
          "opacity-0 group-focus-visible/summary-panel-item:opacity-100 group-focus-within/summary-panel-item:opacity-100 group-hover/summary-panel-item:opacity-100 group-aria-expanded/summary-panel-item:opacity-100",
        visibility === "rest" &&
          "group-focus-within/summary-panel-item:opacity-0 group-hover/summary-panel-item:opacity-0 group-has-[[aria-expanded=true]]/summary-panel-item:opacity-0",
        className,
      )}
      data-slot="thread-summary-panel-item-meta"
    >
      {truncate ? (
        <span className="text-fade-truncate">{children}</span>
      ) : (
        children
      )}
    </span>
  );
}
export function SteadySummaryLabel({
  className,
  description,
  truncate = true,
  children,
  ...props
}: ComponentProps<"span"> & { description?: ReactNode; truncate?: boolean }) {
  const label = (
    <span
      {...props}
      className={classes(
        "min-w-0 flex-1 text-sm group-data-[summary-panel-variant=dynamic-isle]/summary-panel:text-dynamic-isle-row",
        className,
      )}
      data-slot="thread-summary-panel-item-label"
    >
      {truncate ? (
        <SteadyMarqueeText animateOnGroupHover>{children}</SteadyMarqueeText>
      ) : (
        children
      )}
    </span>
  );
  return description == null ? (
    label
  ) : (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5 group-data-[summary-panel-variant=dynamic-isle]/summary-panel:gap-0">
      {label}
      <SteadySummaryMeta>
        <span className="text-fade-truncate">{description}</span>
      </SteadySummaryMeta>
    </span>
  );
}
export function SteadySummaryItemActions({
  align = "content",
  placement = "inline",
  visibility = "always",
  className,
  onClick,
  onKeyDown,
  onPointerDown,
  ...props
}: ComponentProps<"span"> & {
  align?: "content" | "section-actions" | "preview";
  placement?: "inline" | "overlay";
  visibility?: "always" | "interaction";
}) {
  return (
    <span
      {...props}
      className={classes(
        "flex h-5 shrink-0 items-center",
        align === "section-actions" && "-me-1.5",
        align === "preview" && "me-2 w-15 justify-center",
        placement === "overlay" && "absolute inset-y-0 end-0 my-auto",
        visibility === "interaction" && [
          "pointer-events-none opacity-0 group-focus-within/summary-panel-item:pointer-events-auto group-focus-within/summary-panel-item:opacity-100 group-hover/summary-panel-item:pointer-events-auto group-hover/summary-panel-item:opacity-100 has-[[aria-expanded=true]]:pointer-events-auto has-[[aria-expanded=true]]:opacity-100",
          placement === "inline" &&
            "pointer-coarse:pointer-events-auto pointer-coarse:opacity-100",
        ],
        className,
      )}
      data-slot="thread-summary-panel-item-actions"
      role="presentation"
      onClick={(event) => {
        event.stopPropagation();
        onClick?.(event);
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        onKeyDown?.(event);
      }}
      onPointerDown={(event) => {
        event.stopPropagation();
        onPointerDown?.(event);
      }}
    />
  );
}
export type SteadySummaryIconButtonProps = Omit<
  ComponentProps<"button">,
  "color"
> & {
  label: string;
  color?: SteadyButtonColor;
  disableTooltip?: boolean;
  shortcut?: ReactNode;
  tooltipContent?: ReactNode;
};
export function SteadySummaryIconButton({
  children,
  className,
  color = "ghost",
  disableTooltip,
  label,
  shortcut,
  tooltipContent = label,
  ...props
}: SteadySummaryIconButtonProps) {
  return (
    <SourceTooltipAnchor
      disabled={disableTooltip}
      content={tooltipContent}
      shortcut={shortcut}
      openDelay={250}
    >
      <SourceButton
        {...props}
        aria-label={label}
        className={classes("size-6", focus, className)}
        color={color}
        data-slot="thread-summary-panel-icon-button"
        focusRing="inset"
        size="icon"
        uniform
      >
        <span className={icon}>{children}</span>
      </SourceButton>
    </SourceTooltipAnchor>
  );
}
/** Compact icon button styled for summary section headers. */
export function SteadySummarySectionIconButton(
  props: SteadySummaryIconButtonProps,
) {
  return <SteadySummaryIconButton className="-me-1.5" {...props} />;
}
export function SteadySummaryActionLink({
  children,
  className,
  label,
  ...props
}: ComponentProps<"a"> & { label: string }) {
  return (
    <SourceTooltipAnchor content={label} openDelay={250}>
      <a
        {...props}
        aria-label={label}
        className={classes(
          "-me-2 size-token-button-composer flex cursor-interaction items-center justify-center rounded-sm text-tertiary hover:text-default",
          focus,
          className,
        )}
        data-slot="thread-summary-panel-item-action-link"
      >
        <span className={icon}>{children}</span>
      </a>
    </SourceTooltipAnchor>
  );
}
export function SteadySummaryAvatarButton({
  className,
  type = "button",
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      {...props}
      className={classes(
        "flex size-4 cursor-interaction items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring [&>img]:size-4 [&>svg]:size-4",
        className,
      )}
      data-slot="thread-summary-panel-item-avatar-button"
      type={type}
    />
  );
}
export function SteadySummaryAvatarGroup({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      {...props}
      className={classes(
        "flex shrink-0 items-center gap-token-button-composer-gap [&_img]:size-4 [&_svg]:size-4",
        className,
      )}
      data-slot="thread-summary-panel-item-avatar-group"
    />
  );
}
/** rDNg.f: preserve the source's link normalization before navigation. */
export function normalizeSteadySummaryHref(href: string | undefined) {
  return href?.startsWith("//")
    ? `https:${href}`
    : href && /^www\./i.test(href)
      ? `https://${href}`
      : href;
}
/** Rcr1.$j / rDNg: only eligible web links receive app-link actions. */
export function isSteadySummaryContextLink(href: string) {
  if (!/^(?:[a-z][a-z0-9+.-]*:|www\.|\/\/)/i.test(href)) return false;
  const value = href.trim();
  // CQzT.TH preserves explicit scheme:// and about: values. Other address
  // text is normalized to a web address or search URL; absolute file paths
  // become file: URLs. Only the resulting web-address branch is eligible.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }
  if (/^about:/i.test(value) || /^[A-Za-z]:[\\/]/.test(value)) return false;
  return true;
}
/** Summary row link; browser/native navigation is explicitly supplied by the host. */
export function SteadySummaryItemLink({
  className,
  tone = "default",
  onClick,
  onAuxClick,
  onUnmodifiedClick,
  onActivate,
  contextMenu,
  ...props
}: Omit<ComponentProps<"a">, "contextMenu"> & {
  tone?: SteadySummaryTone;
  onUnmodifiedClick?: ComponentProps<"a">["onClick"];
  onActivate?: () => void;
  /** Link actions/native transport are supplied by the embedding host. */
  contextMenu?: Omit<SteadyContextMenuProps, "children"> | false;
}) {
  const link = (
    <a
      {...props}
      href={normalizeSteadySummaryHref(props.href)}
      rel={props.rel ?? "noopener noreferrer"}
      target={props.target ?? "_blank"}
      className={classes(
        row,
        hover,
        focus,
        tones[tone],
        "no-underline",
        className,
      )}
      data-slot="thread-summary-panel-item-link"
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (
          event.button === 0 &&
          !event.altKey &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey
        )
          onUnmodifiedClick?.(event);
        const altDownload =
          event.button === 0 &&
          event.altKey &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          /^https?:\/\//i.test(normalizeSteadySummaryHref(props.href) ?? "");
        if (!event.defaultPrevented && !altDownload) onActivate?.();
      }}
      onAuxClick={(event) => {
        onAuxClick?.(event);
        if (!event.defaultPrevented && event.button === 1) onActivate?.();
      }}
    />
  );
  return contextMenu !== false &&
    isSteadySummaryContextLink(props.href ?? "") ? (
    <SteadyContextMenu {...contextMenu}>{link}</SteadyContextMenu>
  ) : (
    link
  );
}
