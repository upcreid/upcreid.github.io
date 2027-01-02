using ChronoHook.Contracts;
using Google.Protobuf;
using Temporalio.Api.Common.V1;
using Xunit;

namespace ChronoHook.Tests;

public sealed class AesGcmPayloadCodecTests
{
    [Fact]
    public async Task EncodeAndDecode_RoundTripsPayloadAndHidesPlaintext()
    {
        var codec = new AesGcmPayloadCodec("super-secret-chronohook-passphrase");
        var original = new Payload
        {
            Data = ByteString.CopyFromUtf8("{\"Authorization\":\"Bearer sk_live_secret_123\"}")
        };
        original.Metadata["encoding"] = ByteString.CopyFromUtf8("json/plain");

        var encoded = (await codec.EncodeAsync(new[] { original })).Single();

        Assert.Equal("binary/encrypted", encoded.Metadata["encoding"].ToStringUtf8());
        Assert.DoesNotContain("sk_live_secret_123", encoded.Data.ToStringUtf8());

        var decoded = (await codec.DecodeAsync(new[] { encoded })).Single();

        Assert.Equal(original.Data, decoded.Data);
        Assert.Equal("json/plain", decoded.Metadata["encoding"].ToStringUtf8());
    }
}
