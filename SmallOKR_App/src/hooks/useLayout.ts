import { Platform, useWindowDimensions } from 'react-native';

export function layoutFor(width: number, web = Platform.OS === 'web') {
  // Keep touch navigation on phones in landscape. Desktop shells use the
  // same viewport breakpoints as the browser, including split windows.
  const sidebar = width >= (web ? 600 : 1024);
  const rail = sidebar && width < 880;
  const sidebarWidth = !sidebar ? 0 : rail ? 64 : 188;
  const content = width - sidebarWidth;
  const compact = content < (web ? 560 : 720);
  const columns = content >= 1100 ? 3 : content >= (web ? 670 : 720) ? 2 : 1;
  return {
    floatingAdd: !sidebar,
    desktop: width >= 1024,
    compact,
    columns,
    sidebar,
    rail,
    sidebarWidth,
    web,
  };
}

export const useLayout = () => layoutFor(useWindowDimensions().width);
