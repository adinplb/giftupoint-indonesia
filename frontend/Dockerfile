# Build stage
FROM node:20-alpine as build

WORKDIR /app

# Build argument for API URL (set during docker build)
ARG VITE_API_URL=https://api.giftupoint.yourdomain.com/api/v1
ENV VITE_API_URL=$VITE_API_URL

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
