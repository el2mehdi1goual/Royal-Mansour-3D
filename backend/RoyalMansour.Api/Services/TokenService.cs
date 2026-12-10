using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using RoyalMansour.Api.Auth;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Services;

public class TokenService(IOptions<JwtOptions> options)
{
    private readonly JwtOptions jwt = options.Value;

    public static SymmetricSecurityKey SigningKey(string key) => new(Encoding.UTF8.GetBytes(key));

    public (string Token, DateTime ExpiresAt) Create(User user)
    {
        var expiresAt = DateTime.UtcNow.AddMinutes(jwt.ExpiresMinutes);
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = jwt.Issuer,
            Audience = jwt.Audience,
            Expires = expiresAt,
            Subject = new ClaimsIdentity(
            [
                new Claim(JwtClaims.Subject, user.Id.ToString()),
                new Claim(JwtClaims.Name, user.FullName),
                new Claim(JwtClaims.Email, user.Email),
                new Claim(JwtClaims.Role, user.Role.ToString()),
            ]),
            SigningCredentials = new SigningCredentials(SigningKey(jwt.Key), SecurityAlgorithms.HmacSha256),
        };
        return (new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
    }
}
