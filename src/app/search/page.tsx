import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SearchWorkspace } from "@/components/search/SearchWorkspace";

export const metadata: Metadata = {
  title: "Tìm kiếm",
  description:
    "Tra cứu bài viết, hồ sơ bệnh hại và tài liệu vận hành.",
};

export const dynamic = "force-dynamic";

type SearchParams = {
  q?: string | string[];
  type?: string | string[];
  page?: string | string[];
  size?: string | string[];
  sortBy?: string | string[];
  sortDirection?: string | string[];
};

// Next.js 15+ passes searchParams as a Promise to server pages.
type SearchPageProps = {
  searchParams?: Promise<SearchParams>;
};

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function SearchPage(props: SearchPageProps) {
  const searchParams = await props.searchParams;
  // Only the farmer area has an article reader; engineers and admins open their knowledge list.
  const role = (await cookies()).get("durian-role")?.value;
  const articleBase = role === "ADMIN" ? "/dashboard/admin/knowledge"
    : role === "ENGINEER" || role === "EXPERT" ? "/dashboard/engineer/knowledge" : null;
  const initialQuery = first(searchParams?.q) ?? "";
  const initialType = first(searchParams?.type);
  const initialPage = Number(first(searchParams?.page) ?? 0);
  const initialSize = Number(first(searchParams?.size) ?? 10);
  const initialSortBy = first(searchParams?.sortBy) === "title" ? "title" : "updatedAt";
  const initialSortDirection =
    first(searchParams?.sortDirection) === "asc" ? "asc" : "desc";

  return (
    <SearchWorkspace
      knowledgeListHref={articleBase}
      initialQuery={initialQuery}
      initialType={initialType === "ARTICLE" || initialType === "DISEASE" ? initialType : ""}
      initialPage={Number.isFinite(initialPage) && initialPage >= 0 ? initialPage : 0}
      initialSize={Number.isFinite(initialSize) && initialSize > 0 ? initialSize : 10}
      initialSortBy={initialSortBy}
      initialSortDirection={initialSortDirection}
    />
  );
}
