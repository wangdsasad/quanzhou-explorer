# v0.4 media evidence

This directory is owned by the media-source group. It keeps the v0.3 baseline unchanged and records new work in `evidence.json`, `leads.json`, and `search_log.json`.

## Evidence rules

- `evidence.json` is a UTF-8 top-level array. Each row is one frame observation with a strict town name, a specific street or landmark, the public program page, a player timecode, visible details, cautious parameters, location reasoning, and confidence.
- `preview` means a still was inspected at the recorded time in a public player. It does not mean the whole episode was reviewed. A frame title, search snippet, cover image, transcript, or location map is not visual evidence.
- `leads.json` contains public metadata that was not promoted to evidence. Some rows also document a frame that was seen but could not be assigned to a target town or whose silent state could not be confirmed. These remain leads so they do not inflate town coverage.
- `search_log.json` records each town's CCTV/public-web query and Bilibili query. Search result text is a lead only.
- `player_checks.json` records public-player availability, time limits, pause/mute checks, and the reason a viewed frame was or was not promoted.
- Original media and audio are not stored. The CCTV helper only uses a public, unprotected video rendition, refuses encrypted/audio-declared playlists, and decodes a silent frame in memory.
- Distinguish a visible style sample from a located individual building. Do not infer coordinates, parcel lines, opening widths, floor count, or orientation from a distant or oblique frame unless the frame provides a reliable reference.

## Towns in this round

The target list comes from `v0.3/验收/镇街明细.md` and covers the 28 rows with zero timecoded samples. The fields in `evidence.json` use the complete Chinese street/town name.

- Fengze district, seven streets. 丰泽街道、泉秀街道、东湖街道、北峰街道、华大街道、城东街道、临海街道
- Licheng district, seven streets. 开元街道、鲤中街道、海滨街道、江南街道、浮桥街道、金龙街道、常泰街道
- Jinjiang urban area, eight streets and towns. 青阳街道、西园街道、罗山街道、新塘街道、灵源街道、池店镇、西滨镇、紫帽镇
- Jinjiang southern and coastal area, six towns. 磁灶镇、内坑镇、东石镇、永和镇、英林镇、龙湖镇

Coordinates, if a later verified frame can be geolocated, follow v0.3's local approximation. `x=(lon−118.5865803)×101020`, `z=(24.9153194−lat)×110770`. A town association based on a program caption is not a street-level coordinate.

## Remaining eight town gaps

This media round added no attributable frame observations for the eight requested towns. The notes distinguish actual CCTV frames from Bilibili text-only route descriptions.

| Town | Public source checked | Why it was not promoted |
| --- | --- | --- |
| 丰泽街道 | CCTV urban-renewal frames at 00:00:20, 00:00:40, 00:01:00, 00:01:10, and 00:01:20; 《经济半小时》 at 00:01, 00:03, 00:07, 00:08, 00:12, 00:15, 00:18, 00:22, and 00:25; Bilibili bus-route text | CCTV showed tiled housing, traffic, high-rise compounds, petrochemical equipment, interviews, and a newsroom, with no readable street, factory, or industrial-park name. The interviewee’s residence is not a filming-location identifier. Bilibili was metadata only. |
| 泉秀街道 | Bilibili POV `BV1e3411B7V9` text describes a route beginning at 泉秀街; bus 1 text includes 泉秀街口 | No frame time or road sign was inspected, so no frontage parameters were added. |
| 北峰街道 | Bilibili station-exit title `BV1Rh4y1B7Ur`; route text `BV1k2cEe7ENc` connects Quanzhou Station and the north-affiliated school | No station exit frame or readable sign was checked. |
| 临海街道 | CCTV Xunpu feature at 00:04:00 shows a shell-textured wall and red lattice window; another rural feature was sampled at 00:05, 00:10, 00:15, 00:20, 00:25, 00:30, 00:35, 00:40, and 00:45 | The page identifies 蟳埔村, with additional coastal and oyster scenes in the rural feature. Existing project mapping places Xunpu in 东海街道, and the 2025 Linhai community list does not include it. It is excluded from 临海街道 evidence. |
| 江南街道 | Bilibili route text ends on 江南大街 | No footage was inspected at the stated endpoint. |
| 浮桥街道 | The same route description names 浮桥街 | No timecoded frame was inspected along that segment. |
| 金龙街道 | Bilibili ring-bus description and a 古榕巷 title | Neither text identifies a filmed building or a verified stop in 金龙街道. |
| 常泰街道 | Bilibili route text mentions 常泰路口; a search result about road planting is in 石狮 | Route text does not locate visible buildings, and the 石狮 item is outside the target. |

