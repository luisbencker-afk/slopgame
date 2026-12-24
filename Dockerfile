# Für jeden Anbieter, der Container ausführt. Anschluss über PORT, sonst 8080.
FROM node:22-alpine
WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN npm ci --omit=dev --prefix server
COPY server server
COPY prototyp prototyp
USER node
EXPOSE 8080
CMD ["node", "server/index.js"]
