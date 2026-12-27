import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPosts } from "@/services/api";
import { ApiError } from "@/services/request";
import type { ApiPagination, ApiPostListItem } from "@/types/api";

export interface PostListQuery {
  tag?: string;
  search?: string;
  pageSize?: number;
}

export function usePostList(query: PostListQuery = {}) {
  const { tag, search, pageSize = 10 } = query;

  const [items, setItems] = useState<ApiPostListItem[]>([]);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestSeq = useRef(0);
  const loadingRef = useRef(false);

  const fetchPage = useCallback(
    async (page: number, mode: "replace" | "append") => {
      const seq = ++requestSeq.current;
      loadingRef.current = true;
      setLoading(true);
      setError(null);
      try {
        const res = await fetchPosts({ page, pageSize, tag, search });
        if (seq !== requestSeq.current) return;
        setItems((prev) => (mode === "replace" ? res.items : [...prev, ...res.items]));
        setPagination(res.pagination);
      } catch (e) {
        if (seq !== requestSeq.current) return;
        setError(e instanceof ApiError ? e.message : "加载失败，请稍后重试");
      } finally {
        if (seq === requestSeq.current) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    },
    [pageSize, tag, search],
  );

  useEffect(() => {
    setItems([]);
    setPagination(null);
    setError(null);
    void fetchPage(1, "replace");
    return () => {
      requestSeq.current++;
      loadingRef.current = false;
    };
  }, [fetchPage]);

  const refresh = useCallback(async () => {
    await fetchPage(1, "replace");
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (loadingRef.current || error) return;
    if (!pagination || pagination.page >= pagination.totalPages) return;
    void fetchPage(pagination.page + 1, "append");
  }, [error, pagination, fetchPage]);

  const retry = useCallback(() => {
    if (items.length === 0) {
      void fetchPage(1, "replace");
      return;
    }
    if (!pagination || pagination.page >= pagination.totalPages) return;
    void fetchPage(pagination.page + 1, "append");
  }, [items.length, pagination, fetchPage]);

  return {
    items,
    pagination,
    loading,
    initialLoading: loading && items.length === 0,
    error,
    refresh,
    loadMore,
    retry,
  };
}
