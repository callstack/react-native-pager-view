/**
 * Repro for the `UIViewControllerHierarchyInconsistency` crash reported in
 * #1222 on iOS: three fixed material top tabs, where the lazy Gallery tab
 * holds a react-native-screens native stack.
 *
 * Steps:
 * 1. The screen opens on the Chat tab, the middle one.
 * 2. Tap "Show banner". The banner above the tabs makes the pager shorter.
 * 3. Scroll the chat list a little.
 * 4. Tap the Gallery tab.
 *
 * The room opens with SwiftUI's paging collection view on item 0, then moves
 * to item 1, so page 0 already has a `PageChildViewController`. The resize
 * detaches that cell from item 0. The scroll gives UIKit idle time, where the
 * collection view prefetches item 2 into that cell, with page 0's host still
 * inside. The Gallery tap mounts the native stack in page 0, which adds its
 * navigation controller to that host, and the slide to page 0 hosts the page
 * a second time in a new cell. Without the fix, the page view moves to the
 * new host while the navigation controller keeps the old one as its parent,
 * and UIKit raises as the page enters the window.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';

const RoomTabs = createMaterialTopTabNavigator();
const GalleryStack = createNativeStackNavigator();

const BANNER_HEIGHT = 28;

const MESSAGES = Array.from({ length: 60 }, (_, index) => ({
  key: String(index),
  text: `Message ${60 - index}`,
  mine: index % 3 === 0,
}));

function Banner({ visible }: { visible: boolean }) {
  const height = useSharedValue(0);
  useEffect(() => {
    height.value = withTiming(visible ? BANNER_HEIGHT : 0, { duration: 150 });
  }, [height, visible]);
  const style = useAnimatedStyle(() => ({ height: height.value }));
  return (
    <Animated.View style={[styles.banner, style]}>
      <Text style={styles.bannerText}>No internet connection</Text>
    </Animated.View>
  );
}

function LazyPlaceholder() {
  return <ActivityIndicator style={styles.page} />;
}

function GalleryGrid() {
  return (
    <View style={styles.gallery} testID="issue-1222-gallery">
      <Text style={styles.title}>Gallery</Text>
      <View style={styles.grid}>
        {Array.from({ length: 12 }, (_, index) => (
          <View key={index} style={styles.photo} />
        ))}
      </View>
    </View>
  );
}

function GalleryTab() {
  return (
    <GalleryStack.Navigator screenOptions={{ headerShown: false }}>
      <GalleryStack.Screen name="GalleryGrid" component={GalleryGrid} />
    </GalleryStack.Navigator>
  );
}

function ChatTab() {
  return (
    <FlatList
      testID="issue-1222-chat"
      style={styles.page}
      inverted
      data={MESSAGES}
      renderItem={({ item }) => (
        <View style={[styles.message, item.mine && styles.mine]}>
          <Text>{item.text}</Text>
        </View>
      )}
    />
  );
}

function FolderTab() {
  return (
    <ScrollView style={styles.page} testID="issue-1222-folder">
      <Text style={styles.title}>Folder</Text>
    </ScrollView>
  );
}

export function Issue1222NativeStackTabRepro() {
  const [bannerVisible, setBannerVisible] = useState(false);
  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        <Text style={styles.steps}>
          Show the banner, scroll the chat, then tap Gallery
        </Text>
        <Button
          title={bannerVisible ? 'Hide banner' : 'Show banner'}
          testID="issue-1222-banner"
          onPress={() => setBannerVisible(!bannerVisible)}
        />
      </View>
      <Banner visible={bannerVisible} />
      <RoomTabs.Navigator initialRouteName="Chat">
        <RoomTabs.Screen
          name="Gallery"
          component={GalleryTab}
          options={{
            lazy: true,
            lazyPlaceholder: LazyPlaceholder,
            tabBarButtonTestID: 'issue-1222-gallery-tab',
          }}
        />
        <RoomTabs.Screen
          name="Chat"
          component={ChatTab}
          options={{ tabBarButtonTestID: 'issue-1222-chat-tab' }}
        />
        <RoomTabs.Screen
          name="Folder"
          component={FolderTab}
          options={{ lazy: true, tabBarButtonTestID: 'issue-1222-folder-tab' }}
        />
      </RoomTabs.Navigator>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  steps: { flex: 1, fontSize: 12 },
  banner: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#444',
  },
  bannerText: { color: 'white', fontSize: 12 },
  page: { flex: 1, backgroundColor: '#f5f5f5' },
  message: {
    alignSelf: 'flex-start',
    margin: 6,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'white',
  },
  mine: { alignSelf: 'flex-end', backgroundColor: '#d8e8ff' },
  gallery: { flex: 1, padding: 16, backgroundColor: '#e8f0ff' },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  photo: { width: 100, height: 100, backgroundColor: '#7aa7ff' },
});
