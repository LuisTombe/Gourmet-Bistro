FROM node:22-alpine
WORKDIR /app/backend

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 4001 4002 4003 4004
