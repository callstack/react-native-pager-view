/**
 * Repro for #1272: on iOS, pages must follow a light/dark appearance change.
 * The strip above the pager and every page use the same dynamic system
 * colors, so after the appearance changes each page should match the strip.
 */
import React from 'react';
import {
  Platform,
  PlatformColor,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import PagerView from 'react-native-pager-view';

const PAGES = ['Page 0', 'Page 1', 'Page 2'];

const SURFACE =
  Platform.OS === 'ios' ? PlatformColor('secondarySystemBackground') : '#eee';
const LABEL = Platform.OS === 'ios' ? PlatformColor('label') : '#000';

export function Issue1272AppearanceChangeRepro() {
  const colorScheme = useColorScheme();

  return (
    <View style={styles.screen}>
      <View style={styles.strip}>
        <Text testID="issue-1272-scheme" style={styles.label}>
          Appearance: {colorScheme ?? 'unspecified'}
        </Text>
        <Text style={styles.label}>Outside the pager</Text>
      </View>
      <PagerView style={styles.pager}>
        {PAGES.map((label, i) => (
          <View key={label} style={styles.page}>
            <Text testID={`issue-1272-page-${i}`} style={styles.pageLabel}>
              {label}
            </Text>
            <Text style={styles.label}>
              Inside the pager. After an appearance change this page should
              match the strip above.
            </Text>
          </View>
        ))}
      </PagerView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  strip: {
    padding: 12,
    backgroundColor: SURFACE,
  },
  label: {
    fontSize: 16,
    color: LABEL,
  },
  pager: {
    flex: 1,
    marginTop: 12,
  },
  page: {
    flex: 1,
    padding: 24,
    backgroundColor: SURFACE,
  },
  pageLabel: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 16,
    color: LABEL,
  },
});
