import { Platform, useWindowDimensions } from 'react-native';

/** The browser on a computer: menu at the side, content in columns. Phones and the installed app keep the phone layout. */
export const useWide = () => {
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 900;
  return { wide, rail: wide && width >= 1160 }; // rail: also room for a column beside the content
};
