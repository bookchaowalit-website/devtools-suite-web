# 01 — Business process (As-Is / To-Be)

devtools-suite-web (Devtools Workbench) คือเว็บเดียวที่รวมเครื่องมือสำหรับนักพัฒนา 17 ตัว (base64, cron, regex, diffchecker ฯลฯ) ทำงานในเบราว์เซอร์ทั้งหมด ผู้ใช้คือ developer และผู้เยี่ยมชม portfolio โดยมี route `/api/snippets/mcp` แบบ read-only ให้ agent อ่านตัวอย่าง snippet

Last reviewed: 2026-11-28 · commit `6c8e1bf`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart LR
  OLD["โดเมนย่อยเดิม 17 โดเมน (base64.*, cron.* ...)"] -->|"host match, 308"| TOOL
  VISITOR["ผู้เยี่ยมชม"] --> HOME["/ : catalogue 17 เครื่องมือ (lib/tools.ts)"]
  HOME --> TOOL["/slug : หน้าเครื่องมือบน Workbench shell"]
  TOOL --> LOGIC["lib/slug/* ประมวลผลในเบราว์เซอร์ (ไม่ส่งข้อมูลขึ้น server)"]
  LOGIC -->|"input ผิด: แสดง error ในหน้า"| ERRS["ข้อความ error ในหน้าเครื่องมือ"]
  TOOL --> CLIP["/clipboard-manager : เก็บ snippet ใน localStorage"]
  CLIP -->|"storage เต็ม/ถูกปฏิเสธ"| MEM["ทำงานต่อในหน่วยความจำ ไม่บันทึก"]
  TOOL --> LAT["/latency-test : fetch URL ที่ผู้ใช้กรอก, timeout 10 s, เก็บ 12 รันล่าสุดในแท็บ"]
  LAT --> TARGET["เว็บปลายทางที่ผู้ใช้ระบุ (cross-site: อ่าน status ไม่ได้)"]
  AGENT["MCP client"] --> MCP["POST /api/snippets/mcp : get_all, get_by_id, search"]
  MCP --> CAT[("SNIPPETS ตัวอย่าง 15 รายการ ใน lib/snippets/catalog.ts")]
  MCP -->|"JSON เสีย 400, tool/method ไม่รู้จัก = JSON-RPC error, notification 202"| MCPERR["error หรือ 202"]
  TOOL -->|"error ฝั่ง browser/server"| SENTRY["Sentry ถ้ามี DSN: ตัด request/user/breadcrumbs/extra ก่อนส่ง (errors only; เป็นข้อยกเว้นของ #quot;ไม่ส่งข้อมูลขึ้น server#quot;)"]
  OWNER["owner push main"] --> CI["GitHub Actions CI (ไม่มีขั้น deploy)"]
  OWNER -.->|"แยกจาก CI (Vercel Git ไม่ผ่าน CI)"| VGIT["Vercel Git link deploy push ไป main (ตรวจ 2026-11-28): production = main HEAD dab0358"]
  VGIT --> PROD["production devtools.bookchaowalit.com"]
```

Sources: `app/page.tsx`, `lib/tools.ts`, `app/(tools)/*/page.tsx`, `lib/redirects.ts`, `next.config.ts`, `lib/latency-test/latency.ts`, `lib/clipboard-manager/storage.ts`, `app/api/snippets/mcp/route.ts`, `lib/snippets/mcp.ts`, `lib/sentry.ts`, `PRODUCT.md`, `WORKBENCH.md`

หมายเหตุจากโค้ด: ไม่มีบัญชี ไม่มี database ไม่มี analytics มีเพียง clipboard manager ที่เขียน `localStorage`; redirect โดเมนย่อยตั้งใน `next.config.ts` แต่การผูกโดเมนกับโปรเจกต์ Vercel ตรวจจากโค้ดไม่ได้ [ต้องยืนยัน]

## To-Be (`PRODUCT.md` §Live URL and deploy state)

```mermaid
flowchart LR
  OWNER["owner push main"] --> CI2["CI (แยกเส้นทาง)"]
  OWNER --> DEPLOY["Vercel Git deploy จาก repo นี้ (push = deploy)"]
  DEPLOY --> SITE["devtools.bookchaowalit.com รุ่นล่าสุด"]
```

Sources: `PRODUCT.md` (owner action D9: connect Vercel Git to this repository)

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | Vercel project ไม่มี Git link, deploy ด้วย CLI (ณ 2026-10-23) → เชื่อม Vercel Git กับ repo นี้ | done | owner | `PRODUCT.md` §Live URL and deploy state (owner action D9); Vercel API 2026-11-28: project `devtools-suite-web` Git link → `bookchaowalit-website/devtools-suite-web`, production branch `main` |

## Open questions

- โดเมนย่อยเดิมทั้ง 17 ผูกกับโปรเจกต์ Vercel `devtools-suite-web` ครบหรือไม่ (Git link ตรวจแล้ว 2026-11-28 ดู G1)
