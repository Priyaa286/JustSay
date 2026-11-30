# 1) Build the React app
FROM node:22-bookworm-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci --no-audit --no-fund
COPY client/ ./
RUN npm run build

# 2) Run the API, which also serves the built app on one port
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY ai/package*.json ai/
RUN cd ai && npm ci --omit=dev --no-audit --no-fund

COPY server/package*.json server/
COPY server/prisma server/prisma/
RUN cd server && npm ci --no-audit --no-fund && npx prisma generate

COPY ai/src ai/src/
COPY server/src server/src/
COPY --from=client /app/client/dist client/dist/

RUN mkdir -p data server/uploads && chown node:node data server/uploads

ENV NODE_ENV=production PORT=3000 DATABASE_URL=file:/app/data/justsay.db
USER node
WORKDIR /app/server
EXPOSE 3000
# Create or update the database, add sample data on first run, then start
CMD ["sh", "-c", "npx prisma migrate deploy && node prisma/seed.js && exec node src/server.js"]
