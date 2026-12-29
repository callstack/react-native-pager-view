/**
 * Repro for #1230. A `setPage`, a focus on the page it is sliding to and a
 * redirect sent from `onPageSelected` arrive together, which is the sequence
 * that had UIKit scroll the pager to the focused field and leave it between
 * two pages. The pager must end on the page asked for last, with the input it
 * left behind blurred.
 *
 * The other buttons cut a slide or a drag short between two pages. The pager
 * must land on a page, the one asked for last after a slide, and report idle
 * once, there.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import PagerView, { type PagerViewRef } from 'react-native-pager-view';

const PAGES = ['Page 0', 'Page 1', 'Page 2', 'Page 3'];
const PAGE_COLORS = ['#fde2e2', '#e2fde6', '#e2e8fd', '#fdf3e2'];

export function Issue1230PagerBetweenPagesRepro() {
  const pagerRef = useRef<PagerViewRef>(null);
  const redirectTo = useRef<number | null>(null);
  const midSlide = useRef<{ past: number; run: () => void } | null>(null);
  const lastRest = useRef(0);
  const isBetweenPages = useRef(false);
  const sliding = useRef<ReturnType<typeof setInterval>>(undefined);
  const inputRefs = useRef<Array<TextInputInstance | null>>([]);
  const [selectedPage, setSelectedPage] = useState(0);
  const [focusedInput, setFocusedInput] = useState<number | null>(null);
  const [events, setEvents] = useState<string[]>([]);
  const [pageCount, setPageCount] = useState(3);
  const [isNarrow, setIsNarrow] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [stoppedSlides, setStoppedSlides] = useState(0);
  const log = (event: string) =>
    setEvents((current) => [...current.slice(-5), event]);

  useEffect(() => () => clearInterval(sliding.current), []);

  /** Slides back and forth, so a touch can land during a slide. */
  const slideUntilTouched = () => {
    let page = 2;
    const slide = () => {
      pagerRef.current?.setPage(page);
      page = 2 - page;
    };
    clearInterval(sliding.current);
    slide();
    sliding.current = setInterval(slide, 450);
  };

  // Nothing moves when the pager is already on page 1, so no redirect is
  // armed: one left armed would fire on a later arrival at that page.
  const strand = () => {
    setEvents([]);
    redirectTo.current = selectedPage === 1 ? null : 2;
    pagerRef.current?.setPage(1);
    inputRefs.current[1]?.focus();
  };

  /** Slides from page 0 to `page` and runs `command` once past `past`. */
  const interrupt = (page: number, past: number, command: () => void) => {
    setEvents([]);
    midSlide.current = { past, run: command };
    pagerRef.current?.setPage(page);
  };

  return (
    <View style={styles.screen}>
      <Text testID="issue-1230-status" style={styles.status}>
        Selected: {selectedPage} | Focused:{' '}
        {focusedInput === null ? 'none' : `input ${focusedInput}`} | Stopped:{' '}
        {stoppedSlides}
      </Text>
      <Text testID="issue-1230-events" style={styles.events}>
        Events: {events.join(', ')}
      </Text>
      <View style={styles.buttons}>
        <Button testID="issue-1230-strand" title="Strand" onPress={strand} />
        <Button
          testID="issue-1230-direct-back"
          title="Direct back"
          disabled={selectedPage !== 0}
          onPress={() =>
            interrupt(2, 1.55, () =>
              pagerRef.current?.setPage(0, { animation: 'direct' })
            )
          }
        />
        <Button
          testID="issue-1230-direct-called-off"
          title="Direct called off"
          disabled={selectedPage !== 0}
          onPress={() =>
            interrupt(2, 0.6, () => {
              pagerRef.current?.setPage(0, { animation: 'direct' });
              pagerRef.current?.setPage(1);
            })
          }
        />
        <Button
          testID="issue-1230-direct-redirected"
          title="Direct redirected"
          disabled={selectedPage !== 0}
          onPress={() =>
            interrupt(2, 0.3, () => {
              pagerRef.current?.setPage(0, { animation: 'direct' });
              pagerRef.current?.setPage(2);
            })
          }
        />
        <Button
          testID="issue-1230-direct-after-jump"
          title="Direct after jump"
          disabled={selectedPage !== 0}
          onPress={() =>
            interrupt(1, 0.6, () => {
              pagerRef.current?.setPageWithoutAnimation(2);
              pagerRef.current?.setPage(0, { animation: 'direct' });
            })
          }
        />
        <Button
          testID="issue-1230-remove-pages"
          title={pageCount > 0 ? 'Remove pages' : 'Add pages'}
          disabled={pageCount > 0 && selectedPage !== 0}
          onPress={() =>
            pageCount > 0
              ? interrupt(2, 0.6, () => {
                  pagerRef.current?.setPage(0, { animation: 'direct' });
                  setPageCount(0);
                })
              : setPageCount(3)
          }
        />
        <Button
          testID="issue-1230-resize"
          title="Redirect and resize"
          disabled={selectedPage !== 0}
          onPress={() =>
            interrupt(1, 0.3, () => {
              pagerRef.current?.setPage(2);
              LayoutAnimation.configureNext({
                duration: 300,
                update: { type: 'linear' },
              });
              setIsNarrow((current) => !current);
            })
          }
        />
        <Button
          testID="issue-1230-append"
          title="Redirect and add a page"
          disabled={selectedPage !== 0 || pageCount !== 3}
          onPress={() =>
            interrupt(1, 0.3, () => {
              pagerRef.current?.setPage(2);
              setPageCount(4);
            })
          }
        />
        <Button
          testID="issue-1230-hide-on-drag"
          title="Hide on drag"
          onPress={() => {
            setEvents([]);
            midSlide.current = { past: 0.2, run: () => setIsHidden(true) };
          }}
        />
        <Button
          testID="issue-1230-slide-until-touched"
          title="Slide until touched"
          onPress={slideUntilTouched}
        />
      </View>
      <PagerView
        ref={pagerRef}
        testID="issue-1230-pager"
        onTouchStart={() => {
          clearInterval(sliding.current);
          if (isBetweenPages.current) {
            setStoppedSlides((current) => current + 1);
          }
        }}
        style={[
          styles.pager,
          isNarrow && styles.narrowPager,
          isHidden && styles.hiddenPager,
        ]}
        onPageSelected={(e) => {
          const position = e.nativeEvent.position;
          setSelectedPage(position);
          log(`selected ${position}`);
          // iOS reports the selection as the slide starts, so this redirect
          // always reaches the pager while it is still moving.
          const target = redirectTo.current;
          if (target !== null && position === 1) {
            redirectTo.current = null;
            pagerRef.current?.setPage(target);
          }
        }}
        onPageScroll={(e) => {
          const { position, offset } = e.nativeEvent;
          isBetweenPages.current = offset > 0.02 && offset < 0.98;
          const command = midSlide.current;
          if (command && position + offset > command.past) {
            midSlide.current = null;
            log(`cut at ${(position + offset).toFixed(2)}`);
            command.run();
          }
          // The pager sends the snapped page with no offset just before it
          // reports stopping, which is where it actually came to rest.
          if (offset === 0) {
            lastRest.current = position;
          }
        }}
        onPageScrollStateChanged={(e) => {
          if (e.nativeEvent.pageScrollState === 'idle') {
            log('idle at ' + String(lastRest.current));
          }
        }}
      >
        {PAGES.slice(0, pageCount).map((label, i) => (
          <View
            key={label}
            style={[styles.page, { backgroundColor: PAGE_COLORS[i] }]}
          >
            <Text testID={`issue-1230-label-${i}`} style={styles.pageLabel}>
              {label}
            </Text>
            {i === 0 && (
              <Pressable
                testID="issue-1230-hold"
                style={styles.hold}
                onPressIn={() =>
                  interrupt(1, 0.3, () =>
                    pagerRef.current?.setPageWithoutAnimation(2)
                  )
                }
              >
                <Text>Hold to slide, then jump</Text>
              </Pressable>
            )}
            <TextInput
              ref={(input) => {
                inputRefs.current[i] = input;
              }}
              testID={`issue-1230-input-${i}`}
              placeholder={`Input on ${label}`}
              style={styles.input}
              onFocus={() => {
                setFocusedInput(i);
                log(`focus ${i}`);
              }}
              onBlur={() => {
                setFocusedInput((current) => (current === i ? null : current));
                log(`blur ${i}`);
              }}
            />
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
  status: {
    padding: 12,
    fontSize: 16,
  },
  events: {
    // Fixed, because a log that reflows as it grows resizes the pager, which
    // stops a page change animating and hides the case this screen is for.
    height: 44,
    paddingHorizontal: 12,
    fontSize: 12,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    paddingBottom: 12,
  },
  pager: {
    flex: 1,
  },
  narrowPager: {
    marginRight: 50,
  },
  hiddenPager: {
    display: 'none',
  },
  page: {
    flex: 1,
    padding: 24,
  },
  hold: {
    paddingVertical: 16,
  },
  pageLabel: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: 'black',
    padding: 8,
    backgroundColor: 'white',
  },
});
