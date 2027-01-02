using System.Security.Cryptography;
using System.Text;
using Google.Protobuf;
using Temporalio.Api.Common.V1;
using Temporalio.Converters;

namespace ChronoHook.Contracts;

/// <summary>
/// Exemple pédagogique de chiffrement client-side AES-256-GCM pour protéger
/// les headers sensibles (Bearer tokens, API keys) dans l'Event History Temporal.
/// </summary>
public sealed class AesGcmPayloadCodec : IPayloadCodec
{
    private const int NonceSize = 12;
    private const int TagSize = 16;

    private static readonly ByteString EncodingEncrypted = ByteString.CopyFromUtf8("binary/encrypted");
    private readonly byte[] _key;
    private readonly ByteString _keyIdBytes;

    public AesGcmPayloadCodec(string passphrase, string keyId = "chronohook-v1")
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(passphrase);
        // Dérive une clé 256 bits déterministe pour le lab (en prod, utiliser KMS / Vault)
        _key = SHA256.HashData(Encoding.UTF8.GetBytes(passphrase));
        _keyIdBytes = ByteString.CopyFromUtf8(keyId);
    }

    public Task<IReadOnlyCollection<Payload>> EncodeAsync(IReadOnlyCollection<Payload> payloads) =>
        Task.FromResult<IReadOnlyCollection<Payload>>(payloads.Select(Encrypt).ToList());

    public Task<IReadOnlyCollection<Payload>> DecodeAsync(IReadOnlyCollection<Payload> payloads) =>
        Task.FromResult<IReadOnlyCollection<Payload>>(payloads.Select(Decrypt).ToList());

    private Payload Encrypt(Payload plain)
    {
        var raw = plain.ToByteArray();
        var nonce = RandomNumberGenerator.GetBytes(NonceSize);
        var cipher = new byte[raw.Length];
        var tag = new byte[TagSize];

        using var aes = new AesGcm(_key, TagSize);
        aes.Encrypt(nonce, raw, cipher, tag);

        var combined = new byte[NonceSize + TagSize + cipher.Length];
        Buffer.BlockCopy(nonce, 0, combined, 0, NonceSize);
        Buffer.BlockCopy(tag, 0, combined, NonceSize, TagSize);
        Buffer.BlockCopy(cipher, 0, combined, NonceSize + TagSize, cipher.Length);

        var wrapped = new Payload { Data = ByteString.CopyFrom(combined) };
        wrapped.Metadata["encoding"] = EncodingEncrypted;
        wrapped.Metadata["encryption-key-id"] = _keyIdBytes;
        return wrapped;
    }

    private Payload Decrypt(Payload payload)
    {
        if (!payload.Metadata.TryGetValue("encoding", out var enc) || enc != EncodingEncrypted)
        {
            return payload;
        }

        var buf = payload.Data.ToByteArray();
        if (buf.Length < NonceSize + TagSize)
        {
            throw new CryptographicException("Payload chiffré corrompu (taille insuffisante).");
        }

        var plain = new byte[buf.Length - NonceSize - TagSize];
        using var aes = new AesGcm(_key, TagSize);
        aes.Decrypt(
            buf.AsSpan(0, NonceSize),
            buf.AsSpan(NonceSize + TagSize),
            buf.AsSpan(NonceSize, TagSize),
            plain);

        return Payload.Parser.ParseFrom(plain);
    }

    public static DataConverter? TryCreateDataConverter(string? encryptionPassphrase) =>
        string.IsNullOrWhiteSpace(encryptionPassphrase)
            ? null
            : DataConverter.Default with { PayloadCodec = new AesGcmPayloadCodec(encryptionPassphrase) };
}
