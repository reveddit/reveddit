import useMediaQuery from 'hooks/useMediaQuery'

// Decides between the phone's page and the laptop's. The styles use the same
// width (max-width: 700px)
export const useIsMobile = (): boolean => useMediaQuery('(max-width: 700px)')
