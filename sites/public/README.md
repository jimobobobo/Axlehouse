# Axlehouse public showcase

Standalone static site for affiliate review. It does not require sign-in.

```bash
npm run public:build
python3 -m http.server 4173 --directory sites/public/dist
```

Open the generated pages from that static server. Contact email lives in `sites/public/config.json`. Leave it empty to show "Contact email coming soon".

Drop the AvantLink verification file into `sites/public/avantlink/` using the filename AvantLink provides, then rebuild.
