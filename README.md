# FUO Navigator 1.0
Find your way around Fountain University, Osogbo.

## Run
`npm install`, `npm run dev`, `npm test`, `npm run build`

## Add campus data (data/campus.json)
1. We gat to Survey each place on site (or tap the map to read coordinates); set `lat`, `lng`, `verified: true`.
2. Add path bends to `junctions`: `{"id":"j1","lat":0,"lng":0,"verified":true}` (use real values).
3. Link walkable neighbours in `edges`: `{"from":"old-gate","to":"j1","walkable":true}`. `meters` is optional.

## Deploy
I Push to GitHub, then import the repository in Vercel. Set `ADMIN_PASSWORD` in Vercel, then sign in at /admin as user `admin`. Export campus.json there and commit it to `data/`.

## Not yet included
Descriptions, alternative routes, recently viewed.
