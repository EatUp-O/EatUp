# The demo deploy: one container that serves the web app and the API. Data lives in the container only,
# so every restart begins again with fresh demo data (docs/decisions.md, 2026-11-29).

FROM node:24-bookworm-slim AS web
WORKDIR /src
COPY package.json package-lock.json ./
COPY web/package.json web/
RUN npm ci
COPY web/ web/
RUN npm run build -w web

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY backend/ backend/
RUN dotnet publish backend/src/EatUp.Api -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out ./
COPY --from=web /src/web/dist ./wwwroot
ENV ASPNETCORE_ENVIRONMENT=Production \
    DataDirectory=/app/data
RUN mkdir -p /app/data && chown "$APP_UID" /app/data
USER $APP_UID
# Hosts such as Render say which port to listen on in PORT.
CMD ["sh", "-c", "ASPNETCORE_HTTP_PORTS=${PORT:-8080} exec dotnet EatUp.Api.dll"]
