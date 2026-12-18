/**
 * Repro for #1223 on iOS: a page change must still slide when the pager gets a
 * new size while it runs. `TabView` answered every resize by scrolling to the
 * selected page without an animation, which ended the slide. The buttons resize
 * the pager at a chosen moment, so the result does not depend on how wide the
 * screen is, and the keyboard resizes it through the `KeyboardAvoidingView`.
 * The status is published once the pager stops.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import PagerView, {
  type PagerViewRef,
  type SetPageOptions,
} from 'react-native-pager-view';

const PAGES = ['Page 0', 'Page 1', 'Page 2', 'Page 3'];
const PAGE_COLORS = ['#fde2e2', '#e2fde6', '#e2e8fd', '#fdf3e2'];

type Resize = 'never' | 'together' | 'during' | 'always';

export function Issue1223SlideDuringResizeRepro() {
  const navigation = useNavigation<any>();
  const pager = useRef<PagerViewRef>(null);
  const page = useRef(0);
  // Counted in refs: a state update on every scroll event would re-render the
  // pager during the slide that is being measured.
  const moves = useRef(0);
  const position = useRef(0);
  const resizes = useRef(0);
  const resizesLeft = useRef(0);
  const resizesOnEveryMove = useRef(false);
  // Run once the slide has come this far.
  const onceMoving = useRef<(() => void) | null>(null);
  const movesFrom = useRef(0);
  const selected = useRef<number[]>([]);
  const [status, setStatus] = useState('Ready');
  const [isTall, setIsTall] = useState(false);
  const [isMirrored, setIsMirrored] = useState(false);
  const [isReplaced, setIsReplaced] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setIsKeyboardOpen(true)
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setIsKeyboardOpen(false)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const go = (
    distance: number,
    resize: Resize,
    animation: SetPageOptions['animation'] = 'scroll'
  ) => {
    onceMoving.current = null;
    movesFrom.current = 0;
    moves.current = 0;
    resizes.current = 0;
    selected.current = [];
    resizesLeft.current = resize === 'during' ? 2 : 0;
    resizesOnEveryMove.current = resize === 'always';
    if (resize === 'together') {
      setIsTall((current) => !current);
    }
    pager.current?.setPage(page.current + distance, { animation });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <Text testID="issue-1223-status" style={styles.status}>
        {status}
      </Text>
      <Text testID="issue-1223-keyboard" style={styles.status}>
        Keyboard: {isKeyboardOpen ? 'open' : 'closed'}
      </Text>
      <View style={styles.buttons}>
        <Button
          testID="issue-1223-next"
          title="Next"
          onPress={() => go(1, 'never')}
        />
        <Button
          testID="issue-1223-together"
          title="Next + resize"
          onPress={() => go(1, 'together')}
        />
        <Button
          testID="issue-1223-during"
          title="Next, resize twice"
          onPress={() => go(1, 'during')}
        />
        <Button
          testID="issue-1223-always"
          title="Next, keep resizing"
          onPress={() => go(1, 'always')}
        />
        <Button
          testID="issue-1223-direct"
          title="Direct, resize twice"
          onPress={() => go(3, 'during', 'direct')}
        />
        <Button
          testID="issue-1223-jump-at-once"
          title="Next and jump"
          onPress={() => {
            const next = page.current + 1;
            go(1, 'never');
            pager.current?.setPageWithoutAnimation(next);
          }}
        />
        <Button
          testID="issue-1223-jump"
          title="Next, then jump"
          onPress={() => {
            go(1, 'never');
            // Counted from here, so a jump that is ignored shows the rest of
            // the slide.
            onceMoving.current = () => {
              moves.current = 0;
              pager.current?.setPageWithoutAnimation(page.current);
            };
          }}
        />
        <Button
          testID="issue-1223-jump-late"
          title="Next, jump late"
          onPress={() => {
            go(1, 'never');
            onceMoving.current = () => {
              moves.current = 0;
              pager.current?.setPageWithoutAnimation(page.current);
            };
            movesFrom.current = 0.5;
          }}
        />
        <Button
          testID="issue-1223-leave"
          title="Next, then leave"
          onPress={() => {
            go(1, 'never');
            onceMoving.current = () =>
              navigation.navigate('Issue #1250 Page Selected Timing Repro');
          }}
        />
        <Button
          testID="issue-1223-mirror"
          title="Next, then mirror"
          onPress={() => {
            go(1, 'never');
            onceMoving.current = () => setIsMirrored((current) => !current);
          }}
        />
        <Button
          testID="issue-1223-replace"
          title="Next, then replace"
          onPress={() => {
            go(1, 'never');
            onceMoving.current = () => {
              setIsReplaced((current) => !current);
              setIsTall((current) => !current);
            };
          }}
        />
      </View>
      <View style={isTall ? styles.tallSpacer : styles.spacer} />
      <PagerView
        ref={pager}
        style={styles.pager}
        layoutDirection={isMirrored ? 'rtl' : 'ltr'}
        onLayout={() => {
          resizes.current += 1;
        }}
        onPageSelected={(e) => {
          page.current = e.nativeEvent.position;
          selected.current.push(e.nativeEvent.position);
        }}
        onPageScroll={(e) => {
          position.current = e.nativeEvent.position + e.nativeEvent.offset;
          if (e.nativeEvent.offset === 0) {
            return;
          }
          moves.current += 1;
          const run = onceMoving.current;
          if (run && e.nativeEvent.offset > movesFrom.current) {
            onceMoving.current = null;
            run();
          }
          if (resizesOnEveryMove.current) {
            setIsTall((current) => !current);
          }
          // Spread out, so each resize lands on a slide that is still running.
          if (resizesLeft.current > 0 && moves.current % 3 === 1) {
            resizesLeft.current -= 1;
            setIsTall((current) => !current);
          }
        }}
        onPageScrollStateChanged={(e) => {
          onceMoving.current = null;
          if (e.nativeEvent.pageScrollState === 'idle') {
            setStatus(
              `Selected: ${selected.current.join(',')} | At: ${
                position.current
              } | Moves: ${moves.current} | Resizes: ${resizes.current}`
            );
          }
        }}
      >
        {PAGES.map((label, i) => (
          <View
            key={i === 1 && isReplaced ? `${label} replaced` : label}
            testID={`issue-1223-page-${i}`}
            style={[styles.page, { backgroundColor: PAGE_COLORS[i] }]}
          >
            <Text style={styles.label}>{label}</Text>
            <TextInput
              testID={`issue-1223-input-${i}`}
              placeholder={`Input on ${label}`}
              style={styles.input}
            />
          </View>
        ))}
      </PagerView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  status: { height: 40, padding: 12, fontSize: 14 },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  spacer: { height: 10 },
  tallSpacer: { height: 60 },
  pager: { flex: 1 },
  page: { padding: 24 },
  label: { fontSize: 24, marginBottom: 16 },
  input: { borderWidth: 1, padding: 8, backgroundColor: 'white' },
});
