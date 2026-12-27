// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchPosts } = vi.hoisted(() => ({ fetchPosts: vi.fn() }));
vi.mock("@/services/api", () => ({ fetchPosts }));
vi.mock("@/services/request", () => ({
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
}));

import { ApiError } from "@/services/request";
import { usePostList } from "./usePostList";

type Page = {
  items: { id: string }[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

function page(pageNumber: number, totalPages: number, ids: string[]): Page {
  return {
    items: ids.map((id) => ({ id })),
    pagination: { page: pageNumber, pageSize: 10, total: totalPages * 10, totalPages },
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("usePostList", () => {
  it("loads the first page on mount", async () => {
    fetchPosts.mockResolvedValue(page(1, 2, ["p1", "p2"]));
    const { result } = renderHook(() => usePostList());
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(fetchPosts).toHaveBeenCalledWith({
      page: 1,
      pageSize: 10,
      tag: undefined,
      search: undefined,
    });
  });

  it("loads the next page on loadMore and stops at the last page", async () => {
    fetchPosts.mockResolvedValueOnce(page(1, 2, ["p1"])).mockResolvedValueOnce(page(2, 2, ["p2"]));
    const { result } = renderHook(() => usePostList());
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.items.map((item) => item.id)).toEqual(["p1", "p2"]));

    act(() => result.current.loadMore());
    expect(fetchPosts).toHaveBeenCalledTimes(2);
  });

  it("ignores duplicate loadMore calls while a request is in flight", async () => {
    const second = deferred<never>();
    fetchPosts.mockResolvedValueOnce(page(1, 2, ["p1"])).mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => usePostList());
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    act(() => {
      result.current.loadMore();
      result.current.loadMore();
    });
    expect(fetchPosts).toHaveBeenCalledTimes(2);

    await act(async () => {
      second.resolve(page(2, 2, ["p2"]) as never);
      await second.promise;
    });
    await waitFor(() => expect(result.current.items).toHaveLength(2));
  });

  it("retries a failed loadMore after the error is shown", async () => {
    fetchPosts
      .mockResolvedValueOnce(page(1, 2, ["p1"]))
      .mockRejectedValueOnce(new ApiError("网络异常，请稍后重试", 0))
      .mockResolvedValueOnce(page(2, 2, ["p2"]));
    const { result } = renderHook(() => usePostList());
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.error).toBe("网络异常，请稍后重试"));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.items.map((item) => item.id)).toEqual(["p1", "p2"]));
    expect(result.current.error).toBeNull();
  });

  it("reloads the first page on retry after an initial failure", async () => {
    fetchPosts
      .mockRejectedValueOnce(new ApiError("服务器错误", 500))
      .mockResolvedValueOnce(page(1, 1, ["p1"]));
    const { result } = renderHook(() => usePostList());
    await waitFor(() => expect(result.current.error).toBe("服务器错误"));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.items.map((item) => item.id)).toEqual(["p1"]));
    expect(result.current.error).toBeNull();
  });

  it("replaces the list with page 1 on refresh", async () => {
    fetchPosts.mockResolvedValueOnce(page(1, 2, ["p1"])).mockResolvedValueOnce(page(1, 2, ["p9"]));
    const { result } = renderHook(() => usePostList());
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.items.map((item) => item.id)).toEqual(["p9"]);
    expect(fetchPosts).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 10,
      tag: undefined,
      search: undefined,
    });
  });

  it("drops stale responses after the query changes", async () => {
    const first = deferred<never>();
    fetchPosts
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(page(1, 1, ["fresh"]));
    const { result, rerender } = renderHook(({ tag }: { tag: string }) => usePostList({ tag }), {
      initialProps: { tag: "a" },
    });
    rerender({ tag: "b" });
    await waitFor(() => expect(result.current.items.map((item) => item.id)).toEqual(["fresh"]));

    await act(async () => {
      first.resolve(page(1, 1, ["stale"]) as never);
      await first.promise;
    });
    expect(result.current.items.map((item) => item.id)).toEqual(["fresh"]);
  });
});
