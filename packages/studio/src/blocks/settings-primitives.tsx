import { useId, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import "../generated/settings-row-styles.generated.css";
import { SourceInput } from "../primitives/input";
import assets from "../generated/copy-assets.generated.json";

const classes = (...values: unknown[]) => values.filter(Boolean).join(" ");
type SettingsLabelProps = {
  label?: ReactNode;
  labelId?: string;
  description?: ReactNode;
  descriptionId?: string;
  icon?: ReactNode;
  labelSizing?: "grow" | "hug";
  labelWeight?: "medium" | "normal";
  variant?: "default" | "featured" | "recommendation" | "nested" | "stacked";
  verticalAlignment?: "start" | "center";
};
/** Shared label renderer for passive and actionable settings rows. */
function SettingsLabel({
  label,
  labelId,
  description,
  descriptionId,
  icon,
  labelSizing = "grow",
  labelWeight = "medium",
  variant = "default",
  verticalAlignment = "center",
}: SettingsLabelProps) {
  return (
    <div
      className={classes(
        "cx-setting-label flex min-w-0 gap-3",
        verticalAlignment === "start" ? "items-start" : "items-center",
        labelSizing === "grow" && "flex-1",
      )}
    >
      {icon != null ? (
        <span className="cx-setting-label-icon flex shrink-0">{icon}</span>
      ) : null}
      <div className="cx-setting-label-copy flex min-w-0 flex-1 flex-col gap-0.5">
        <div
          id={labelId}
          className={classes(
            "cx-setting-title min-w-0 break-words text-default group-data-[density=compact]/settings:leading-4.5",
            variant === "featured"
              ? "text-base"
              : variant === "recommendation"
                ? "text-[13px] leading-[18.571429px]"
                : "text-sm",
            variant !== "nested" && labelWeight === "medium" && "font-medium",
          )}
        >
          {label}
        </div>
        {description ? (
          <div
            id={descriptionId}
            className="cx-setting-description min-w-0 text-xs leading-4 text-wrap break-words text-secondary"
          >
            {description}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type SteadySettingsControlAttributes = {
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
};
export function SteadySettingsRow({
  title,
  description,
  children,
  size = "default",
  variant = "default",
  layout = "default",
  labelSizing = "grow",
  labelWeight = "medium",
  controlSizing = "minimum",
  verticalAlignment = "center",
  inset = true,
  icon,
  className = "",
  id,
}: {
  title?: ReactNode;
  description?: ReactNode;
  children:
    ReactNode | ((attributes: SteadySettingsControlAttributes) => ReactNode);
  size?: "default" | "compact";
  variant?: "default" | "featured" | "recommendation" | "nested" | "stacked";
  layout?: "default" | "split";
  labelSizing?: "grow" | "hug";
  labelWeight?: "medium" | "normal";
  controlSizing?: "minimum" | "grow" | "hug";
  verticalAlignment?: "center" | "start";
  inset?: boolean;
  icon?: ReactNode;
  className?: string;
  id?: string;
}) {
  const identifier = useId(),
    renderControl = typeof children === "function";
  const labelId =
    renderControl && title != null ? `${identifier}-label` : undefined;
  const descriptionId =
    renderControl && description ? `${identifier}-description` : undefined;
  return (
    <div
      id={id}
      className={`cx-setting-row ${className}`}
      data-size={size}
      data-variant={variant}
      data-layout={layout}
      data-inset={inset}
      data-label-sizing={labelSizing}
      data-label-weight={labelWeight}
      data-control-sizing={controlSizing}
      data-vertical-alignment={verticalAlignment}
      data-setting-title={typeof title === "string" ? title : undefined}
    >
      {(title != null || description != null || icon != null) && (
        <SettingsLabel
          label={title}
          labelId={labelId}
          description={description}
          descriptionId={descriptionId}
          icon={icon}
          labelSizing={labelSizing}
          labelWeight={labelWeight}
          variant={variant}
          verticalAlignment={verticalAlignment}
        />
      )}
      {children != null && children !== false && (
        <div className="cx-setting-control">
          {renderControl
            ? children({
                "aria-labelledby": labelId,
                "aria-describedby": descriptionId,
              })
            : children}
        </div>
      )}
    </div>
  );
}

/** Compact inspector row and responsive label/value grid. */
export function SteadySettingsValueRow({
  label,
  children,
  compactLabelInset = true,
  valueAlignment = "start",
  variant = "default",
}: {
  label?: ReactNode;
  children?: ReactNode;
  compactLabelInset?: boolean;
  valueAlignment?: "start" | "end";
  variant?: "default" | "compact";
}) {
  const compact = variant === "compact";
  return (
    <div
      className={classes(
        "grid items-center",
        compact
          ? "h-[1.875rem] w-full grid-cols-[auto_minmax(0,1fr)] gap-x-6 overflow-x-hidden rounded-lg text-base leading-[18px] text-default electron:opacity-75"
          : "min-h-14 gap-1 px-4 py-2 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6",
      )}
    >
      <div
        className={classes(
          "min-w-0",
          compact
            ? classes(
                "flex items-center pe-2 text-start",
                compactLabelInset && "ps-1",
              )
            : "text-sm text-secondary",
        )}
      >
        {label}
      </div>
      <div
        className={classes(
          "min-w-0",
          compact
            ? "flex items-center justify-end justify-self-stretch overflow-hidden"
            : classes(
                "break-words whitespace-normal text-sm text-default",
                valueAlignment === "end" && "text-end",
              ),
        )}
      >
        {children}
      </div>
    </div>
  );
}
/** Secondary hint text role for settings rows. */
export function SteadySettingsHint({ children }: { children?: ReactNode }) {
  return <span className="text-xs text-secondary">{children}</span>;
}
export function SteadySettingsPlaceholder({
  children,
}: {
  children?: ReactNode;
}) {
  return <span className="text-tertiary">{children}</span>;
}

type SettingsActionCommon = {
  label?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  trailing?: ReactNode;
  actions?: ReactNode;
  actionsPlacement?: "end" | "before-trailing";
  ariaControls?: string;
  ariaExpanded?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
  edgeRounding?: "row" | "none";
  size?: "default" | "large";
  variant?: "default" | "nested" | "recommendation" | "empty";
};
type SettingsButtonAction = SettingsActionCommon &
  Omit<
    ComponentProps<"button">,
    keyof SettingsActionCommon | "children" | "title"
  > & { href?: undefined; renderLink?: never };
type SettingsLinkAction = SettingsActionCommon &
  Omit<
    ComponentProps<"a">,
    keyof SettingsActionCommon | "children" | "title" | "href"
  > & { href: string; renderLink?: (props: ComponentProps<"a">) => ReactNode };
export type SteadySettingsActionRowProps =
  SettingsButtonAction | SettingsLinkAction;
/** Actionable settings row; routing is a narrow host renderer that never owns settings state. */
export function SteadySettingsActionRow({
  actions,
  actionsPlacement = "end",
  ariaControls,
  ariaExpanded,
  ariaLabel,
  className,
  description,
  disabled,
  edgeRounding = "row",
  icon,
  label,
  size = "default",
  trailing,
  variant = "default",
  ...rest
}: SteadySettingsActionRowProps) {
  const beforeTrailing =
    actionsPlacement === "before-trailing" &&
    !disabled &&
    actions != null &&
    trailing != null;
  const actionClass = classes(
    "min-w-0 flex-1 cursor-interaction items-center rounded-[inherit] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring disabled:cursor-default disabled:opacity-60",
    beforeTrailing
      ? "col-span-full row-start-1 grid grid-cols-subgrid"
      : "flex",
    variant === "empty"
      ? "flex-col justify-center gap-4 px-6 py-10 text-center text-base text-tertiary select-none"
      : classes(
          "px-4 text-start",
          variant === "nested"
            ? "min-h-10 py-0.5"
            : size === "large"
              ? "py-4"
              : "py-3",
          beforeTrailing ? "gap-2" : variant === "nested" ? "gap-3" : "gap-6",
        ),
    className,
  );
  const content = (
    <>
      {variant === "empty" ? (
        <>
          {icon}
          {label}
        </>
      ) : (
        <SettingsLabel
          label={label}
          description={description}
          icon={icon}
          variant={variant}
        />
      )}
      {trailing != null ? (
        <div className="col-start-3 flex shrink-0 items-center gap-2">
          {trailing}
        </div>
      ) : null}
    </>
  );
  let action: ReactNode;
  if (rest.href != null) {
    const { href, renderLink, ...link } = rest as Omit<
      SettingsLinkAction,
      keyof SettingsActionCommon
    >;
    const props: ComponentProps<"a"> = {
      ...link,
      href,
      className: actionClass,
      "aria-controls": ariaControls,
      "aria-expanded": ariaExpanded,
      "aria-label": ariaLabel,
      "aria-disabled": disabled || undefined,
      tabIndex: disabled ? -1 : link.tabIndex,
      onClick: disabled ? (event) => event.preventDefault() : link.onClick,
      children: content,
    };
    action = renderLink ? renderLink(props) : <a {...props} />;
  } else {
    const {
      href: _href,
      renderLink: _renderLink,
      ...button
    } = rest as Omit<SettingsButtonAction, keyof SettingsActionCommon>;
    action = (
      <button
        {...button}
        className={actionClass}
        aria-controls={ariaControls}
        aria-expanded={ariaExpanded}
        aria-label={ariaLabel}
        disabled={disabled}
        type="button"
      >
        {content}
      </button>
    );
  }
  return (
    <div
      className={classes(
        "group w-full items-center",
        beforeTrailing
          ? "grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-2"
          : "flex",
        edgeRounding === "row" && "first:rounded-t-2xl last:rounded-b-2xl",
        variant === "recommendation" && "dark:bg-secondary-ghost-hover",
        !disabled &&
          "hover:bg-secondary-ghost-hover focus-within:bg-secondary-ghost-hover",
        !disabled &&
          variant === "recommendation" &&
          "dark:hover:bg-background-secondary-soft-alpha dark:focus-within:bg-background-secondary-soft-alpha",
      )}
    >
      {action}
      {disabled || actions == null ? null : (
        <div
          className={classes(
            "flex shrink-0 items-center gap-1",
            beforeTrailing ? "relative col-start-2 row-start-1" : "pe-4",
          )}
        >
          {actions}
        </div>
      )}
    </div>
  );
}

export type SteadySettingsRadioProps = Pick<
  ComponentProps<"input">,
  "id" | "autoFocus" | "checked" | "name" | "value" | "onChange" | "onClick"
> & {
  ariaLabel?: string;
  label?: ReactNode;
  description?: ReactNode;
  highlightSelected?: boolean;
  indicator?: "radio" | "checkmark";
  variant?: "default" | "form" | "inline";
};
/** Native radio input with independent overlay label for settings rows. */
export function SteadySettingsRadio({
  id,
  ariaLabel,
  autoFocus,
  checked,
  description,
  highlightSelected = true,
  indicator = "radio",
  label,
  name,
  onChange,
  onClick,
  value,
  variant = "default",
}: SteadySettingsRadioProps) {
  const check = indicator === "checkmark",
    asset = assets.checkToolbar;
  return (
    <div
      className={classes(
        "relative flex has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[-2px] has-[:focus-visible]:outline-ring",
        variant === "default" &&
          classes(
            "gap-3 px-4 py-3 hover:bg-secondary-ghost-hover",
            description != null ? "min-h-16 items-start" : "items-center",
          ),
        variant === "default" &&
          checked &&
          highlightSelected &&
          !check &&
          "bg-background-neutral-soft-alpha",
        variant === "form" &&
          "items-center gap-4 px-4 py-4 hover:bg-secondary-ghost-hover",
        variant === "inline" && "items-center gap-2",
        check && "after:ms-7",
      )}
    >
      <label
        className="absolute inset-0 cursor-interaction"
        aria-label={ariaLabel}
        htmlFor={id}
      />
      <input
        id={id}
        className={classes(
          "z-10 cursor-interaction",
          check
            ? "absolute inset-0 size-full opacity-0"
            : classes(
                "relative shrink-0 appearance-auto accent-current",
                variant === "default" ? "mt-1 size-4" : "size-5",
              ),
        )}
        aria-label={ariaLabel}
        aria-describedby={description != null ? `${id}-description` : undefined}
        autoFocus={autoFocus}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        onClick={onClick}
      />
      {check ? (
        <svg
          aria-hidden="true"
          focusable="false"
          width={asset.canvas.width}
          height={asset.canvas.height}
          viewBox={asset.canvas.viewBox}
          className={classes("cx-setting-check", !checked && "invisible")}
          dangerouslySetInnerHTML={{ __html: asset.body }}
        />
      ) : null}
      <span className="pointer-events-none relative flex min-w-0 flex-col gap-0.5">
        <span
          className={classes(
            "text-default",
            variant === "default" ? "text-sm font-medium" : "text-base",
          )}
        >
          {label}
        </span>
        {description != null ? (
          <span
            id={`${id}-description`}
            className="text-sm leading-5 text-secondary"
          >
            {description}
          </span>
        ) : null}
      </span>
    </div>
  );
}

/** Numeric font-size field that commits drafts on blur/Enter, including fractional sizes. */
export function SteadyFontSize({
  label,
  value,
  min,
  max,
  onSave,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  onSave: (value: string) => void;
}) {
  const [draft, setDraft] = useState<{ saved: string; text: string }>();
  if (draft && draft.saved !== value) setDraft(undefined);
  const pointerStart = useRef<string | null>(null);
  function save(text: string) {
    setDraft(undefined);
    const size = Number.parseFloat(text);
    if (
      Number.isFinite(size) &&
      size >= min &&
      size <= max &&
      size !== Number(value)
    )
      onSave(String(size));
  }
  return (
    <div className="cx-setting-number flex items-center gap-2">
      <div className="w-16">
        <SourceInput
          variant="compact"
          type="number"
          step="1"
          min={min}
          max={max}
          aria-label={label}
          value={draft?.saved === value ? draft.text : value}
          onChange={(event) =>
            setDraft({ saved: value, text: event.currentTarget.value })
          }
          onPointerDown={(event) => {
            pointerStart.current = event.currentTarget.value;
          }}
          onPointerUp={(event) => {
            if (
              pointerStart.current !== null &&
              pointerStart.current !== event.currentTarget.value
            )
              save(event.currentTarget.value);
            pointerStart.current = null;
          }}
          onBlur={(event) => save(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.nativeEvent.isComposing &&
              event.nativeEvent.keyCode !== 229
            ) {
              event.preventDefault();
              save(event.currentTarget.value);
            }
          }}
        />
      </div>
      <span className="text-sm text-secondary">px</span>
    </div>
  );
}
