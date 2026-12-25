import React from "react";
import { notFound } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import {
  getCollectionDetail,
  getCollectionsByKind,
  getUserProgressMap,
} from "@/lib/data/queries";
import { CollectionDirectory } from "@/components/workspace/collection-directory";
import { SheetWorkspace } from "@/components/workspace/sheet-workspace";
import type { CollectionKind } from "@/types/database";

interface KindDirectoryOptions {
  kind: CollectionKind | CollectionKind[];
  subCategory?: string;
  title: string;
  subtitle: string;
  basePath: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  itemLabel?: string;
  autoOpenSingle?: boolean;
}

export async function KindDirectoryView({
  kind,
  subCategory,
  title,
  subtitle,
  basePath,
  searchable = true,
  searchPlaceholder,
  itemLabel = "Questions",
  autoOpenSingle = false,
}: KindDirectoryOptions) {
  const { user } = await getCurrentSessionUser();
  const all = await getCollectionsByKind(kind);
  const filtered = subCategory
    ? all.filter(
        (c) => c.sub_category.toLowerCase() === subCategory.toLowerCase()
      )
    : all;

  if (autoOpenSingle && filtered.length === 1 && user) {
    const detail = await getCollectionDetail(filtered[0].slug);
    if (detail.collection) {
      const progress = await getUserProgressMap(user.id);
      return (
        <SheetWorkspace
          collection={detail.collection}
          sections={detail.sections}
          items={detail.items}
          initialProgress={progress}
          isAdmin={user.isAdmin}
        />
      );
    }
  }

  return (
    <CollectionDirectory
      title={title}
      subtitle={subtitle}
      basePath={basePath}
      collections={filtered}
      searchable={searchable}
      searchPlaceholder={searchPlaceholder}
      itemLabel={itemLabel}
      isAdmin={user?.isAdmin}
    />
  );
}

export async function CollectionSlugView({ slug }: { slug: string }) {
  const { user } = await getCurrentSessionUser();
  const detail = await getCollectionDetail(slug);
  if (!detail.collection) {
    notFound();
  }

  const progress = user ? await getUserProgressMap(user.id) : {};

  return (
    <SheetWorkspace
      collection={detail.collection}
      sections={detail.sections}
      items={detail.items}
      initialProgress={progress}
      isAdmin={user?.isAdmin}
    />
  );
}
