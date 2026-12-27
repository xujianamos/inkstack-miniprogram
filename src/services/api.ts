import { ApiError, request } from "./request";
import type {
  ApiListResponse,
  ApiPagination,
  ApiPostDetail,
  ApiPostListItem,
  ApiSite,
  ApiTagWithCount,
} from "@/types/api";

function malformedPayload(): ApiError {
  return new ApiError("数据格式异常，请稍后重试", 502);
}

export async function fetchSite(baseUrl?: string): Promise<ApiSite> {
  const body = await request<{ data: ApiSite }>("/api/v1/site", {}, baseUrl);
  if (!body || typeof body !== "object" || !body.data || typeof body.data.siteTitle !== "string") {
    throw malformedPayload();
  }
  return body.data;
}

export async function fetchTags(baseUrl?: string): Promise<ApiTagWithCount[]> {
  const body = await request<{ data: ApiTagWithCount[] }>("/api/v1/tags", {}, baseUrl);
  if (!body || typeof body !== "object" || !Array.isArray(body.data)) {
    throw malformedPayload();
  }
  return body.data;
}

export async function fetchPosts(
  params: { page?: number; pageSize?: number; tag?: string; search?: string } = {},
  baseUrl?: string,
): Promise<{ items: ApiPostListItem[]; pagination: ApiPagination }> {
  const body = await request<ApiListResponse<ApiPostListItem>>(
    "/api/v1/posts",
    { page: params.page, pageSize: params.pageSize, tag: params.tag, search: params.search },
    baseUrl,
  );
  if (
    !body ||
    typeof body !== "object" ||
    !Array.isArray(body.data) ||
    !body.pagination ||
    typeof body.pagination.totalPages !== "number"
  ) {
    throw malformedPayload();
  }
  return { items: body.data, pagination: body.pagination };
}

export async function fetchPost(slug: string, baseUrl?: string): Promise<ApiPostDetail> {
  const body = await request<{ data: ApiPostDetail }>(
    `/api/v1/posts/${encodeURIComponent(slug)}`,
    {},
    baseUrl,
  );
  if (
    !body ||
    typeof body !== "object" ||
    !body.data ||
    typeof body.data.content !== "string" ||
    typeof body.data.slug !== "string"
  ) {
    throw malformedPayload();
  }
  return body.data;
}
