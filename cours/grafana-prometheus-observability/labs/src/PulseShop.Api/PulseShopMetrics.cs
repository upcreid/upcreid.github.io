using System.Diagnostics;
using System.Diagnostics.Metrics;

namespace PulseShop.Api;

public sealed class PulseShopMetrics
{
    public const string MeterName = "PulseShop.Api";

    public Counter<long> HttpRequestsTotal { get; }
    public Histogram<double> HttpRequestDurationSeconds { get; }
    public UpDownCounter<long> OrdersInFlight { get; }
    public Counter<long> OrdersCreatedTotal { get; }

    public PulseShopMetrics(IMeterFactory meterFactory)
    {
        var meter = meterFactory.Create(MeterName);

        HttpRequestsTotal = meter.CreateCounter<long>(
            name: "pulseshop_http_requests_total",
            description: "Nombre total de requêtes HTTP traitées par PulseShop");

        HttpRequestDurationSeconds = meter.CreateHistogram<double>(
            name: "pulseshop_http_request_duration",
            unit: "s",
            description: "Durée des requêtes HTTP en secondes");

        OrdersInFlight = meter.CreateUpDownCounter<long>(
            name: "pulseshop_orders_in_flight",
            description: "Nombre de commandes actuellement en cours de traitement");

        OrdersCreatedTotal = meter.CreateCounter<long>(
            name: "pulseshop_orders_created_total",
            description: "Nombre de commandes créées par moyen de paiement et statut");

        // Info Metric constante à 1 pour démontrer les jointures PromQL (* on(instance) group_left(version, team))
        meter.CreateObservableGauge(
            name: "pulseshop_build_info",
            observeValue: () => new Measurement<int>(
                1,
                new KeyValuePair<string, object?>("version", "1.0.0"),
                new KeyValuePair<string, object?>("team", "checkout")),
            description: "Métadonnées statiques de build PulseShop");

        // Pré-initialise les séries critiques à 0 pour éviter "No Data" au démarrage avant la 1re erreur
        foreach (var route in new[] { "/catalog", "/orders", "/checkout" })
        {
            HttpRequestsTotal.Add(0, new TagList
            {
                { "method", "GET" },
                { "route", route },
                { "status_code", "200" }
            });
            HttpRequestsTotal.Add(0, new TagList
            {
                { "method", "POST" },
                { "route", route },
                { "status_code", "500" }
            });
        }
    }
}
