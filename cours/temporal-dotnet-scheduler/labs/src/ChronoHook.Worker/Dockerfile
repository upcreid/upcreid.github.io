FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY src/ChronoHook.Contracts/ChronoHook.Contracts.csproj src/ChronoHook.Contracts/
COPY src/ChronoHook.Worker/ChronoHook.Worker.csproj src/ChronoHook.Worker/
RUN dotnet restore src/ChronoHook.Worker/ChronoHook.Worker.csproj

COPY src/ChronoHook.Contracts/ src/ChronoHook.Contracts/
COPY src/ChronoHook.Worker/ src/ChronoHook.Worker/
RUN dotnet publish src/ChronoHook.Worker/ChronoHook.Worker.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/runtime:8.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "ChronoHook.Worker.dll"]
