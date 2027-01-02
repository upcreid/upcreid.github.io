FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY Directory.Build.props ./
COPY src/PulseShop.Api/PulseShop.Api.csproj src/PulseShop.Api/
RUN dotnet restore src/PulseShop.Api/PulseShop.Api.csproj

COPY src/PulseShop.Api/ src/PulseShop.Api/
RUN dotnet publish src/PulseShop.Api/PulseShop.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "PulseShop.Api.dll"]
