const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

export function parseDurationTextToSeconds(text) {
  if (!text || typeof text !== 'string') return 0;
  // Support ISO 8601 (PT1H2M30S) or colon-separated (1:02:30 / 12:34)
  const iso = text.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (iso) {
    const h = Number(iso[1] || 0);
    const m = Number(iso[2] || 0);
    const s = Number(iso[3] || 0);
    return h * 3600 + m * 60 + s;
  }
  const clean = text.trim();
  if (!/^\d{1,2}(:\d{2}){1,2}$/.test(clean)) return 0;
  const parts = clean.split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

export function formatSecondsToDuration(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (sec === 0) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return s > 0 ? `${m}m ${s}s` : `${m} min`;
  return `${s}s`;
}

export function formatCourseTotalDuration(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (sec === 0) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return `${Math.max(1, m)} min`;
}

export function extractChaptersFromDescription(description, totalSeconds = 0) {
  if (!description || typeof description !== 'string') return [];
  const lines = description.split(/\r?\n/);
  const raw = [];
  const timestampRegex = /(?:^|[\s(\[-])(\d{1,2}:\d{2}(?::\d{2})?)(?:[\s)\]-]|$)/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(timestampRegex);
    if (!match) continue;
    const startSeconds = parseDurationTextToSeconds(match[1]);
    // Remove timestamp and surrounding punctuation to extract chapter title
    let title = trimmed
      .replace(match[1], '')
      .replace(/^[\s\-–—:|()[\]•·.]+/, '')
      .replace(/[\s\-–—:|()[\]]+$/, '')
      .trim();
    if (!title || title.length < 2) continue;
    raw.push({ title, startSeconds });
  }

  if (raw.length < 2) return [];
  // Ensure ascending timestamps
  raw.sort((a, b) => a.startSeconds - b.startSeconds);
  const unique = [];
  for (const item of raw) {
    if (unique.length === 0 || item.startSeconds > unique[unique.length - 1].startSeconds) {
      unique.push(item);
    }
  }
  if (unique.length < 2) return [];

  return unique.map((ch, idx) => {
    const nextStart = unique[idx + 1]?.startSeconds;
    const endSeconds = nextStart ?? (totalSeconds > ch.startSeconds ? totalSeconds : ch.startSeconds + 300);
    const durSec = Math.max(30, endSeconds - ch.startSeconds);
    return {
      title: ch.title,
      startSeconds: ch.startSeconds,
      endSeconds,
      durationSeconds: durSec,
      duration: formatSecondsToDuration(durSec),
    };
  });
}

async function fetchHtml(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    headers: YT_HEADERS,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function findAllByKey(obj, targetKey, results = []) {
  if (!obj || typeof obj !== 'object') return results;
  if (Array.isArray(obj)) {
    for (const item of obj) findAllByKey(item, targetKey, results);
    return results;
  }
  if (Object.prototype.hasOwnProperty.call(obj, targetKey)) {
    results.push(obj[targetKey]);
  }
  for (const val of Object.values(obj)) {
    findAllByKey(val, targetKey, results);
  }
  return results;
}

function extractJsonAfter(html, markers) {
  for (const marker of markers) {
    const idx = html.indexOf(marker);
    if (idx < 0) continue;
    const start = html.indexOf('{', idx + marker.length);
    if (start < 0) continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let p = start; p < html.length; p++) {
      const ch = html[p];
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (ch === '"') {
        inStr = !inStr;
        continue;
      }
      if (inStr) continue;
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, p + 1));
          } catch {
            break;
          }
        }
      }
    }
  }
  return null;
}

function extractYtInitialData(html) {
  return extractJsonAfter(html, ['var ytInitialData =', 'window["ytInitialData"] =']);
}

function extractYtInitialPlayerResponse(html) {
  return extractJsonAfter(html, ['var ytInitialPlayerResponse =', 'window["ytInitialPlayerResponse"] =']);
}

