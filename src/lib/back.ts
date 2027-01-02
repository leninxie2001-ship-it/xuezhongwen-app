import { router } from 'expo-router';

type To = Parameters<typeof router.replace>[0];
/** Closes a screen. After a page reload or from a link there is nothing to go back to, so it opens `to` instead. */
export const goBack = (to: To = '/') => (router.canGoBack() ? router.back() : router.replace(to));
