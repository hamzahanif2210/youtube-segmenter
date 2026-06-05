import { NextApiRequest, NextApiResponse } from 'next';
import youtubeDl from 'youtube-dl-exec';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

export const config = {
  api: { bodyParser: true, responseLimit: false },
};

const FFMPEG_DIR = path.dirname(ffmpegInstaller.path);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { url } = req.body as { url: string };
  if (!url || (!url.includes('youtube.com/') && !url.includes('youtu.be/'))) {
    return res.status(400).json({ error: 'Invalid YouTube URL' });
  }

  const sessionId = uuidv4();
  const sessionDir = path.join('/tmp', sessionId);
  fs.mkdirSync(sessionDir, { recursive: true });

  try {
    // 1. Fetch metadata
    const info = await youtubeDl(url, {
      dumpSingleJson: true,
      noWarnings: true,
      noCheckCertificates: true,
      preferFreeFormats: true,
      addHeader: ['referer:youtube.com', 'user-agent:googlebot'],
    }) as Record<string, unknown>;

    const title = String(info.title ?? 'Untitled');
    const duration = Number(info.duration ?? 0);

    // 2. Download best mp4 video (video + audio merged)
    await youtubeDl(url, {
      format: 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
      mergeOutputFormat: 'mp4',
      output: path.join(sessionDir, 'original.%(ext)s'),
      noPlaylist: true,
      noWarnings: true,
      noCheckCertificates: true,
      ffmpegLocation: FFMPEG_DIR,
    });

    // Normalise to original.mp4 regardless of what yt-dlp chose
    const mp4Path = path.join(sessionDir, 'original.mp4');
    if (!fs.existsSync(mp4Path)) {
      const files = fs.readdirSync(sessionDir);
      const videoFile = files.find((f) => /\.(mp4|mkv|webm|mov)$/.test(f));
      if (!videoFile) throw new Error('Video file not found after download');
      fs.renameSync(path.join(sessionDir, videoFile), mp4Path);
    }

    res.status(200).json({ sessionId, title, duration });
  } catch (err: unknown) {
    fs.rmSync(sessionDir, { recursive: true, force: true });
    const message = err instanceof Error ? err.message : 'Download failed';
    res.status(500).json({ error: message });
  }
}