export function extractVideoIdFromUrl(url = '') {
  const match = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

export async function fetchPlaylistVideos(playlistId, limit = 15) {
  try {
    const html = await fetchHtml(`https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`);
    const data = extractYtInitialData(html);
    if (!data) return [];

    const renderers = findAllByKey(data, 'playlistVideoRenderer');
    const videos = [];
    for (let i = 0; i < renderers.length && videos.length < limit; i++) {
      const v = renderers[i];
      if (!v?.videoId || v?.isPlayable === false) continue;
      const title =
        v.title?.runs?.map((r) => r.text).join('') ||
        v.title?.simpleText ||
        `Lesson ${videos.length + 1}`;
      const channelTitle =
        v.shortBylineText?.runs?.[0]?.text ||
        v.longBylineText?.runs?.[0]?.text ||
        'YouTube Instructor';
      const thumbs = v.thumbnail?.thumbnails || [];
      const thumbnail = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;
      const lengthText = v.lengthText?.simpleText || '';
      const durationSeconds =
        Number(v.lengthSeconds || 0) || parseDurationTextToSeconds(lengthText);
      const duration = durationSeconds > 0 ? formatSecondsToDuration(durationSeconds) : lengthText;

      videos.push({
        videoId: v.videoId,
        title,
        description: duration ? `Duration: ${duration} • Instructor: ${channelTitle}` : `Instructor: ${channelTitle}`,
        thumbnail,
        position: videos.length + 1,
        channelTitle,
        duration,
        durationSeconds,
      });
    }
    return videos;
  } catch {
    return [];
  }
}

export async function fetchLiveYouTubeVideos(query, limit = 8) {
  try {
    const html = await fetchHtml(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
    );
    const data = extractYtInitialData(html);
    if (!data) return [];

    const renderers = findAllByKey(data, 'videoRenderer');
    const seen = new Set();
    const videos = [];

    for (const v of renderers) {
      if (!v?.videoId || seen.has(v.videoId)) continue;
      seen.add(v.videoId);
      const title = v.title?.runs?.map((r) => r.text).join('') || 'Video Tutorial';
      const channelTitle = v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || 'YouTube';
      const lengthText = v.lengthText?.simpleText || '';
      const durationSeconds = parseDurationTextToSeconds(lengthText);
      const duration = durationSeconds > 0 ? formatSecondsToDuration(durationSeconds) : lengthText;
      const views = v.shortViewCountText?.simpleText || '';
      const snippet = v.detailedMetadataSnippets?.[0]?.snippetText?.runs?.map((r) => r.text).join('') || '';
      const thumbs = v.thumbnail?.thumbnails || [];
      const thumbnail = thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;

      videos.push({
        videoId: v.videoId,
        title,
        description: snippet || [duration, views].filter(Boolean).join(' • '),
        thumbnail,
        position: videos.length + 1,
        channelTitle,
        duration,
        durationSeconds,
      });

      if (videos.length >= limit) break;
    }

    return videos;
  } catch {
    return [];
  }
}

function decodeXmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseTimedTextXml(xml = '', maxSegments = 800) {
  const segments = [];
  if (!xml) return segments;

  const pMatches = Array.from(xml.matchAll(/<p\s+[^>]*t="(\d+)"[^>]*>([\s\S]*?)<\/p>/g)).slice(0, maxSegments);
  if (pMatches.length > 0) {
    for (const m of pMatches) {
      const text = decodeXmlEntities(m[2]);
      if (text) segments.push({ start: Math.floor(Number(m[1]) / 1000), text });
    }
    return segments;
  }

  const textMatches = Array.from(xml.matchAll(/<text\s+[^>]*start="([^"]+)"[^>]*>([\s\S]*?)<\/text>/g)).slice(0, maxSegments);
  for (const m of textMatches) {
    const text = decodeXmlEntities(m[2]);
    if (text) segments.push({ start: Math.floor(Number(m[1]) || 0), text });
  }
  return segments;
}

async function fetchYouTubeTranscriptSegments(videoId, initialTracks = []) {
  const pickEnTrack = (tracks = []) =>
    tracks.find((t) => /^en/i.test(t.languageCode || '') && t.kind !== 'asr') ||
    tracks.find((t) => /^en/i.test(t.languageCode || '')) ||
    tracks[0];

  const tryTrack = async (track) => {
    if (!track?.baseUrl) return [];
    const xml = await fetchHtml(track.baseUrl, 6000).catch(() => '');
    return parseTimedTextXml(xml);
  };

  let segments = await tryTrack(pickEnTrack(initialTracks));
  if (segments.length > 0) return segments;

  // Fallback to Innertube player captionTracks when web timedtext returns empty
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
      },
      body: JSON.stringify({
        context: { client: { clientName: 'ANDROID', clientVersion: '20.10.38', hl: 'en', gl: 'US' } },
        videoId,
      }),
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const json = await res.json();
      const tracks = json?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      segments = await tryTrack(pickEnTrack(tracks));
    }
  } catch {
    // ignore
  }
  return segments;
}

