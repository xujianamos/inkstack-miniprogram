import { beforeEach, describe, expect, it, vi } from "vitest";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("./request", () => ({
  request,
  ApiError: class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
}));

import { ApiError } from "./request";
import { fetchPost, fetchPosts, fetchSite, fetchTags } from "./api";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("api service", () => {
  it("fetchPosts passes filters and unwraps items + pagination", async () => {
    const pagination = { page: 1, pageSize: 10, total: 1, totalPages: 1 };
    request.mockResolvedValue({ data: [{ id: "p1" }], pagination });
    await expect(
      fetchPosts({ page: 1, pageSize: 10, tag: "nextjs", search: "cache" }, "https://x"),
    ).resolves.toEqual({ items: [{ id: "p1" }], pagination });
    expect(request).toHaveBeenCalledWith(
      "/api/v1/posts",
      { page: 1, pageSize: 10, tag: "nextjs", search: "cache" },
      "https://x",
    );
  });

  it("fetchPost encodes the slug", async () => {
    const post = { id: "p1", slug: "hello world", content: "# hi" };
    request.mockResolvedValue({ data: post });
    await expect(fetchPost("hello world", "https://x")).resolves.toEqual(post);
    expect(request).toHaveBeenCalledWith("/api/v1/posts/hello%20world", {}, "https://x");
  });

  it("fetchSite and fetchTags unwrap the data field", async () => {
    request.mockResolvedValueOnce({ data: { siteTitle: "墨栈博客" } });
    await expect(fetchSite("https://x")).resolves.toEqual({ siteTitle: "墨栈博客" });
    request.mockResolvedValueOnce({ data: [{ id: "t1" }] });
    await expect(fetchTags("https://x")).resolves.toEqual([{ id: "t1" }]);
  });

  it("rejects malformed payloads with a readable ApiError", async () => {
    request.mockResolvedValueOnce({ data: undefined, pagination: undefined });
    const postsError = await fetchPosts({}, "https://x").catch((e) => e);
    expect(postsError).toBeInstanceOf(ApiError);
    expect(postsError.message).toBe("数据格式异常，请稍后重试");
    expect(postsError.status).toBe(502);

    request.mockResolvedValueOnce({ data: "not-an-array" });
    const tagsError = await fetchTags("https://x").catch((e) => e);
    expect(tagsError).toBeInstanceOf(ApiError);
    expect(tagsError.message).toBe("数据格式异常，请稍后重试");

    request.mockResolvedValueOnce({ data: { id: "p1" } });
    const postError = await fetchPost("hello", "https://x").catch((e) => e);
    expect(postError).toBeInstanceOf(ApiError);
    expect(postError.message).toBe("数据格式异常，请稍后重试");

    request.mockResolvedValueOnce({});
    const siteError = await fetchSite("https://x").catch((e) => e);
    expect(siteError).toBeInstanceOf(ApiError);
    expect(siteError.message).toBe("数据格式异常，请稍后重试");
  });
});
