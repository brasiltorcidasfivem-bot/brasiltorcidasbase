import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

function fmtNumber(n: number | undefined | null): string {
  if (!n) return "0";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

function fmtDuration(seconds: number | undefined | null): string {
  if (!seconds) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function fmtDate(d: string | undefined | null): string {
  if (!d || d.length < 8) return "—";
  return `${d.slice(6, 8)}/${d.slice(4, 6)}/${d.slice(0, 4)}`;
}

function extractHashtags(text: string): string[] {
  const matches = text.match(/#[\wÀ-ÿ]+/g) ?? [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const h of matches.map((x) => x.toLowerCase())) {
    if (!seen.has(h)) { seen.add(h); result.push(h); }
  }
  return result;
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "URL obrigatória" }, { status: 400 });

  try {
    const { stdout } = await execAsync(
      `yt-dlp --dump-json --no-playlist "${url}" 2>/dev/null`,
      { timeout: 30_000 }
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let v: any = {};
    try { v = JSON.parse(stdout.trim()); } catch {
      return NextResponse.json({ error: "Vídeo não encontrado ou URL inválida." }, { status: 400 });
    }

    const description: string = v.description ?? "";
    const tags: string[] = v.tags ?? [];

    // Hashtags: from dedicated field OR parsed from description/title
    const rawHashtags: string[] = v.tags?.filter((t: string) => t.startsWith("#")) ?? [];
    const descHashtags = extractHashtags(description);
    const titleHashtags = extractHashtags(v.title ?? "");
    const seen = new Set<string>();
    const allHashtags: string[] = [];
    for (const h of [...rawHashtags, ...descHashtags, ...titleHashtags]) {
      if (!seen.has(h)) { seen.add(h); allHashtags.push(h); }
    }

    return NextResponse.json({
      id: v.id ?? "",
      title: v.title ?? "Sem título",
      url: v.webpage_url ?? url,
      thumbnail: v.thumbnail ?? "",
      views: fmtNumber(v.view_count),
      likes: fmtNumber(v.like_count),
      duration: fmtDuration(v.duration),
      uploadDate: fmtDate(v.upload_date),
      description,
      hashtags: allHashtags,
      tags: tags.filter((t) => !t.startsWith("#")).slice(0, 50),
      channel: v.channel ?? v.uploader ?? "",
    });
  } catch (err) {
    console.error("video route error:", err);
    return NextResponse.json(
      { error: "Não foi possível extrair metadados. Verifique a URL." },
      { status: 500 }
    );
  }
}
