"use client";

import { useState, useRef } from "react";
import { cn } from "@/lib/utils";

type Tab = "canal" | "video" | "audio";

interface ChannelData {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  subscribers: string;
  totalViews: string;
  videoCount: string;
  topVideos: VideoMeta[];
}

interface VideoMeta {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  views: string;
  likes: string;
  duration: string;
  uploadDate: string;
  description: string;
  hashtags: string[];
  tags: string[];
  channel: string;
}

export default function CreatorContent() {
  const [tab, setTab] = useState<Tab>("canal");

  const [channelUrl, setChannelUrl] = useState("");
  const [channelData, setChannelData] = useState<ChannelData | null>(null);
  const [channelLoading, setChannelLoading] = useState(false);
  const [channelError, setChannelError] = useState("");

  const [videoUrl, setVideoUrl] = useState("");
  const [videoData, setVideoData] = useState<VideoMeta | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState("");
  const [copiedTags, setCopiedTags] = useState(false);

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioRemoving, setAudioRemoving] = useState(false);
  const [audioResult, setAudioResult] = useState<string | null>(null);
  const [audioError, setAudioError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function analyzeChannel() {
    if (!channelUrl.trim()) return;
    setChannelLoading(true);
    setChannelError("");
    setChannelData(null);
    try {
      const res = await fetch(`/api/creator/channel?url=${encodeURIComponent(channelUrl)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao analisar canal");
      setChannelData(data);
    } catch (e: unknown) {
      setChannelError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setChannelLoading(false);
    }
  }

  async function extractVideo() {
    if (!videoUrl.trim()) return;
    setVideoLoading(true);
    setVideoError("");
    setVideoData(null);
    try {
      const res = await fetch(`/api/creator/video?url=${encodeURIComponent(videoUrl)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao extrair metadados");
      setVideoData(data);
    } catch (e: unknown) {
      setVideoError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setVideoLoading(false);
    }
  }

  async function removeAudio() {
    if (!audioFile) return;
    setAudioRemoving(true);
    setAudioError("");
    setAudioResult(null);
    try {
      const form = new FormData();
      form.append("video", audioFile);
      const res = await fetch("/api/creator/audio-remove", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao processar vídeo");
      setAudioResult(data.downloadUrl);
    } catch (e: unknown) {
      setAudioError(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setAudioRemoving(false);
    }
  }

  function copyAll(items: string[]) {
    navigator.clipboard.writeText(items.join(" "));
    setCopiedTags(true);
    setTimeout(() => setCopiedTags(false), 2000);
  }

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "canal", label: "Analisador de Canal", icon: "📊" },
    { id: "video", label: "Extrator de Dados", icon: "🔍" },
    { id: "audio", label: "Remover Áudio", icon: "🔇" },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-5 pb-0 border-b border-white/[0.07] bg-surface-1 flex-shrink-0">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-xl font-extrabold leading-none mb-1">Creator Tools</h1>
            <p className="text-xs text-muted-foreground">Analise canais, extraia hashtags e processe vídeos</p>
          </div>
        </div>
        <div className="flex gap-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "px-4 py-2.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap",
                tab === t.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {/* ── ANALISADOR DE CANAL ── */}
        {tab === "canal" && (
          <div className="flex flex-col gap-5 max-w-5xl">
            <div className="glass-card p-5">
              <h2 className="font-bold mb-3">URL do Canal YouTube</h2>
              <div className="flex gap-3">
                <input
                  className="input flex-1"
                  placeholder="https://youtube.com/@seucanal  ou  https://youtube.com/channel/UC..."
                  value={channelUrl}
                  onChange={(e) => setChannelUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && analyzeChannel()}
                />
                <button
                  className="btn-primary px-6"
                  onClick={analyzeChannel}
                  disabled={channelLoading || !channelUrl.trim()}
                >
                  {channelLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Analisando...
                    </span>
                  ) : (
                    "Analisar"
                  )}
                </button>
              </div>
              {channelError && (
                <p className="text-red-400 text-sm mt-2">{channelError}</p>
              )}
            </div>

            {channelData && (
              <>
                {/* Profile */}
                <div className="glass-card p-5 flex gap-5 items-start">
                  {channelData.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={channelData.thumbnail} alt={channelData.title} className="w-20 h-20 rounded-full object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-extrabold mb-1">{channelData.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{channelData.description}</p>
                    <div className="flex gap-4 flex-wrap">
                      {[
                        { label: "Inscritos", value: channelData.subscribers },
                        { label: "Visualizações totais", value: channelData.totalViews },
                        { label: "Vídeos", value: channelData.videoCount },
                      ].map((s) => (
                        <div key={s.label} className="bg-surface-2 rounded-xl px-4 py-2 text-center">
                          <div className="text-lg font-extrabold text-primary">{s.value}</div>
                          <div className="text-xs text-muted-foreground">{s.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Top videos */}
                <div className="glass-card p-5">
                  <h3 className="font-bold mb-4 flex items-center gap-2">
                    🏆 Vídeos Mais Vistos
                    <span className="badge badge-primary text-xs">{channelData.topVideos.length}</span>
                  </h3>
                  <div className="flex flex-col gap-3">
                    {channelData.topVideos.map((v, i) => (
                      <div key={v.id} className="flex gap-3 items-center bg-surface-2 rounded-xl p-3 hover:bg-surface-3 transition-colors">
                        <span className="text-2xl font-black text-muted-foreground w-7 text-center">{i + 1}</span>
                        {v.thumbnail && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={v.thumbnail} alt={v.title} className="w-24 h-14 rounded-lg object-cover flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <a href={v.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-sm hover:text-primary transition-colors line-clamp-2">
                            {v.title}
                          </a>
                          <div className="flex gap-3 mt-1 flex-wrap text-xs text-muted-foreground">
                            <span>👁 {v.views} views</span>
                            <span>👍 {v.likes}</span>
                            <span>⏱ {v.duration}</span>
                            <span>📅 {v.uploadDate}</span>
                          </div>
                        </div>
                        <button
                          className="btn-ghost text-xs px-3"
                          onClick={() => { setVideoUrl(v.url); setTab("video"); }}
                        >
                          Extrair dados →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {!channelData && !channelLoading && (
              <div className="glass-card p-10 text-center text-muted-foreground">
                <p className="text-4xl mb-3">📊</p>
                <p className="font-semibold">Cole a URL de um canal do YouTube</p>
                <p className="text-sm">Ex: https://youtube.com/@MrBeast</p>
              </div>
            )}
          </div>
        )}

        {/* ── EXTRATOR DE DADOS ── */}
        {tab === "video" && (
          <div className="flex flex-col gap-5 max-w-5xl">
            <div className="glass-card p-5">
              <h2 className="font-bold mb-3">URL do Vídeo</h2>
              <div className="flex gap-3">
                <input
                  className="input flex-1"
                  placeholder="https://youtube.com/watch?v=...  ou  https://tiktok.com/..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && extractVideo()}
                />
                <button
                  className="btn-primary px-6"
                  onClick={extractVideo}
                  disabled={videoLoading || !videoUrl.trim()}
                >
                  {videoLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Extraindo...
                    </span>
                  ) : (
                    "Extrair"
                  )}
                </button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Suporta YouTube, TikTok, Instagram Reels, Twitter/X e +1000 plataformas
              </p>
              {videoError && <p className="text-red-400 text-sm mt-2">{videoError}</p>}
            </div>

            {videoData && (
              <>
                {/* Video info */}
                <div className="glass-card p-5 flex gap-4 items-start">
                  {videoData.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={videoData.thumbnail} alt={videoData.title} className="w-40 h-24 rounded-xl object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <a href={videoData.url} target="_blank" rel="noopener noreferrer" className="text-base font-extrabold hover:text-primary transition-colors line-clamp-2 mb-1 block">
                      {videoData.title}
                    </a>
                    <p className="text-sm text-muted-foreground mb-2">{videoData.channel}</p>
                    <div className="flex gap-3 flex-wrap text-sm">
                      <span>👁 {videoData.views} views</span>
                      <span>👍 {videoData.likes}</span>
                      <span>⏱ {videoData.duration}</span>
                      <span>📅 {videoData.uploadDate}</span>
                    </div>
                  </div>
                </div>

                {/* Hashtags */}
                {videoData.hashtags.length > 0 && (
                  <div className="glass-card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold">
                        # Hashtags Extraídas
                        <span className="ml-2 badge badge-primary text-xs">{videoData.hashtags.length}</span>
                      </h3>
                      <button
                        className={cn("btn-primary text-xs px-4", copiedTags && "bg-green-600")}
                        onClick={() => copyAll(videoData.hashtags)}
                      >
                        {copiedTags ? "✓ Copiado!" : "📋 Copiar todas"}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {videoData.hashtags.map((h) => (
                        <span
                          key={h}
                          className="bg-primary/10 text-primary border border-primary/20 rounded-full px-3 py-1 text-sm font-semibold cursor-pointer hover:bg-primary/20 transition-colors"
                          onClick={() => navigator.clipboard.writeText(h)}
                          title="Clique para copiar"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tags */}
                {videoData.tags.length > 0 && (
                  <div className="glass-card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold">
                        🏷️ Tags do Vídeo
                        <span className="ml-2 badge badge-secondary text-xs">{videoData.tags.length}</span>
                      </h3>
                      <button className="btn-ghost text-xs" onClick={() => copyAll(videoData.tags)}>
                        Copiar todas
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {videoData.tags.map((t) => (
                        <span key={t} className="bg-surface-2 border border-white/[0.07] rounded-full px-3 py-1 text-xs text-muted-foreground cursor-pointer hover:text-foreground hover:bg-surface-3 transition-colors" onClick={() => navigator.clipboard.writeText(t)}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Description */}
                <div className="glass-card p-5">
                  <h3 className="font-bold mb-3">📝 Descrição Completa</h3>
                  <div className="relative">
                    <pre className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">{videoData.description || "Sem descrição"}</pre>
                    <button
                      className="btn-ghost text-xs mt-2"
                      onClick={() => navigator.clipboard.writeText(videoData.description)}
                    >
                      📋 Copiar descrição
                    </button>
                  </div>
                </div>

                {/* Ideas box */}
                <div className="glass-card p-5 border border-yellow-500/20 bg-yellow-500/5">
                  <h3 className="font-bold mb-2 text-yellow-400">💡 Ideias para Conteúdo Original</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    Use as hashtags e o tema deste vídeo para criar seu próprio conteúdo original — não faça repost de vídeos de terceiros sem autorização do criador.
                  </p>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Grave seu próprio vídeo sobre o mesmo tema/tendência</li>
                    <li>Use as hashtags extraídas no seu vídeo original</li>
                    <li>Adapte a estrutura da descrição para o seu conteúdo</li>
                    <li>Referencie o vídeo original nos créditos se necessário</li>
                  </ul>
                </div>
              </>
            )}

            {!videoData && !videoLoading && (
              <div className="glass-card p-10 text-center text-muted-foreground">
                <p className="text-4xl mb-3">🔍</p>
                <p className="font-semibold">Cole a URL de qualquer vídeo</p>
                <p className="text-sm">YouTube · TikTok · Instagram · Twitter/X · Twitch · e mais</p>
              </div>
            )}
          </div>
        )}

        {/* ── REMOVER ÁUDIO ── */}
        {tab === "audio" && (
          <div className="flex flex-col gap-5 max-w-3xl">
            <div className="glass-card p-5 border border-blue-500/20 bg-blue-500/5">
              <h3 className="font-bold text-blue-400 mb-2">ℹ️ Como funciona</h3>
              <p className="text-sm text-muted-foreground">
                Faça upload do seu vídeo e removemos a trilha de áudio (música com copyright).
                Depois adicione uma música royalty-free da <strong>YouTube Audio Library</strong>, <strong>Pixabay</strong> ou <strong>Uppbeat</strong>.
              </p>
            </div>

            <div className="glass-card p-5">
              <h2 className="font-bold mb-4">Upload do Vídeo</h2>
              <div
                className="border-2 border-dashed border-white/10 rounded-xl p-10 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file) setAudioFile(file);
                }}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && setAudioFile(e.target.files[0])}
                />
                {audioFile ? (
                  <>
                    <p className="text-4xl mb-2">🎬</p>
                    <p className="font-bold">{audioFile.name}</p>
                    <p className="text-sm text-muted-foreground">{(audioFile.size / 1024 / 1024).toFixed(1)} MB</p>
                  </>
                ) : (
                  <>
                    <p className="text-4xl mb-2">📂</p>
                    <p className="font-semibold">Arraste o vídeo aqui ou clique para selecionar</p>
                    <p className="text-sm text-muted-foreground mt-1">MP4, MOV, AVI, MKV — máx. 500MB</p>
                  </>
                )}
              </div>

              {audioFile && (
                <button
                  className="btn-primary w-full mt-4 justify-center"
                  onClick={removeAudio}
                  disabled={audioRemoving}
                >
                  {audioRemoving ? (
                    <span className="flex items-center gap-2 justify-center">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Removendo áudio com FFmpeg...
                    </span>
                  ) : (
                    "🔇 Remover Áudio"
                  )}
                </button>
              )}
              {audioError && <p className="text-red-400 text-sm mt-2">{audioError}</p>}
            </div>

            {audioResult && (
              <div className="glass-card p-5 border border-green-500/20 bg-green-500/5">
                <h3 className="font-bold text-green-400 mb-3">✅ Áudio removido com sucesso!</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Seu vídeo sem áudio está pronto. Agora adicione uma música royalty-free:
                </p>
                <a
                  href={audioResult}
                  download
                  className="btn-primary inline-flex gap-2"
                >
                  ⬇️ Baixar vídeo sem áudio
                </a>
                <div className="mt-4 flex flex-col gap-2">
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Músicas royalty-free</p>
                  {[
                    { name: "YouTube Audio Library", url: "https://studio.youtube.com/channel/music" },
                    { name: "Pixabay Music", url: "https://pixabay.com/music/" },
                    { name: "Uppbeat (gratuito)", url: "https://uppbeat.io" },
                  ].map((s) => (
                    <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                      → {s.name}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
