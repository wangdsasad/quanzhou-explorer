# v0.3 media evidence

This directory contains read-only source discovery, a timecoded still-frame sampler for public CCTV video, and an evidence index for the four expansion model groups. No third-party video or audio file is stored here. The private Agent Reach runtime lives under `.agent-home/` and is excluded from source control.

## Evidence labels

- `preview` means a timecoded still was inspected from the public video player stream. The full episode was not reviewed.
- `lead` means Agent Reach returned public metadata, a title, or a description. No scene appearance or timecode was verified.
- Timecodes in `index.json` are player times. They are suitable for source review and frame re-checking.
- Suggestions are qualitative. The sampled television frames are 480 by 270 pixels and do not support measured widths, heights, yaw, parcel lines, or precise coordinates.

## Current checks

Agent Reach 1.6.1 is available. Its project-local home is set by the wrapper before each run.

- Bilibili `search`, `read`, and `hot` passed after the official Agent Reach command installed private `bili-cli` 0.6.2. `subtitle` returned `NEED_LOGIN`. No login was attempted. The public search and read results are indexed as leads with `time: null`.
- YouTube's Agent Reach health check passed `read`, `search`, and `subtitle`. The actual search query timed out. The browser origin gate then declined access to YouTube, so no alternate method was used and no YouTube source from this run is treated as evidence.
- Xiaohongshu public-web search ran twice and returned unrelated results. It is not used as visual evidence.
- CCTV search and read returned official program pages. Nine CCTV program pages are now sampled in the public player video rendition, including the original four and five supplemental items. The CCTV API marked each selected stream public and unprotected. The sampler requests only `hls_url`, never requests the separate audio playlist, rejects encrypted or audio-declared playlists, and sends requested video segments to FFmpeg with `-an`. It prints stills to stdout as in-memory JSON and writes no media file. Its stdout is explicitly UTF-8 so the regular PowerShell command works with Chinese titles.

## First timecoded observations

