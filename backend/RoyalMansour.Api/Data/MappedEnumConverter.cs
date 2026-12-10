using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace RoyalMansour.Api.Data;

public class MappedEnumConverter<TEnum>(IReadOnlyDictionary<TEnum, string> map)
    : ValueConverter<TEnum, string>(v => map[v], s => FromDb(map, s))
    where TEnum : struct, Enum
{
    private static TEnum FromDb(IReadOnlyDictionary<TEnum, string> map, string value)
    {
        foreach (var (key, text) in map)
        {
            if (text == value) return key;
        }
        throw new InvalidOperationException($"Valeur « {value} » inconnue pour {typeof(TEnum).Name}.");
    }
}
