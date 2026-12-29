# Responsive UI Verification Checklist

Test every page in Chrome DevTools Device Toolbar at **375px (Mobile)**, **768px (Tablet)**, and **1280px (Desktop)**.

| Page / Route | 375px Mobile Check | 768px Tablet Check | 1280px Desktop Check | Status |
| :--- | :--- | :--- | :--- | :--- |
| `/login` & `/register` | Form fits without horizontal scroll; buttons tappable | Centered card | Split or centered layout | [ ] |
| `/student/profile` | Single-column inputs; Save button visible | 2-column grid | 2/3-column grid | [ ] |
| `/student/apply` | Scheme cards stack; Save Draft works | 2-column form | Full layout | [ ] |
| `/student/documents` | Upload cards stack; Submit button unobstructed | Clean 2-col cards | Full table/cards | [ ] |
| `/student/tracking` | Table scrolls horizontally inside wrapper; Email Report & View Timeline clickable | Clean table | Full table | [ ] |
| `/student/notifications` | Mark-as-read button visible without clipping | Full width | Full width | [ ] |
| `/admin/dashboard` | KPI cards stack 1-col; Recharts ResponsiveContainer resizes cleanly | 2-col KPIs | 4-col KPIs + charts | [ ] |
| `/admin/document-review` | Document preview & AI advisory panel stack cleanly; Officer decision buttons reachable | Side-by-side or stacked | Split-screen review | [ ] |
| `/admin/fellowships` | Modal fits viewport; Disbursement form scrollable | 2-col progress/disbursement | Full cards | [ ] |
| `/admin/audit-logs` | Horizontal scroll container on DataTable; Refresh button wraps cleanly | Clean table | Full table | [ ] |
