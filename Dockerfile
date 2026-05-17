FROM node:20-slim

WORKDIR /app

# --- Root dependencies ---
COPY package.json package-lock.json ./
RUN npm ci

# --- Client dependencies (cached layer before source copy) ---
COPY app/client/package.json app/client/package-lock.json ./app/client/
RUN npm ci --prefix app/client --cache /tmp/npm-cache

# --- Source ---
COPY . .

# --- Build React client → dist/client/ ---
RUN npm run build --prefix app/client

EXPOSE 3001
ENV NODE_ENV=production

CMD ["node", "--import", "./node_modules/tsx/dist/esm/index.mjs", "app/server/index.ts"]