export async function fetchYouTubeVideoDetails(videoId) {
  if (!videoId) return null;
  try {
    const html = await fetchHtml(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, 10000);
    const player = extractYtInitialPlayerResponse(html);
    if (!player) return null;
    const playabilityStatus = player.playabilityStatus?.status || 'UNKNOWN';
    const playableInEmbed = player.playabilityStatus?.playableInEmbed !== false;
    const isAvailable = playabilityStatus === 'OK' && playableInEmbed;
    const lengthSeconds = Number(player.videoDetails?.lengthSeconds || 0);
    const shortDescription = player.videoDetails?.shortDescription || '';

    // Extract timed transcript segments + full text
    const tracks = player?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    const transcriptSegments = await fetchYouTubeTranscriptSegments(videoId, tracks);
    const transcript = transcriptSegments.map((s) => s.text).join(' ');

    // Try extracting official chapter renderers from ytInitialData if present, otherwise parse description
    let chapters = [];
    const initialData = extractYtInitialData(html);
    if (initialData) {
      const chapterRenderers = findAllByKey(initialData, 'chapterRenderer');
      if (chapterRenderers.length >= 2) {
        const parsed = chapterRenderers
          .map((ch) => ({
            title: ch.title?.simpleText || ch.title?.runs?.map((r) => r.text).join('') || '',
            startSeconds: Math.floor(Number(ch.timeRangeStartMillis || 0) / 1000),
          }))
          .filter((c) => c.title);
        if (parsed.length >= 2) {
          chapters = parsed.map((ch, idx) => {
            const nextStart = parsed[idx + 1]?.startSeconds;
            const endSeconds = nextStart ?? (lengthSeconds > ch.startSeconds ? lengthSeconds : ch.startSeconds + 300);
            const durSec = Math.max(30, endSeconds - ch.startSeconds);
            return {
              ...ch,
              endSeconds,
              durationSeconds: durSec,
              duration: formatSecondsToDuration(durSec),
            };
          });
        }
      }
    }
    if (chapters.length < 2) {
      chapters = extractChaptersFromDescription(shortDescription, lengthSeconds);
    }

    return {
      videoId,
      isAvailable,
      playabilityStatus,
      playableInEmbed,
      title: player.videoDetails?.title || '',
      shortDescription,
      keywords: player.videoDetails?.keywords || [],
      author: player.videoDetails?.author || '',
      lengthSeconds,
      duration: formatSecondsToDuration(lengthSeconds),
      durationMinutes: lengthSeconds > 0 ? Math.max(1, Math.round(lengthSeconds / 60)) : 0,
      chapters,
      transcript,
      transcriptSegments,
    };
  } catch {
    return null;
  }
}

export async function enrichVideosWithDetails(videos = [], maxToEnrich = 8) {
  const list = [...videos];
  const targets = list.slice(0, maxToEnrich);
  const detailsList = await Promise.all(
    targets.map((v) => fetchYouTubeVideoDetails(v.videoId).catch(() => null))
  );
  return list
    .map((v, idx) => {
      const det = detailsList[idx];
      if (det && det.isAvailable === false) return null;
      if (!det) {
        const sec = v.durationSeconds || parseDurationTextToSeconds(v.duration);
        return {
          ...v,
          durationSeconds: sec,
          duration: v.duration || formatSecondsToDuration(sec),
        };
      }
      const sec = det.lengthSeconds || v.durationSeconds || 0;
      return {
        ...v,
        title: v.title || det.title,
        description:
          det.shortDescription && (!v.description || v.description.length < 80)
            ? det.shortDescription.slice(0, 320)
            : v.description,
        channelTitle: v.channelTitle || det.author,
        durationSeconds: sec,
        duration: formatSecondsToDuration(sec) || v.duration || '',
        chapters: det.chapters || v.chapters || [],
      };
    })
    .filter(Boolean);
}

/**
 * Fetches live YouTube course playlists (sp=EgIQAw%3D%3D) and populates their lesson videos,
 * exact video durations, and chapter metadata.
 */
