import { useEffect, useLayoutEffect } from 'react'

// Layout measurement and selection restoration only run in a browser.
export const useBrowserLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect
