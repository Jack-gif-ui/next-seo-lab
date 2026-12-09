import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { REVALIDATE_SECRET } from "@/lib/site";

/**
 * 【SEO owner ★★★★】按需 ISR 缓存刷新接口 (/api/seo/revalidate)
 * 标记已部署版本的页面缓存待刷新。配置 TS 文件里的改动仍需重新构建部署。
 */
export async function POST(req: NextRequest) {
  const token = req.headers.get("x-seo-token");
  if (!REVALIDATE_SECRET || token !== REVALIDATE_SECRET) {
    return NextResponse.json(
      { error: "Unauthorized: invalid x-seo-token" },
      { status: 401 },
    );
  }

  let body: { paths?: unknown } | null;
  try {
    body = (await req.json()) as { paths?: unknown } | null;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const paths = body?.paths;
  if (
    !Array.isArray(paths) || paths.length === 0 ||
    !paths.every((path) => typeof path === "string" && /^\/(?!\/)[^?#]*$/.test(path))
  ) {
    return NextResponse.json(
      { error: "Provide non-empty paths array, e.g. [\"/w/wholesale-wireless-charger.html\"]" },
      { status: 400 },
    );
  }

  for (const path of paths) {
    revalidatePath(path);
  }

  return NextResponse.json({
    revalidated: paths,
    timestamp: new Date().toISOString(),
  });
}
