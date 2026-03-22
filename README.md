# NetChart

Aplicativo web para diagramação de redes domésticas e de pequenas empresas, com editor visual drag-and-drop, persistência em SQLite, exportação e descoberta local de dispositivos.

## Stack

- Frontend: React + TypeScript + Vite + React Flow
- Backend: Node.js + Express + SQLite (`better-sqlite3`)
- Scanner: ping sweep, ARP e descoberta mDNS/DNS-SD quando disponível
- Exportação: PNG, SVG, PDF e JSON
- Containerização: imagem única Docker multi-stage + `docker-compose`

## O que já vem funcional

- Biblioteca de dispositivos com modem, roteador, switch, desktop, notebook, servidor, VM, Wi-Fi, câmera IP, impressora, firewall e grupos/VLAN
- Canvas interativo com zoom, pan, grid opcional, snap, minimap e auto layout
- Conexões inteligentes entre nós
- Painel lateral de propriedades com nome, marca, modelo, IP, MAC, sistema, versão, usuário, senha, status, subnet/VLAN, observações, cores e ícones
- Upload de ícones personalizados em SVG/PNG
- Salvamento e carregamento de projetos via API
- Seed inicial de projeto de exemplo
- Undo/redo
- Importação e exportação de JSON
- Exportação visual para PNG, SVG e PDF
- Scanner de rede com arrastar-e-soltar dos dispositivos encontrados para o diagrama
- Criptografia de credenciais sensíveis no backend antes de persistir em disco
- Controle básico de acesso via token Bearer opcional

## Estrutura

```text
.
├── apps
│   ├── api
│   └── web
├── docker-compose.yml
└── package.json
```

## Executando localmente

### 1. Instale dependências

```bash
npm install
```

### 2. Suba frontend e backend em modo dev

```bash
npm run dev
```

Serviços:

- Frontend: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:4000/api/health](http://localhost:4000/api/health)

### 3. Variáveis opcionais

Copie `.env.example` para `.env` e ajuste se necessário.

- `APP_SECRET_KEY`: chave usada para criptografar credenciais
- `APP_API_TOKEN`: se definido, a API exigirá `Authorization: Bearer <token>`
- `APP_DATA_DIR`: pasta do SQLite

## Executando com Docker

```bash
docker compose up --build
```

Serviços:

- Aplicação web: [http://localhost:8056](http://localhost:8056)
- API: [http://localhost:8056/api/health](http://localhost:8056/api/health)

Observação:

- O `docker-compose.yml` está otimizado para Linux com `network_mode: host`, porque isso melhora bastante o scanner de rede.
- Em Docker Desktop para Windows/macOS, o modo `host` não se comporta da mesma forma. Nesses casos, prefira rodar localmente fora do Docker para usar o scanner com mais fidelidade.

### Build manual da imagem única

```bash
docker build -t seuusuario/netchart:latest .
```

### Executando o container diretamente no Linux com scanner melhor

```bash
docker run -d \
  --name netchart \
  --network host \
  -e APP_PORT=8056 \
  -e APP_SECRET_KEY=troque-esta-chave \
  -e APP_API_TOKEN= \
  -v netchart-data:/app/data \
  seuusuario/netchart:latest
```

### Executando o container diretamente com bridge

Se você quiser manter o modo tradicional com mapeamento de porta:

```bash
docker run -d \
  --name netchart \
  -p 8056:8056 \
  -e APP_PORT=8056 \
  -e APP_SECRET_KEY=troque-esta-chave \
  -e APP_API_TOKEN= \
  -v netchart-data:/app/data \
  seuusuario/netchart:latest
```

### Publicando no Docker Hub

```bash
docker login
docker tag seuusuario/netchart:latest seuusuario/netchart:0.1.0
docker push seuusuario/netchart:0.1.0
docker push seuusuario/netchart:latest
```

## Modo de visualização

- Cada projeto salvo pode gerar um link somente leitura no formato `/view/<project-id>`
- A interface também permite copiar esse link a partir da aba `Projetos`
- Esse modo mostra apenas o diagrama, sem edição

## Observações sobre o scanner

- A descoberta por `ping` e `arp` funciona melhor quando a API roda diretamente no host ou em container com `network_mode: host` no Linux.
- A imagem Docker já inclui `ping` e `arp` para melhorar a varredura.
- Em containers Docker com bridge, a visibilidade da rede local depende do modo de rede e do sistema operacional.
- A camada mDNS/DNS-SD tenta descobrir serviços comuns (`http`, `https`, `workstation`, `ssh`, `ipp`, `printer`) e é tratada como complementar.

## Scripts úteis

```bash
npm run dev
npm run build
npm run start --workspace apps/api
```

## Persistência

- Banco SQLite: `apps/api/data/netchart.sqlite` no modo local
- No Docker: volume `api-data`

## Segurança

- Usuário e senha dos dispositivos são criptografados no backend com AES-256-GCM
- Exportação JSON pelo frontend sai com credenciais mascaradas
- A proteção por token pode ser ativada sem alterar o frontend

## Próximos passos naturais

- SNMP para inventário e telemetria
- Agrupamento hierárquico com parent/child real dentro dos grupos
- Atualização em tempo real por WebSocket
- Controle de usuários com sessão