Agent Reach Bilibili `search`, `read`, and `hot` checks passed; `subtitle` returned `NEED_LOGIN`, and no login was attempted. An anonymous request to Bilibili’s official video-metadata API for a named route returned HTTP 412. Work stopped without switching browsers, backends, or interfaces, and no media was fetched. The previous web-search rate limit and YouTube stop state remain in force.

The evidence file remains at 6 observations across 4 towns. These eight towns have no newly accepted frame record in this media round.

## Search and sampling tools

`run_search_batch.ps1` searches every target town through Agent Reach web search and Bilibili search. It logs titles, URLs, and short public summaries as leads. It never calls a login action or downloads media. To run all 28 targets:

```powershell
.\v0.4\expansion\media\run_search_batch.ps1 -StartIndex 0 -Count 28
```

The batch runner uses the existing v0.3 Agent Reach runtime because that is where the already-installed public `bili-cli` lives. It does not copy or print runtime data. The CCTV frame sampler was copied into this directory and takes a CCTV player PID plus seconds:

```powershell
python .\v0.4\expansion\media\cctv_preview.py <32-character-player-pid> <seconds...>
```

The output includes temporary JPEG base64 values for visual inspection. Do not redirect it to a file, commit it, or use it as a game asset. Avoid YouTube because the source origin was previously stopped by the browser gate. Do not use proxy download pages or paid-stock listings to obtain frames.

The copied `baseline-v0.3-index.json`, `baseline-v0.3-queries.json`, and `README-v0.3.md` files preserve first-round reference data. They are reference copies, not the new evidence schema. `validate_media.ps1` validates both this evidence array and the copied v0.3 index without network access.

## Douyin, Kuaishou, Tencent Video, and Youku

Built-in web search was used with named-street, Quanzhou Station, cycling, and bus-POV terms scoped to each platform domain. Douyin indexing surfaced a K1 bus POV (Donghong Road bus terminal to Quanzhou Station), an along-river greenway ride, Jiangnan Street merchants, a Fuchiao neighborhood grocery, and a Quanxiu Street commercial-area travel item. The Douyin精选 landing page exposed the K1 title and 04:18 duration, but the linked single-video target was inaccessible to the reader. Ordinary Douyin video pages returned no readable lines. These remain text-only leads.

Tencent Video searches returned no relevant single-video page. A Youku query surfaced a page titled as a 1,000-metre Quanzhou street with 32 heritage sites. Its page text exposed the title and author, but did not name the street or show a timecoded frame, so it remains an unlocated lead. Kuaishou results were corporate/platform pages, not local single-video footage. Direct opens of platform search URLs failed at the web-reader layer and do not establish platform denial. Queries and page states are recorded in search_log.json, leads.json, and player_checks.json. No frame from these platform checks was verified, and no evidence row was added. No login, cookies, unofficial API, alternate backend, or download path was used.

## Status and limitations

Agent Reach status was checked without login. Bilibili `search`, `read`, and `hot` passed, while `subtitle` returned `NEED_LOGIN`. This status check did not inspect or add any video frames. A previous public-web search returned `RATE_LIMITED`, so it was not retried through another backend. YouTube remains stopped at the earlier browser gate.


## Round-two verified status

`evidence.json` has 6 timestamped observations across 4 of the 28 target towns. They cover 华大街道 (one Bilibili campus-gate frame), 东湖街道 (one Bilibili park-pond frame), 开元街道 (three rechecked CCTV 西街 frames), and 鲤中街道 (one CCTV frame of the 锡兰世家／锡兰侨民旧居 entrance sign). The West Street rows remain intact. The three West Street observations support broad street form, clock-tower context, and shopfront style. They do not identify individual lots or provide measured dimensions. The new Xilan residence frame supports the visible sign and entrance materials. Fujian Daily identifies the address as 涂门街176号, matching the visible plate ending 76. The named OSM footprint is a placement reference only, not a measured frontage.

The Bilibili East Lake observation is limited to the public 30-second trial and to playlist item 22, labeled 泉州东湖公园. It is a pond-and-planting sample only. It is not evidence for the second pavilion or any particular shoreline segment.

