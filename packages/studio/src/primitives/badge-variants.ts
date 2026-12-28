/** Built-in Studio badge variants. */
export const steadyBadgeVariants = ["catalog","catalogDisabled","unread","count","default","info","themeBlue","infoPill","outline","outlinePill","identity","neutral","neutralCompact","recipient","offer","promotion","success","warning","caution","danger","tip","tipInset","internal","reserve","recording"] as const
export type SteadyBadgeVariant = typeof steadyBadgeVariants[number]
