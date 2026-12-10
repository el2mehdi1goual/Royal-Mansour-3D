namespace RoyalMansour.Api.Models;

public static class EnumDbValues
{
    public static readonly IReadOnlyDictionary<FloorKind, string> FloorKinds = new Dictionary<FloorKind, string>
    {
        [FloorKind.Public] = "public",
        [FloorKind.Rooms] = "rooms",
    };

    public static readonly IReadOnlyDictionary<CategoryGroup, string> CategoryGroups = new Dictionary<CategoryGroup, string>
    {
        [CategoryGroup.Room] = "room",
        [CategoryGroup.Suite] = "suite",
        [CategoryGroup.Signature] = "signature",
        [CategoryGroup.Exceptional] = "exceptional",
    };

    public static readonly IReadOnlyDictionary<InteriorKit, string> InteriorKits = new Dictionary<InteriorKit, string>
    {
        [InteriorKit.Deluxe] = "deluxe",
        [InteriorKit.Premier] = "premier",
        [InteriorKit.JuniorDeluxe] = "juniorDeluxe",
        [InteriorKit.JuniorPremier] = "juniorPremier",
        [InteriorKit.Signature] = "signature",
        [InteriorKit.Exceptional] = "exceptional",
    };

    public static readonly IReadOnlyDictionary<SuiteTheme, string> SuiteThemes = new Dictionary<SuiteTheme, string>
    {
        [SuiteTheme.Musique] = "Musique",
        [SuiteTheme.Litterature] = "Littérature",
        [SuiteTheme.Mode] = "Mode",
        [SuiteTheme.Cinema] = "Cinéma",
    };

    public static readonly IReadOnlyDictionary<FloorLevel, string> FloorLevels = new Dictionary<FloorLevel, string>
    {
        [FloorLevel.Main] = "main",
        [FloorLevel.Upper] = "upper",
    };

    public static readonly IReadOnlyDictionary<ReservationStatus, string> ReservationStatuses = new Dictionary<ReservationStatus, string>
    {
        [ReservationStatus.Pending] = "Pending",
        [ReservationStatus.Confirmed] = "Confirmed",
        [ReservationStatus.Cancelled] = "Cancelled",
    };

    public static readonly IReadOnlyDictionary<UserRole, string> UserRoles = new Dictionary<UserRole, string>
    {
        [UserRole.Admin] = "Admin",
        [UserRole.Receptionniste] = "Receptionniste",
    };

    public static string SqlList<TEnum>(IReadOnlyDictionary<TEnum, string> map) where TEnum : struct, Enum =>
        string.Join(",", map.Values.Select(v => $"N'{v}'"));
}
