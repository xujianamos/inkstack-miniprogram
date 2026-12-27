import { beforeEach, describe, expect, it, vi } from "vitest";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("./request", () => ({ request }));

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
    request.mockResolvedValue({ data: { id: "p1" } });
    await expect(fetchPost("hello world", "https://x")).resolves.toEqual({ id: "p1" });
    expect(request).toHaveBeenCalledWith("/api/v1/posts/hello%20world", {}, "https://x");
  });

  it("fetchSite and fetchTags unwrap the data field", async () => {
    request.mockResolvedValueOnce({ data: { siteTitle: "墨栈博客" } });
    await expect(fetchSite("https://x")).resolves.toEqual({ siteTitle: "墨栈博客" });
    request.mockResolvedValueOnce({ data: [{ id: "t1" }] });
    await expect(fetchTags("https://x")).resolves.toEqual([{ id: "t1" }]);
  });
});
