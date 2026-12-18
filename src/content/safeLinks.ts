// Links in email never open on their own. Every external link, including
// video links, shows its real destination first and opens only on confirm.
import { Alert, Linking, Platform } from 'react-native';

export function domainOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function confirmOpen(url: string, what = 'link') {
  const domain = domainOf(url);
  const message = `This ${what} opens ${domain} in your browser. Only continue if you trust the sender.`;
  const go = () => Linking.openURL(url).catch(() => {});
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${message}\n\n${url}`)) go();
    return;
  }
  Alert.alert(`Open ${domain}?`, `${message}\n\n${url}`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Open', onPress: go },
  ]);
}
