// 与主仓库 src/lib/api/serialize.ts 的响应字段逐字对应（设计文档第 5 节）

export type ApiTag = {
  id: string;
  name: string;
  slug: string;
  color: string;
};

export type ApiTagWithCount = ApiTag & {
  description: string | null;
  postCount: number;
};

export type ApiPostListItem = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  publishedAt: string | null;
  createdAt: string;
  readingTime: number | null;
  viewCount: number;
  tags: ApiTag[];
  author: { name: string | null; image: string | null };
};

export type ApiPostDetail = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  coverImage: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  readingTime: number | null;
  viewCount: number;
  tags: ApiTag[];
  author: { name: string | null; image: string | null; bio: string | null };
};

export type ApiSite = {
  siteTitle: string;
  siteDescription: string;
  defaultCoverImage: string | null;
};

export type ApiPagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type ApiListResponse<T> = {
  data: T[];
  pagination: ApiPagination;
};

export type ApiUser = {
  id: string;
  name: string | null;
  image: string | null;
  phone: string | null;
  role: "USER" | "ADMIN";
};

export type ApiLoginResult = {
  token: string;
  user: ApiUser;
  isNew: boolean;
};
