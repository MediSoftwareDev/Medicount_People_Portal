using System.Security.Cryptography;
using System.Text;

namespace PeoplePortal;

/// <summary>Password hashing (PBKDF2-HMAC-SHA512), password policy and AES-256-GCM field encryption.</summary>
public static class Sec
{
    const int Iter = 210_000;
    public static string HashPassword(string pw)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var h = Rfc2898DeriveBytes.Pbkdf2(pw, salt, Iter, HashAlgorithmName.SHA512, 32);
        return $"v1.{Iter}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(h)}";
    }
    public static bool VerifyPassword(string pw, string stored)
    {
        var p = stored.Split('.');
        if (p.Length != 4 || p[0] != "v1" || !int.TryParse(p[1], out var it)) return false;
        var salt = Convert.FromBase64String(p[2]); var want = Convert.FromBase64String(p[3]);
        var got = Rfc2898DeriveBytes.Pbkdf2(pw, salt, it, HashAlgorithmName.SHA512, want.Length);
        return CryptographicOperations.FixedTimeEquals(got, want);
    }
    /// <summary>Returns null when the password meets the policy, otherwise the reason.</summary>
    public static string? CheckPolicy(string pw, string email, int minLen)
    {
        if (pw.Length < minLen) return $"Use at least {minLen} characters.";
        if (pw.Length > 128) return "Use 128 characters or fewer.";
        int classes = (pw.Any(char.IsLower) ? 1 : 0) + (pw.Any(char.IsUpper) ? 1 : 0) + (pw.Any(char.IsDigit) ? 1 : 0) + (pw.Any(c => !char.IsLetterOrDigit(c)) ? 1 : 0);
        if (classes < 4) return "Include an upper-case letter, a lower-case letter, a number and a symbol.";
        var local = email.Split('@')[0];
        if (local.Length >= 3 && pw.Contains(local, StringComparison.OrdinalIgnoreCase)) return "Do not include your email name in the password.";
        string[] common = { "password", "medicount", "welcome", "qwerty", "12345", "letmein", "admin" };
        if (common.Any(c => pw.Contains(c, StringComparison.OrdinalIgnoreCase))) return "That password is too easy to guess.";
        return null;
    }
    public static string RandomPassword()
    {
        const string U = "ABCDEFGHJKLMNPQRSTUVWXYZ", L = "abcdefghijkmnpqrstuvwxyz", D = "23456789", S = "!@#$%*?";
        var all = U + L + D + S; var c = new List<char> { Pick(U), Pick(L), Pick(D), Pick(S) };
        while (c.Count < 16) c.Add(Pick(all));
        return new string(c.OrderBy(_ => RandomNumberGenerator.GetInt32(int.MaxValue)).ToArray());
        static char Pick(string s) => s[RandomNumberGenerator.GetInt32(s.Length)];
    }
    public static string Token() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
    public static string Sha256Hex(string s) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s))).ToLowerInvariant();
    public static string Sha256Hex(byte[] b) => Convert.ToHexString(SHA256.HashData(b)).ToLowerInvariant();


}

/// <summary>AES-256-GCM with the key from configuration (Portal:DataKey, base64, 32 bytes).</summary>
public class Crypto
{
    readonly byte[] _key;
    public Crypto(IConfiguration cfg)
    {
        var k = cfg["Portal:DataKey"];
        if (string.IsNullOrWhiteSpace(k))
            throw new InvalidOperationException("Portal:DataKey is not set. Run: PeoplePortal gen-key");
        _key = Convert.FromBase64String(k);
        if (_key.Length != 32)
            throw new InvalidOperationException("Portal:DataKey must be 32 bytes, base64 encoded.");
    }
    public byte[] Encrypt(byte[] plain)
    {
        var nonce = RandomNumberGenerator.GetBytes(12);
        var ct = new byte[plain.Length];
        var tag = new byte[16];
        using var g = new AesGcm(_key, 16);
        g.Encrypt(nonce, plain, ct, tag);
        var o = new byte[1 + 12 + 16 + ct.Length];
        o[0] = 1;
        nonce.CopyTo(o, 1);
        tag.CopyTo(o, 13);
        ct.CopyTo(o, 29);
        return o;
    }
    public byte[] Decrypt(byte[] blob)
    {
        if (blob.Length < 29 || blob[0] != 1) throw new CryptographicException("Unknown ciphertext format.");
        var pt = new byte[blob.Length - 29]; using var g = new AesGcm(_key, 16);
        g.Decrypt(blob.AsSpan(1, 12), blob.AsSpan(29), blob.AsSpan(13, 16), pt); return pt;
    }
    public string EncryptText(string s) => "enc:" + Convert.ToBase64String(Encrypt(Encoding.UTF8.GetBytes(s)));
    public string DecryptText(string s) => s.StartsWith("enc:") ? Encoding.UTF8.GetString(Decrypt(Convert.FromBase64String(s[4..]))) : s;
}
