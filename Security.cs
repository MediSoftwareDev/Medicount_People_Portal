using System.Security.Cryptography;
using System.Text;

namespace PeoplePortal;

/// <summary>Password hashing (PBKDF2-HMAC-SHA512), password policy, TOTP (RFC 6238) and AES-256-GCM field encryption.</summary>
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
        if (p.Length != 4 || p[0] != "v1" || !int.TryParse(p[1], out var it))
            return false;
        var salt = Convert.FromBase64String(p[2]); 
        var want = Convert.FromBase64String(p[3]);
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

    // ---- TOTP: 6 digits, 30-second step, SHA-1 (what authenticator apps expect) ----
    const string B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    public static string NewTotpSecret() 
    { 
        var b = RandomNumberGenerator.GetBytes(20); 
        return Base32(b); 
    }
    static string Base32(byte[] d) 
    { var sb = new StringBuilder(); 
        int buf = 0, bits = 0; 
        foreach (var x in d) 
        { 
            buf = (buf << 8) | x;
            bits += 8;
            while (bits >= 5) { sb.Append(B32[(buf >> (bits - 5)) & 31]); 
                bits -= 5; 
            } 
        } 
        if (bits > 0) sb.Append(B32[(buf << (5 - bits)) & 31]);
        return sb.ToString(); }
    static byte[] FromBase32(string s) { var o = new List<byte>(); int buf = 0, bits = 0; foreach (var ch in s.TrimEnd('=').ToUpperInvariant()) { int v = B32.IndexOf(ch); if (v < 0) continue; buf = (buf << 5) | v; bits += 5; if (bits >= 8) { o.Add((byte)((buf >> (bits - 8)) & 255)); bits -= 8; } } return o.ToArray(); }
    public static string TotpAt(string secret, long step)
    {
        var msg = BitConverter.GetBytes(step); if (BitConverter.IsLittleEndian) Array.Reverse(msg);
        var h = HMACSHA1.HashData(FromBase32(secret), msg); int o = h[^1] & 0xf;
        int bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
        return (bin % 1_000_000).ToString("D6");
    }
    public static long StepNow() => DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 30;
    /// <summary>Accepts the current step and one either side; returns the matched step, or -1. The caller rejects steps it has already used.</summary>
    public static long VerifyTotp(string secret, string code)
    {
        code = new string(code.Where(char.IsDigit).ToArray()); if (code.Length != 6) return -1;
        var now = StepNow();
        for (long s = now - 1; s <= now + 1; s++)
            if (CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(TotpAt(secret, s)), Encoding.ASCII.GetBytes(code))) return s;
        return -1;
    }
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
