FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY src/ChronoHook.MockTarget/ChronoHook.MockTarget.csproj src/ChronoHook.MockTarget/
RUN dotnet restore src/ChronoHook.MockTarget/ChronoHook.MockTarget.csproj

COPY src/ChronoHook.MockTarget/ src/ChronoHook.MockTarget/
RUN dotnet publish src/ChronoHook.MockTarget/ChronoHook.MockTarget.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "ChronoHook.MockTarget.dll"]
