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

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "URL obrigatória" }, { status: 400 });

  try {
    // Extract channel info (first video's uploader data + playlist)
    const { stdout: infoRaw } = await execAsync(
      `yt-dlp --flat-playlist --dump-json --playlist-end 1 "${url}" 2>/dev/null | head -1`,
      { timeout: 30_000 }
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let channelInfo: any = {};
    try { channelInfo = JSON.parse(infoRaw.trim()); } catch { /* empty */ }

    // Get top videos sorted by view count
    const { stdout: videosRaw } = await execAsync(
      `yt-dlp --flat-playlist --dump-json "${url}" 2>/dev/null`,
      { timeout: 60_000 }
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const videos: any[] = videosRaw
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => { try { return JSON.parse(line); } catch { return null; } })
      .filter(Boolean);

    // Sort by view count descending, take top 10
    const topVideos = videos
      .sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0))
      .slice(0, 10)
      .map((v) => ({
        id: v.id ?? "",
        title: v.title ?? "Sem título",
        url: v.webpage_url ?? v.url ?? `https://youtube.com/watch?v=${v.id}`,
        thumbnail: v.thumbnail ?? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
        views: fmtNumber(v.view_count),
        likes: fmtNumber(v.like_count),
        duration: fmtDuration(v.duration),
        uploadDate: fmtDate(v.upload_date),
        description: "",
        hashtags: [],
        tags: [],
        channel: v.channel ?? v.uploader ?? "",
      }));

    const channelMeta = channelInfo?.channel_follower_count
      ? channelInfo
      : videos[0] ?? {};

    const totalViews = videos.reduce((acc, v) => acc + (v.view_count ?? 0), 0);

    return NextResponse.json({
      id: channelMeta.channel_id ?? channelMeta.uploader_id ?? "",
      title: channelMeta.channel ?? channelMeta.uploader ?? "Canal",
      description: channelMeta.description?.slice(0, 300) ?? "",
      thumbnail:
        channelMeta.channel_thumbnails?.[0]?.url ??
        channelMeta.thumbnail ??
        `https://i.ytimg.com/vi/${videos[0]?.id}/hqdefault.jpg`,
      subscribers: fmtNumber(channelMeta.channel_follower_count),
      totalViews: fmtNumber(totalViews),
      videoCount: String(videos.length),
      topVideos,
    });
  } catch (err) {
    console.error("channel route error:", err);
    return NextResponse.json(
      { error: "Não foi possível analisar o canal. Verifique a URL e tente novamente." },
      { status: 500 }
    );
  }
}
