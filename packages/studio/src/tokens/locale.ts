import { useSteadyConfig } from './provider'

export function useSteadyText() {
  return useSteadyConfig().translate
}

export function useEnglish() {
  return useSteadyText().english
}
