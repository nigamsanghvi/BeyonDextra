import https from 'https';

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Connection: 'close',
};

function fetchHtml(url, timeoutMs = 4500) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: YT_HEADERS, maxHeaderSize: 131072 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchHtml(res.headers.location, timeoutMs));
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Timeout')));
    req.on('error', reject);
  });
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

function extractYtInitialData(html) {
  const match =
    html.match(/var ytInitialData = (\{.*?\});<\/script>/) ||
    html.match(/window\["ytInitialData"\] = (\{.*?\});/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

export async function fetchPlaylistVideos(playlistId, limit = 10) {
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
      const duration = v.lengthText?.simpleText || '';

      videos.push({
        videoId: v.videoId,
        title,
        description: duration ? `Duration: ${duration} • Instructor: ${channelTitle}` : `Instructor: ${channelTitle}`,
        thumbnail,
        position: videos.length + 1,
        channelTitle,
      });
    }
    return videos;
  } catch {
    return [];
  }
}

export async function fetchLiveYouTubeVideos(query, limit = 6) {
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
      const duration = v.lengthText?.simpleText || '';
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
      });

      if (videos.length >= limit) break;
    }

    return videos;
  } catch {
    return [];
  }
}

/**
 * Fetches live YouTube course playlists (sp=EgIQAw%3D%3D) and populates their lesson videos.
 * Falls back/supplements with individual tutorial videos grouped into a course playlist.
 */
export async function fetchLiveYouTubeCourses(query, maxResults = 5) {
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

        for (const pl of unique) {
          const matchingLockup = lockups.find((vm) => vm?.contentId === pl.playlistId);
          const inlineVideos = [];
          if (matchingLockup) {
            const rows =
              matchingLockup.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows || [];
            for (const row of rows) {
              for (const part of row.metadataParts || []) {
                const vid = part.text?.commandRuns?.[0]?.onTap?.innertubeCommand?.watchEndpoint?.videoId;
                const vTitle = part.text?.content;
                if (vid && vTitle && !inlineVideos.some((x) => x.videoId === vid)) {
                  inlineVideos.push({
                    videoId: vid,
                    title: vTitle.split(' · ')[0].trim(),
                    description: `From playlist "${pl.title}" by ${pl.channelTitle}`,
                    thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                    position: inlineVideos.length + 1,
                    channelTitle: pl.channelTitle,
                  });
                }
              }
            }
          }
          if (inlineVideos.length > 0) {
            playlists.push({
              playlistId: pl.playlistId,
              tags: query.toLowerCase().split(/\s+/).filter(Boolean),
              title: pl.title,
              description: pl.description,
              thumbnail: pl.thumbnail || inlineVideos[0].thumbnail,
              channelTitle: pl.channelTitle,
              videoCount: inlineVideos.length,
              videos: inlineVideos,
            });
          }
        }
      }
    }

    // Always also include top full-course video tutorials for the query
    const topVideos = await fetchLiveYouTubeVideos(`${query} full course tutorial`, 6);
    if (topVideos.length > 0) {
      playlists.push({
        playlistId: `yt-videos-${query.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`,
        tags: query.toLowerCase().split(/\s+/).filter(Boolean),
        title: `Top Video Courses: ${query}`,
        description: `Live YouTube full-length tutorials and courses fetched for "${query}".`,
        thumbnail: topVideos[0].thumbnail,
        channelTitle: 'YouTube Curated Courses',
        videoCount: topVideos.length,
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

export async function fetchYouTubeVideoDetails(videoId) {
  try {
    const html = await fetchHtml(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, 3500);
    const match = html.match(/var ytInitialPlayerResponse = (\{.*?\});<\/script>/);
    if (!match) return null;
    const player = JSON.parse(match[1]);
    const tracks = player?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    const enTrack = tracks.find((t) => t.languageCode === 'en') || tracks[0];
    let transcript = '';
    if (enTrack?.baseUrl) {
      try {
        const xml = await fetchHtml(enTrack.baseUrl, 2500);
        const matches = Array.from(xml.matchAll(/<text[^>]*>(.*?)<\/text>/gs)).slice(0, 30);
        transcript = matches
          .map((m) =>
            m[1]
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .replace(/&#39;/g, "'")
              .replace(/&quot;/g, '"')
              .replace(/<[^>]+>/g, '')
          )
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
      } catch {
        // ignore caption fetch errors
      }
    }
    return {
      title: player.videoDetails?.title || '',
      shortDescription: player.videoDetails?.shortDescription || '',
      keywords: player.videoDetails?.keywords || [],
      author: player.videoDetails?.author || '',
      transcript,
    };
  } catch {
    return null;
  }
}