export async function fetchLiveYouTubeCourses(query, maxResults = 8) {
  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAw%3D%3D`;
    const html = await fetchHtml(searchUrl).catch(() => '');
    const playlists = [];

    if (html) {
      const data = extractYtInitialData(html);

      if (data) {
        const lockups = findAllByKey(data, 'lockupViewModel');
        const legacyPls = findAllByKey(data, 'playlistRenderer');
        const candidates = [];

        for (const vm of lockups) {
          if (!vm?.contentId || !vm.contentId.startsWith('PL')) continue;
          const title = vm.metadata?.lockupMetadataViewModel?.title?.content || `${query} Course`;
          const rows = vm.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
          const channelTitle = rows[0]?.metadataParts?.[0]?.text?.content || 'YouTube Educator';
          const descPart = rows.find((r) => r.lockupContentMetadataRowExtension?.contentType === 'METADATA_ROW_CONTENT_TYPE_DESCRIPTION');
          const description = descPart?.metadataParts?.[0]?.text?.content || `Curated YouTube course playlist for ${query}.`;
          const thumbSources =
            vm.contentImage?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel?.image?.sources || [];
          const thumbnail = thumbSources[thumbSources.length - 1]?.url || '';

          candidates.push({
            playlistId: vm.contentId,
            title,
            description,
            thumbnail,
            channelTitle,
          });
        }

        for (const pr of legacyPls) {
          if (!pr?.playlistId) continue;
          const title = pr.title?.simpleText || `${query} Course`;
          const channelTitle = pr.shortBylineText?.runs?.[0]?.text || 'YouTube Educator';
          const thumbs = pr.thumbnails?.[0]?.thumbnails || [];
          const thumbnail = thumbs[thumbs.length - 1]?.url || '';
          candidates.push({
            playlistId: pr.playlistId,
            title,
            description: `YouTube course playlist for ${query}.`,
            thumbnail,
            channelTitle,
          });
        }

        const unique = candidates
          .filter((c, i, arr) => arr.findIndex((x) => x.playlistId === c.playlistId) === i)
          .slice(0, maxResults);

        const playlistFetches = await Promise.all(
          unique.map(async (pl) => {
            // Fetch full playlist page so we get exact video durations + more lessons
            let videos = await fetchPlaylistVideos(pl.playlistId, 12);
            if (videos.length === 0) {
              const matchingLockup = lockups.find((vm) => vm?.contentId === pl.playlistId);
              if (matchingLockup) {
                const rows =
                  matchingLockup.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
                for (const row of rows) {
                  for (const part of row.metadataParts || []) {
                    const vid = part.text?.commandRuns?.[0]?.onTap?.innertubeCommand?.watchEndpoint?.videoId;
                    const vTitle = part.text?.content;
                    if (vid && vTitle && !videos.some((x) => x.videoId === vid)) {
                      videos.push({
                        videoId: vid,
                        title: vTitle.split(' · ')[0].trim(),
                        description: `From playlist "${pl.title}" by ${pl.channelTitle}`,
                        thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                        position: videos.length + 1,
                        channelTitle: pl.channelTitle,
                        duration: '',
                        durationSeconds: 0,
                      });
                    }
                  }
                }
                if (videos.length > 0) {
                  videos = await enrichVideosWithDetails(videos, 6);
                }
              }
            }
            if (videos.length === 0) return null;
            const totalDurationSeconds = videos.reduce((sum, v) => sum + (Number(v.durationSeconds) || 0), 0);
            return {
              playlistId: pl.playlistId,
              tags: query.toLowerCase().split(/\s+/).filter(Boolean),
              title: pl.title,
              description: pl.description,
              thumbnail: pl.thumbnail || videos[0].thumbnail,
              channelTitle: pl.channelTitle,
              videoCount: videos.length,
              totalDurationSeconds,
              duration: formatCourseTotalDuration(totalDurationSeconds),
              videos,
            };
          })
        );

        for (const item of playlistFetches) {
          if (item) playlists.push(item);
        }
      }
    }

    // Include top full-course video tutorials for the query with enriched chapters & durations
    const topVideosRaw = await fetchLiveYouTubeVideos(`${query} full course tutorial`, 6);
    if (topVideosRaw.length > 0) {
      const topVideos = await enrichVideosWithDetails(topVideosRaw, 4);
      const totalDurationSeconds = topVideos.reduce((sum, v) => sum + (Number(v.durationSeconds) || 0), 0);
      playlists.push({
        playlistId: `yt-videos-${query.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`,
        tags: query.toLowerCase().split(/\s+/).filter(Boolean),
        title: `Top Video Courses: ${query}`,
        description: `Live YouTube full-length tutorials and courses fetched for "${query}".`,
        thumbnail: topVideos[0].thumbnail,
        channelTitle: 'YouTube Curated Courses',
        videoCount: topVideos.length,
        totalDurationSeconds,
        duration: formatCourseTotalDuration(totalDurationSeconds),
        videos: topVideos,
      });
    }

    return playlists;
  } catch (err) {
    console.warn('Live YouTube fetch error:', err.message);
    return [];
  }
}

export async function fetchYouTubeAutocomplete(query) {
  if (!query || !query.trim()) return [];
  try {
    const res = await fetch(
      `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(query)}`
    );
    if (!res.ok) return [];
    const json = await res.json();
    if (Array.isArray(json) && Array.isArray(json[1])) {
      return json[1].slice(0, 8);
    }
    return [];
  } catch {
    return [];
  }
}
