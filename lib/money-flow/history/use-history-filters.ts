'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DayText } from '@/lib/dates/day-label';
import { applyHistoryFilters, areFiltersActive, shouldLoadMoreForFilters } from './categories';
import type { FlowFilter, TxFilter } from './categories';
import { groupByDay } from './group-by-day';
import type { HistoryRow } from './group-by-day';
import type { HistoryItem } from './types';

export interface HistoryFiltersSource {
  /** The whole history loaded so far, newest first. */
  readonly items: readonly HistoryItem[];
  readonly hasNextPage: boolean;
  readonly isFetchingNextPage: boolean;
  readonly loadMoreFailed: boolean;
  readonly loadMore: () => void;
}

export interface HistoryFiltersModel {
  readonly flow: FlowFilter;
  readonly type: TxFilter;
  readonly setFlow: (flow: FlowFilter) => void;
  readonly setType: (type: TxFilter) => void;
  /** Back to "All" and "All types". */
  readonly clear: () => void;
  /** True when either choice narrows the list. */
  readonly active: boolean;
  /** The rows to draw: the items that match, under a heading for each day. */
  readonly rows: readonly HistoryRow[];
  /** How many items match. */
  readonly matchCount: number;
  /** Filters are hiding history that exists. Different from having no history at all. */
  readonly noMatch: boolean;
}

/**
 * The money-direction and type choices over the wallet history, and what they leave visible. While a choice
 * leaves too few rows and an older page exists, it asks for that page, so a filter never looks empty only
 * because its matches are further back. It never asks again after a failed page: the screen's Retry button is
 * the only way to try again, so a failing request is never repeated in a loop.
 */
export function useHistoryFilters(source: HistoryFiltersSource, dayText?: DayText): HistoryFiltersModel {
  const { items, hasNextPage, isFetchingNextPage, loadMoreFailed, loadMore } = source;
  const [flow, setFlow] = useState<FlowFilter>('all');
  const [type, setType] = useState<TxFilter>('all');

  const active = areFiltersActive({ flow, type });
  const visible = useMemo(() => applyHistoryFilters(items, { flow, type }), [items, flow, type]);
  const rows = useMemo(() => groupByDay(visible, undefined, dayText), [visible, dayText]);

  const shouldLoad =
    !loadMoreFailed &&
    shouldLoadMoreForFilters({ filtersActive: active, visibleCount: visible.length, hasNextPage, isFetchingNextPage });

  useEffect(() => {
    if (shouldLoad) loadMore();
  }, [shouldLoad, loadMore]);

  const clear = useCallback((): void => {
    setFlow('all');
    setType('all');
  }, []);

  return {
    flow,
    type,
    setFlow,
    setType,
    clear,
    active,
    rows,
    matchCount: visible.length,
    noMatch: active && items.length > 0 && visible.length === 0,
  };
}
