import { SteadyDesktopSessionTemplate } from './templates/desktop-session'

export { SteadyDesktopSessionTemplate } from './templates/desktop-session'
export { SteadyStudioWorkbenchTemplate } from './templates/studio-workbench'
export type { SteadyStudioWorkbenchTemplateProps } from './templates/studio-workbench'
export { SteadyAnalyticsDashboardTemplate } from './templates/analytics-dashboard'
export type { SteadyAnalyticsDashboardTemplateProps } from './templates/analytics-dashboard'

export { SteadyStockWorkspaceTemplate } from './templates/stock-workspace'
export type { SteadyStockWorkspaceProps, SteadyStockHistory } from './templates/stock-workspace'

/** Desktop session templates share the same shell. */
export function SteadySessionTemplate() {
  return <SteadyDesktopSessionTemplate initialScenario="approval" templateId="session" />
}

export function SteadyReviewTemplate() {
  return <SteadyDesktopSessionTemplate initialView="review" templateId="review-workspace" />
}

export function SteadySettingsTemplate() {
  return <SteadyDesktopSessionTemplate initialView="settings" templateId="settings" />
}

export * from './templates/investment-workspaces'

// Short public names share the implementations and types of the original exports.
export { SteadyDesktopSessionTemplate as DesktopSessionTemplate } from './templates/desktop-session'
export {
  SteadyStudioWorkbenchTemplate as StudioWorkbenchTemplate,
  type SteadyStudioWorkbenchTemplateProps as StudioWorkbenchTemplateProps,
} from './templates/studio-workbench'
export {
  SteadyAnalyticsDashboardTemplate as AnalyticsDashboardTemplate,
  type SteadyAnalyticsDashboardTemplateProps as AnalyticsDashboardTemplateProps,
} from './templates/analytics-dashboard'
export {
  SteadyStockWorkspaceTemplate as StockWorkspaceTemplate,
  type SteadyStockWorkspaceProps as StockWorkspaceProps,
  type SteadyStockHistory as StockHistory,
} from './templates/stock-workspace'
export {
  SteadySessionTemplate as SessionTemplate,
  SteadyReviewTemplate as ReviewTemplate,
  SteadySettingsTemplate as SettingsTemplate,
}
export {
  SteadyMarketBoardTemplate as MarketBoardTemplate,
  SteadyPortfolioTemplate as PortfolioTemplate,
  type SteadyResearchWorkspaceData as ResearchWorkspaceData,
  SteadyQuantResearchTemplate as QuantResearchTemplate,
} from './templates/investment-workspaces'
