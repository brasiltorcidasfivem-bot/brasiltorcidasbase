import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import { writeFile, unlink, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { existsSync } from "fs";

const execAsync = promisify(exec);

const UPLOAD_DIR = join(process.cwd(), "public", "creator-output");

async function ensureDir() {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureDir();

    const form = await req.formData();
    const file = form.get("video") as File | null;

    if (!file) return NextResponse.json({ error: "Arquivo de vídeo obrigatório" }, { status: 400 });

    const maxBytes = 500 * 1024 * 1024; // 500 MB
    if (file.size > maxBytes) {
      return NextResponse.json({ error: "Arquivo muito grande (máx 500 MB)" }, { status: 400 });
    }

    // Validate MIME type
    const allowed = ["video/mp4", "video/quicktime", "video/x-msvideo", "video/x-matroska", "video/webm"];
    if (!allowed.includes(file.type) && !file.name.match(/\.(mp4|mov|avi|mkv|webm)$/i)) {
      return NextResponse.json({ error: "Formato não suportado. Use MP4, MOV, AVI, MKV ou WebM." }, { status: 400 });
    }

    const id = randomUUID();
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "mp4";
    const inputPath = join(UPLOAD_DIR, `${id}-input.${ext}`);
    const outputPath = join(UPLOAD_DIR, `${id}-no-audio.mp4`);

    // Write uploaded file
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(inputPath, buffer);

    // Remove audio with ffmpeg: copy video stream, discard audio
    await execAsync(
      `ffmpeg -i "${inputPath}" -c:v copy -an "${outputPath}" -y`,
      { timeout: 120_000 }
    );

    // Delete input to save space
    await unlink(inputPath).catch(() => {});

    // Schedule cleanup of output after 1h
    setTimeout(() => unlink(outputPath).catch(() => {}), 3_600_000);

    return NextResponse.json({
      downloadUrl: `/creator-output/${id}-no-audio.mp4`,
      filename: `${file.name.replace(/\.[^.]+$/, "")}-sem-audio.mp4`,
    });
  } catch (err) {
    console.error("audio-remove error:", err);
    return NextResponse.json(
      { error: "Erro ao processar o vídeo. Tente novamente." },
      { status: 500 }
    );
  }
}

export const config = { api: { bodyParser: false } };
