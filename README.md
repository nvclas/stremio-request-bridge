# Stremio Request Bridge

Request movies and series from inside Stremio. If a title is missing, the stream list shows an entry that sends it to your Radarr or Sonarr. The same entry then shows the progress.

> [!NOTE]
> Unofficial copy of [rafaellopes/stremio-request-bridge](https://github.com/rafaellopes/stremio-request-bridge) by Rafael Lopes, who made this addon. This copy adds [anime](#anime), [searching again for your language](#your-language) and [finishing blocked imports](#blocked-imports), and its texts in Stremio are **German**. If you need none of that, use the original.

| Entry in Stremio | Meaning |
|---|---|
| ⬇ Jetzt holen | Not there yet. Select it to request the movie or the whole season |
| ⏳ Angefordert | Radarr or Sonarr is searching |
| ⏳ Wird geladen: 42 % | Downloading |
| ⚠ Noch nichts gefunden | No release yet. Select it to search again |
| 🔁 Auf Deutsch suchen | There, but not in your language ([optional](#your-language)) |

Selecting an entry plays a short notice, because Stremio expects a video. Open the title again to see the new state. Finished titles have no entry: the addon does not play anything, so you also need one that offers your own files, such as the addon of your media server.

## Quick start

You need Docker, Radarr and/or Sonarr, and a domain with HTTPS, because Stremio on TVs and phones refuses plain HTTP.

1. Save this as `compose.yaml` and fill in your values. Leave out Radarr or Sonarr if you use only one.

   ```yaml
   services:
     request-bridge:
       image: ghcr.io/nvclas/stremio-request-bridge:latest
       container_name: request-bridge
       restart: unless-stopped
       environment:
         PUBLIC_URL: https://request.example.com
         ACCESS_TOKEN: change-me # openssl rand -hex 24
         RADARR_URL: http://radarr:7878
         RADARR_API_KEY: change-me
         SONARR_URL: http://sonarr:8989
         SONARR_API_KEY: change-me
       ports:
         - "127.0.0.1:7000:7000"
   ```

   The names `radarr` and `sonarr` work if all containers share a Docker network. Otherwise use the IP address of the server.

2. Start it with `docker compose up -d`.

3. Point your reverse proxy at port 7000. With Caddy:

   ```
   request.example.com {
     reverse_proxy 127.0.0.1:7000
   }
   ```

4. Add this address as an addon in Stremio:

   ```
   https://request.example.com/<ACCESS_TOKEN>/manifest.json
   ```

Treat that address like a password. Anyone who has it can request titles.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `PUBLIC_URL` | required | Address under which players reach the addon |
| `ACCESS_TOKEN` | required | Secret part of the address, at least 16 characters |
| `RADARR_URL`, `RADARR_API_KEY` | | Turns on movies |
| `SONARR_URL`, `SONARR_API_KEY` | | Turns on series |
| `RADARR_QUALITY_PROFILE`, `SONARR_QUALITY_PROFILE` | first one | Name or id of the profile for new titles |
| `RADARR_ROOT_FOLDER`, `SONARR_ROOT_FOLDER` | first one | Folder for new titles |
| `WANTED_LANGUAGE` | | See [Your language](#your-language) |
| `SEARCH_AGAIN_MINUTES` | `10` | See [Your language](#your-language) |
| `AIOSTREAMS_URL` | | See [Anime](#anime) |
| `ADDON_NAME`, `SOURCE_NAME` | `Request Bridge`, `Request` | Name of the addon and of its entries |
| `ALLOW_DELETE` | `false` | Adds entries that delete a downloaded movie or season, in two steps |
| `TRUST_PROXY` | `false` | Set to `true` behind a reverse proxy, so that the limit per client works |

[`.env.example`](.env.example) lists the rest, such as rate limits.

The quality profile decides what gets downloaded. Give it a size limit, or a request may fetch a huge file.

### Your language

With `WANTED_LANGUAGE: German`, titles that exist only in other languages get an entry to search again. Use the English name of the language, as in Radarr and Sonarr.

- The profile has to prefer that language and allow upgrades. Otherwise a search changes nothing.
- The existing file stays until Radarr or Sonarr has imported a better one.
- After a search, the entry pauses for 10 minutes. If your indexers allow only a few queries a day, set `SEARCH_AGAIN_MINUTES` higher, for example to `1440` for a day. `0` turns the pause off.

### Anime

Most anime catalogs use Kitsu ids, which Radarr and Sonarr do not know. Set `AIOSTREAMS_URL` to an [AIOStreams](https://github.com/Viren070/AIOStreams) instance, for example `http://aiostreams:3000`, to translate them. No login is needed. Anime that AIOStreams cannot match get no entry.

### Blocked imports

If Sonarr does not know the translated title of a release, it may download it but leave the import to you. The addon can finish that. In Sonarr, add a webhook under *Settings → Connect* with only *On Manual Interaction Required* enabled, the method POST and this address:

```
http://request-bridge:7000/<ACCESS_TOKEN>/hook/sonarr
```

Only episodes that Sonarr asked for are imported, and only files it has no other objections to.

## Good to know

- Series are requested one season at a time.
- There are no user accounts. For different profiles, run one container for each.
- Requests are rate limited, and repeating one within 10 minutes does nothing.
- Tested with Radarr 6 and Sonarr 4.
- You are responsible for what you download.

[How it works](docs/how-it-works.md) explains the details and the security model.

## Development

Needs Node 20 or newer and has no dependencies.

```bash
npm test
npm start
```

## License

[MIT](LICENSE), © Rafael Lopes