The CCTV page 《血脉里的潮汐》 was checked at 00:00:15, 00:00:20, 00:00:30, 00:00:35, 00:00:40, 00:00:45, 00:00:48, 00:00:52, 00:01:00, 00:01:30, and 00:02:00 using its public unprotected video rendition. At 00:00:45, the rechecked plaque reads 锡兰世家 from right to left, and the partial door-number plate ends in 76. A 2025 Fujian Daily report confirms 涂门街176号. The cultural heritage listing identifies 鲤中街道清华社区 and gives the range 涂门街174–178号. The Licheng district inventory page marked 2025-09-15 lists 118号, retained as a conflicting public address entry. The row uses OSM way/1315123272 as the named-building footprint. Its centroid locates the compound, and the approximate 66.8 m by 56.8 m polygon extent is not a measured frontage. No existing `places.id` match was found. No single frame confirms the entrance coordinate. The 00:00:35 frame also shows a stele naming 锡兰侨民旧居.

The Bilibili 中山路 page displayed actual street frontage at 00:00:08 and 00:00:20.The CCTV 《地理·中国》 episode was also inspected at 00:00:45, 00:02:00, 00:03:00, 00:04:00, 00:05:00, 00:10:00, 00:12:00, 00:21:00, 00:24:00, and 00:27:00. At 00:04:00, a shell-textured wall and red lattice window are visible in an Xunpu-village feature. The episode page identifies Xunpu village in Fengze District, but no street sign or address is visible. The project’s existing mapping places Xunpu in Donghai, and the 2025 Linhai adjustment lists nine communities without Xunpu, so this frame remains a lead outside the confirmed target streets. The 2021 urban-renewal item was checked at 00:00:20, 00:00:40, 00:01:00, 00:01:10, and 00:01:20. It shows residential tile facades, scooters, and a high-rise compound, while the project address remains unconfirmed. A title card identifies 中山路, and the 00:00:20 frame was paused and muted. The visible frame has no street plate or landmark, while Zhongshan Road crosses multiple Licheng subdistricts. The exact block and administrative town remain unconfirmed, so it stays in `leads.json`. The page briefly autoplayed before mute was verified. No audio was recorded or retained. A later seek displayed 00:00:31, outside the 30-second trial, and that frame was excluded.

The Bilibili 水漈路/湖斗路 page showed an actual gate/street frame at 00:00:19 within its displayed 30-second trial. Official address records support the road-route association with 东湖街道, but the visible gate and block are not identified. The page briefly autoplayed and its mute/pause state was not reliably confirmed, so the observation remains in `leads.json`. Later times beyond the trial were excluded. No audio or media file was recorded or retained.

A second CCTV source, 《远方的家》一带一路 第20集, was checked at 00:02, 00:04, 00:06, 00:08, 00:10, 00:12, 00:14, 00:17, 00:18, 00:19, and 00:20:30 using the public unprotected video rendition only. The 00:17–00:20:30 samples show streets, old lanes, and red masonry, while other samples show interviews, waterfront, indoor scenes, or material close-ups. The program context points to old lanes near 聚宝街. Government information places 青龙巷 in 隘南社区 under 临江街道, outside this round's 28-town target list, but the frames do not confirm that exact lane. No row was promoted.

The remaining 24 target towns still lack newly promoted, town-confirmed video frames in this directory. No new frame was promoted for 丰泽街道、泉秀街道、北峰街道、城东街道、临海街道、海滨街道、江南街道、浮桥街道、金龙街道、常泰街道 or any of the 14 listed Jinjiang targets. Existing Bilibili search leads do not count as observations. The search batch reached a public-web rate limit after its initial requests, and Bilibili subtitle access returned `NEED_LOGIN`. Neither state was retried through a new account or alternate access path. YouTube remains at the previously stopped browser-gate state.

Run the local checks from the project root:

```powershell
.\v0.4\expansion\media\validate_media.ps1
```

Only rows in `evidence.json` count as verified visual observations. A page title, result snippet, cover, unverified time, or frame without an established target-town association remains a lead. Any `NEED_LOGIN`, `RATE_LIMITED`, `PLATFORM_BLOCKED`, `BUSY`, or `TIMEOUT` state stops that platform path without changing accounts, backends, or access methods.