| Group | Source and checked times | What the sampled frames support |
| --- | --- | --- |
| fz | [CCTV Xunpu](https://tv.cctv.com/2025/04/14/VIDESVDCOBHDZDazQGIhwPXE250414.shtml) at 04:35, 05:20, 14:55, 16:40, and 25:50 | Shell-wall texture, low exterior opening, estuary context, repair-yard view, and exposed tidal ground |
| lc | [CCTV West Street](https://tv.cctv.com/2019/03/28/VIDEBkBNq9MFrZ1MDEHrWlL7190328.shtml) at 02:12, 02:49, and 03:11 | Street axis, roofline continuity, clock tower and pagodas, and a low-rise street frontage |
| jn | [CCTV Wudian City](https://tv.cctv.com/2019/03/01/VIDEu241oaSGgiS6OD0eLnsb190301.shtml) at 07:30, 17:10, and 18:40 | Shaded courtyard entrance, carved timber detail, pedestrian street, and old-to-new skyline contrast |
| js | [CCTV Anhai](https://tv.cctv.com/2017/01/10/VIDEoL0ypOIqeEzzZDwxMr88170110.shtml) at 10:00 and 29:10 | Close stone bridge detail and a waterside view. No bridge span was visible in the sampled frames. |

## Supplemental timecoded observations

| `places.id` | CCTV source and checked times | What the frames support | Limits |
| --- | --- | --- | --- |
| `js-shenhu-port` | [Deep Bay program, 2013](https://tv.cctv.com/2013/06/05/VIDE1370365197402724.shtml), 04:00 and 16:00 | Blue-gray water and low distant shore, then wet nearshore ground with a small fishing boat. The official description names Jinjiang's Shenhu Bay. | Shore segment, exact camera position, tide and dimensions are unknown. |
| `js-shenhu-port` | [Shenhu food program, 2026](https://tv.cctv.com/2026/05/13/VIDE5aPAZPRhGr4mLkFLjRla260513.shtml), 10:20 and 10:55 | Blue hull and horizontal rods, then an oblique aerial view of a straight block-stone breakwater, pale paving, moored boats, a small red-roofed structure and dense shore buildings. | The program is about Shenhu, though neither frame fixes a particular berth or provides reliable scale. |
| `jn-chendai` | [Jinjiang shoe-industry report](https://tv.cctv.com/2023/07/29/VIDEZs8iZ1cLfXuFow29CIHY230729.shtml), 15:00 and 18:00 | Interview subject and shoe-product shelving at 15:00. A white shoe with pale cyan details is visible at 18:00. | Interior work and display cues only. No factory exterior or street geometry is visible. |
| `js-jingjing-tangdong` | [Tangdong village program](https://tv.cctv.com/2016/05/03/VIDEJJs5wVwL7AkJXHZGKRDt160503.shtml), 12:00, 15:00 and 18:00 | Paved gathering space, mixed stone-and-brick wall detail beside an adult, and a covered corridor with pale square columns. | These frames do not establish a continuous village street or exact building dimensions. |
| `fz-huada` (provisional) | [Huaqiao University anniversary report](https://tv.cctv.com/2020/11/01/VIDEEO5TuBWeRb79IZ6aerJa201101.shtml), 00:45 | Aerial campus groups, pale mid-rise blocks, pink vertical cores, greenery, sports courts and a taller urban background. | The CCTV item names Huaqiao University but does not identify which campus. Use only as a low-confidence campus-type reference. |

The 2019 CCTV Wudian City item remains mapped to `jn-wudian` in **Meiling Street**. The Bilibili Wudian City item remains a metadata-only lead. Agent Reach read again returned its title and uploader with no description or viewable timecoded frame. The official Jinjiang tourism page gives the Wudian City address as Meiling Street.

## Re-run Agent Reach

Run these commands from the project root in PowerShell. Searches on the same platform should be separated by at least ten seconds. Stop after `NEED_LOGIN`, `RATE_LIMITED`, `PLATFORM_BLOCKED`, `BUSY`, or `TIMEOUT` as described by the installed Agent Reach skill.

```powershell
.\v0.3\expansion\media\agent_reach.ps1 doctor
.\v0.3\expansion\media\agent_reach.ps1 check -Channel bilibili
.\v0.3\expansion\media\agent_reach.ps1 bilibili-search -Target '泉州 丰泽 东海 浔埔 实拍' -Limit 8
.\v0.3\expansion\media\agent_reach.ps1 bilibili-read -Target 'BV1TCC9zRE3u'
.\v0.3\expansion\media\agent_reach.ps1 xhs-search -Target '晋江 五店市 街区 实拍 视频' -Limit 8
```

`agent_reach.ps1` only exposes read-only discovery and metadata actions. It does not add platforms, open login flows, or download media.

## Sample CCTV frames

The sampler accepts a 32-character CCTV player GUID and one or more seconds. It makes no files.

```powershell
python .\v0.3\expansion\media\cctv_preview.py 1266f9d6fed2468b92baf192cd736753 275 320 895 1000
python .\v0.3\expansion\media\cctv_preview.py 0c4567a2dc1947c7a120f5befd7f488a 132 169 191
```

The first command is the CCTV Xunpu program and the second is the CCTV West Street program. The printed JSON contains temporary JPEG base64 values for inspection. Do not commit that output or use it as a game asset.

## Rebuild and validate

```powershell
python .\v0.3\expansion\media\validate_index.py
```

The index includes public CCTV timecoded previews for Xunpu, West Street, Wudian City, and an Anhai bridge detail. Bilibili candidates are available by exact BV id, but they remain leads until a reviewer can inspect the public player and record verified timecodes. No exact measurements or current-business claims are inferred from titles, captions, or descriptions.

Group tags are `fz`, `lc`, `jn`, and `js`. The current timecoded samples cover Xunpu and a provisional Huaqiao campus aerial (`fz`), West Street (`lc`), Wudian City and Chen Dai shoe-industry interiors (`jn`), and Anhai, Shenhu and Tangdong (`js`). These are scattered samples and do not establish full-street or full-town coverage.

## Known gaps

- No new YouTube scene was reviewed because the real search timed out and the YouTube origin was declined by the browser gate.
- Bilibili subtitle access requires a login in this environment. No authentication was performed. Agent Reach metadata does not expose frame timecodes.
- Xiaohongshu public-web results did not identify a relevant local video.
- The actual frames cover a few landmark corridors only. They do not establish full-area coverage of all 36 town streets, current storefront use, or exact site geometry.
- Cizao kiln was not added because the surfaced public pages did not expose a directly inspected, location-confirmable video frame. A public CNS page and a 12371 result remain leads. The 12371 read returned a visitor placeholder, and no display restriction was bypassed.
- No location-specific preview was verified for Licheng Zhongshan Road or Jiangnan, Fengze Qingyuan Mountain, or Quanzhou Station. Search snippets and page descriptions are not counted as frame evidence.
- Huaqiao University campus footage is visually verified, but the source does not identify the campus. Its mapping to `fz-huada` is provisional.
- The CCTV sampler does not save stills. Evidence notes in `index.json` are the retained observation record.
