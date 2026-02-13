## Packages
(none needed)

## Notes
Uses existing shadcn/ui components already in repo (button, card, dialog, sidebar, table, tabs, toast, tooltip, skeleton, etc.)
Uses recharts (already installed) for metric visualizations
Uses framer-motion (already installed) for page/section motion
CSV upload is sent as raw text to POST /api/datasets/upload-csv with {name, originalFilename, csvText}
All fetches must include credentials: "include"
