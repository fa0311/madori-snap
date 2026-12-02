# madori-snap

Home Assistant の状態を、間取り図の画像にして返す API。[Hono](https://hono.dev/) と [satori](https://github.com/vercel/satori) で SVG を組み、[resvg](https://github.com/yisibl/resvg-js) で PNG にする。

![サンプルの間取り図](docs/example.png)

## エンドポイント

| パス | 内容 |
|---|---|
| `GET /floorplan.png` | 間取り図の PNG |
| `GET /floorplan.svg` | 同じ図の SVG |
| `GET /api/states` | レイアウトに載せたデバイスの状態(JSON) |
| `GET /healthz` | 稼働確認 |

画像のクエリ:

| 名前 | 既定値 | 内容 |
|---|---|---|
| `width` | `800` | 画像の幅(px)。240〜2400。高さは間取りの縦横比で決まる |
| `theme` | `dark` | `dark` か `light` |
| `labels` | `1` | `0` にするとデバイス名を消す |

## 表示

デバイスごとに 1 つのバッジを置く。`entities` の先頭でアイコンと色が決まり、値は全エンティティのものが並ぶ。状態が `unavailable` や `unknown` のエンティティは何も出さない。

| エンティティ | 表示 |
|---|---|
| `sensor` | 値と単位。温度は小数 1 桁。CO2 は 1000 ppm から黄、1500 ppm から赤。残り時間(`device_class: duration`)は 0 なら出さない |
| `climate` | 運転モードと設定温度。冷房・除湿は青、暖房は橙 |
| `lock` | 施錠は緑、解錠は赤でアイコンも変わる |
| `binary_sensor`(`device_class: door`) | 開 / 閉。開いているとバッジ全体が黄 |
| `binary_sensor`(`device_class: problem`) | `on` のときだけ出て、バッジ全体が黄 |
| `weather` | 天気に合うアイコンと気温 |
| そのほか(`light`、`switch`、`fan` など) | `on` のとき色が付く |

照明(アイコン名に `light` か `lamp` を含むデバイス)が点いている部屋は、床が明るくなる。

`entities` の要素を次のように書くと、別のエンティティがその状態のときだけ値を出す(印刷中だけ進捗を出す、など)。

```jsonc
{ "entity": "sensor.print_progress", "showWhen": { "entity": "sensor.print_status", "states": ["running", "pause"] } }
```

`label` を付けると、センサーの値の前に小さく名前が入る。`binary_sensor` は値を持たないので、`on` のときに `label` そのものが出る。

```jsonc
{ "entity": "sensor.purifier_cleanliness_level", "label": "汚れ" }
{ "entity": "binary_sensor.purifier_water_tank_empty", "label": "給水" }
```

## レイアウト

間取りとデバイスの位置は JSONC で書く。[config/layout.example.jsonc](config/layout.example.jsonc) を `config/layout.jsonc` にコピーして書き換える。座標は mm で、x は右、y は下。

- `rooms`: 部屋の輪郭(多角形)
- `walls`: `{ "kind": "outline", "thickness": 150 }` なら部屋の輪郭を太らせて壁にする。`{ "kind": "polygons", "polygons": [...] }` なら壁の形をそのまま与える
- `openings`: ドアと窓。壁の上に重ねる矩形
- `devices`: `icon` は [Material Design Icons](https://pictogrammers.com/library/mdi/) の名前(`mdi:ceiling-light`)。`place` を省くとヘッダーに並ぶ

知らないキーや、mdi にないアイコン名があると起動時にエラーで止まる。

## 設定

環境変数で渡す。[.env.example](.env.example) を参照。

| 名前 | 既定値 | 内容 |
|---|---|---|
| `HA_URL` | | Home Assistant の URL |
| `HA_TOKEN` | | 長期アクセストークン。状態の読み取り(`GET /api/states`)にだけ使う |
| `HA_MOCK` | `0` | `1` にすると Home Assistant に繋がず、サンプルの状態で描く |
| `LAYOUT_PATH` | `config/layout.jsonc` | レイアウトの場所 |
| `PORT` | `8787` | |
| `CACHE_SECONDS` | `10` | Home Assistant から読んだ状態を使い回す秒数 |
| `API_KEY` | | 設定すると `Authorization: Bearer <値>` か `?key=<値>` を要求する(`/healthz` を除く) |
| `TZ` | | ヘッダーの時刻のタイムゾーン |

## Docker

`main` に push すると GitHub Actions が `ghcr.io/fa0311/madori-snap:latest` を公開する。

```yaml
services:
  madori-snap:
    image: ghcr.io/fa0311/madori-snap:latest
    container_name: madori-snap
    restart: unless-stopped
    networks:
      - home-assistant
    environment:
      HA_URL: http://home-assistant:8123
      TZ: Asia/Tokyo
    env_file:
      - .env # HA_TOKEN
    volumes:
      - ./layout.jsonc:/app/config/layout.jsonc:ro

networks:
  home-assistant:
    external: true
```

## 開発

```sh
pnpm install
HA_MOCK=1 LAYOUT_PATH=config/layout.example.jsonc pnpm dev   # http://localhost:8787/floorplan.png
pnpm test
```
