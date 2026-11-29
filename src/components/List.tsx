import type { Ref } from 'react';
import { FlatList, type FlatListProps } from 'react-native';

/**
 * FlatList with view clipping turned off. Android enables it by default, and
 * Fabric then crashes when it re-inserts a clipped row ("addViewAt: failed to
 * insert view", "Invalid clipping state").
 */
export function List<T>(props: FlatListProps<T> & { ref?: Ref<FlatList<T>> }) {
  return <FlatList removeClippedSubviews={false} {...props} />;
}
