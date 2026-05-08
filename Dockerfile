FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY package*.json ./

ARG SERVICE_NAME=producer
ENV SERVICE_NAME=$SERVICE_NAME

CMD ["sh", "-c", "if [ \"$SERVICE_NAME\" = \"consumer\" ]; then node dist/apps/consumer-service/main.js; else node dist/apps/producer-service/main.js; fi"]
