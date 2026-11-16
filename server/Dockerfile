FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm install --omit=dev

# Copy the rest of the application code
COPY . .

# Ensure upload directory exists
RUN mkdir -p uploads

EXPOSE 5002

CMD ["node", "src/server.js"]

