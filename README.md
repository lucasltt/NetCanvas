# NetCanvas

**NetCanvas** is a modern web app to design, document, and explore home and small-business network infrastructure.

It combines an intuitive drag-and-drop diagram editor, network discovery, rich device metadata, and one-container deployment so teams can move from "network chaos" to clear, shareable topology maps.

## Demo

![NetCanvas Demo](docs/media/screen.png)

## Core Features

### 1) Interactive Network Diagram Editor

- Drag-and-drop device placement.
- Zoom, pan, minimap, optional grid, and snap-to-grid.
- Smart links between devices with editable visual and network attributes.
- Group/VLAN containers for subnet segmentation.
- Auto-layout with selectable strategies:
  - `Minimum Crossing`
  - `Compact`
- Undo/redo support for fast iteration.

### 2) Rich Device Modeling

- Built-in device profiles, including:
  - modem, router, switch, desktop, notebook, server, VM
  - Wi-Fi devices, IP cameras, printers, firewalls
  - Raspberry Pi, 3D printers, IoT switches, IoT sockets
  - TV and game consoles
- Detailed properties:
  - name, type, brand, model, location
  - IP, MAC, status, subnet/VLAN, tags
  - OS/firmware, version, notes
  - credentials (securely encrypted on the backend)
- Visual controls:
  - icon, colors, labels, live style updates
  - custom SVG/PNG icon upload

### 3) Network Discovery / Scanner

- Local network scan with:
  - ping sweep
  - ARP scan
  - mDNS / DNS-SD
  - SSDP
  - ONVIF WS-Discovery
- Device profiling heuristics, including ESPHome signatures.
- Scan results can be dragged directly into the diagram.
- MAC-aware matching to improve update accuracy.

### 4) Project and Sharing Workflow

- Server-side project persistence (SQLite via API).
- Local draft/version snapshots for recovery.
- Import/export support:
  - JSON
  - PNG
  - SVG
  - PDF
- Read-only share links (`/view/<project-id>`) for mobile or stakeholder access.

### 5) Security and Access Control

- Sensitive credentials encrypted at rest (AES-256-GCM).
- Optional Bearer token protection for API access.
- Frontend token entry available in the Projects area.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, React Flow
- **Backend:** Node.js, Express, TypeScript
- **Database:** SQLite (`better-sqlite3`)
- **Discovery:** `ping`, `arp`, `bonjour-service`, UDP multicast probes
- **Export:** `html-to-image`, `jsPDF`
- **Containerization:** Docker multi-stage build, single runtime image

## Architecture Snapshot

- `apps/web`: diagram editor, property panels, catalog UX, scanner UI, viewer mode.
- `apps/api`: project API, scanner services, encryption layer, SQLite persistence.
- Single-process runtime serves both API and built frontend from one container.

## Quick Start

### Local Development

```bash
npm install
npm run dev
```

- Web UI: `http://localhost:5173`
- API Health: `http://localhost:4000/api/health`

### Production-like Run (Single Container via Compose)

```bash
docker compose up --build
```

- App + API: `http://localhost:8056`
- API Health: `http://localhost:8056/api/health`

## Roadmap (Planned)

> Forecast as of **April 2, 2026**.

| Timeline | Focus Area | Planned Deliverables |
|---|---|---|
| Q2 2026 | Internationalization | full i18n structure for multiple languages, language switcher, and translated UI bundles for small-office and residential operators |
| Q3 2026 | Enterprise-Grade Export | branded export templates, printable topology reports, advanced PDF pages, and richer inventory exports for audits and handoffs |
| Q4 2026 | SNMP & Discovery Expansion | SNMP v2/v3 polling profiles, device enrichment from OID data, and better vendor/model mapping for prosumer and SMB hardware |
| Q1 2027 | Multi-User Project Workflows | safer concurrent editing, project lock hints, change history timeline, and conflict-aware merge behavior |
| Q2 2027 | Operational Hardening | role-based permissions, backup/restore policy, scheduled health snapshots, and lightweight observability for long-running deployments |

## License

This project is licensed under the Apache License 2.0.  
See [LICENSE](LICENSE) for details.
