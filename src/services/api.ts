import { request } from "./request";
import type {
  ApiListResponse,
  ApiPagination,
  ApiPostDetail,
  ApiPostListItem,
  ApiSite,
  ApiTagWithCount,
} from "@/types/api";

export async function fetchSite(baseUrl?: string): Promise<ApiSite> {
  const body = await request<{ data: ApiSite }>("/api/v1/site", {}, baseUrl);
  return body.data;
}

export async function fetchTags(baseUrl?: string): Promise<ApiTagWithCount[]> {
  const body = await request<{ data: ApiTagWithCount[] }>("/api/v1/tags", {}, baseUrl);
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
  return { items: body.data, pagination: body.pagination };
}

export async function fetchPost(slug: string, baseUrl?: string): Promise<ApiPostDetail> {
  const body = await request<{ data: ApiPostDetail }>(
    `/api/v1/posts/${encodeURIComponent(slug)}`,
    {},
    baseUrl,
  );
  return body.data;
}
