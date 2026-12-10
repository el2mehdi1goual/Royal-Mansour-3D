using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using RoyalMansour.Api.Models;

namespace RoyalMansour.Api.Data;

public static class DbSeeder
{
    private record CategorySeed(
        string Slug, string Name, CategoryGroup Group, InteriorKit Kit, string Tagline, int Size, byte MaxGuests,
        string Bed, string View, decimal Price, byte Bedrooms, string[] Amenities);

    private record UnitSeed(string Slug, int[] Floors);

    private static readonly CategorySeed[] Categories =
    [
        new("deluxe", "Chambre Deluxe", CategoryGroup.Room, InteriorKit.Deluxe, "Chêne et laiton, tête de lit marine rétroéclairée", 55, 2, "Lit double ou deux lits simples", "Vue ville", 6500, 1,
            ["Baignoire et douche de pluie", "Chambres communicantes possibles", "Majordome 24h/24"]),
        new("premier", "Chambre Premier", CategoryGroup.Room, InteriorKit.Premier, "Mur en quartzite, noyer et laiton, décor moderniste", 70, 2, "Lit King size", "Vue ville", 7800, 1,
            ["Bureau", "Baignoire et douche à l’italienne", "Coin détente"]),
        new("corner", "Chambre Corner", CategoryGroup.Room, InteriorKit.Premier, "Deux baies sur Hassan II, alcôve en marbre rouge", 60, 2, "Lit King size", "Vue ville et mosquée Hassan II", 8500, 1,
            ["Vue d’angle", "Insonorisation", "Chambres communicantes possibles"]),
        new("junior-deluxe", "Suite Junior Deluxe", CategoryGroup.Suite, InteriorKit.JuniorDeluxe, "Panneaux de noyer, canapé marine et fauteuils cabriolet", 80, 3, "Lit King size", "Vue ville", 11000, 1,
            ["Dressing spacieux", "Salon cosy", "Salle de bain en marbre"]),
        new("junior-premier", "Suite Junior Premier", CategoryGroup.Suite, InteriorKit.JuniorPremier, "Boiseries courbes, salon sur parquet de chêne", 90, 3, "Lit King size", "Vue ville", 12500, 1,
            ["Bureau sur mesure", "Office du majordome", "Baignoire en marbre et douche à l’italienne"]),
        new("executive", "Suite Executive", CategoryGroup.Suite, InteriorKit.JuniorPremier, "Salon et salle à manger séparés, œuvres d’art", 130, 3, "Lit King size", "Vue ville et océan", 16000, 1,
            ["Salon et salle à manger", "Œuvres d’art", "Insonorisation renforcée"]),
        new("signature", "Suite Signature", CategoryGroup.Signature, InteriorKit.Signature, "Une chambre, double salon — musique et littérature", 150, 3, "Lit King size", "Vue océan", 28000, 1,
            ["Double salon", "Salle à manger", "Dressing"]),
        new("privilege", "Suite Privilège", CategoryGroup.Signature, InteriorKit.Signature, "Deux chambres à l’ADN théâtral — mode ou cinéma", 220, 5, "2 chambres King size", "Grandes baies sur Casablanca", 36000, 2,
            ["Office du majordome", "Salle à manger", "Bureau", "Service de majordome"]),
        new("vintage", "Suite Vintage", CategoryGroup.Signature, InteriorKit.Signature, "Les années 50 au 19ᵉ étage", 240, 5, "2 chambres King size", "Vue panoramique", 42000, 2,
            ["Deux chambres", "Salle à manger", "Service de majordome"]),
        new("prestige-duplex", "Prestige Duplex", CategoryGroup.Exceptional, InteriorKit.Exceptional, "Deux niveaux, véranda et hammam", 475, 5, "2 chambres King size", "Vue mosquée Hassan II et océan", 70000, 2,
            ["Ascenseur privé", "Véranda", "Hammam"]),
        new("grand-duplex", "Grand Duplex", CategoryGroup.Exceptional, InteriorKit.Exceptional, "Un pied-à-terre dans le ciel, salle de sport et bureau", 545, 5, "2 chambres King size", "Vue panoramique", 82000, 2,
            ["Ascenseur privé", "Salle de sport", "Dressing et bureau"]),
        new("princiere", "Suite Princière", CategoryGroup.Exceptional, InteriorKit.Exceptional, "Toit-terrasse, salle de cinéma et bar", 835, 6, "2 chambres King size", "Vue 180° ville et océan", 110000, 2,
            ["Toit-terrasse", "Salle de cinéma", "Bar privé"]),
        new("royale", "Suite Royale", CategoryGroup.Exceptional, InteriorKit.Exceptional, "1 200 m² sur trois niveaux, quatre chambres", 1200, 8, "4 chambres King size", "Vue 360° ville et océan", 160000, 4,
            ["Double salon", "Terrasse en plein air", "Spa et salle de réunion"]),
    ];

    private static readonly string[] PublicFloors =
    [
        "Lobby, réception & boutique", "Restaurants", "Bar & salons", "Spa & hammam", "Piscine & fitness", "Salons & événements",
    ];

    public static async Task SeedAsync(HotelDbContext db, IConfiguration config, IPasswordHasher<User> hasher)
    {
        if (!await db.Floors.AnyAsync()) await SeedHotelAsync(db);
        await SeedUserAsync(db, hasher, config.GetSection("Seed:Admin"), UserRole.Admin);
        await SeedUserAsync(db, hasher, config.GetSection("Seed:Receptionniste"), UserRole.Receptionniste);
    }

    private static async Task SeedHotelAsync(HotelDbContext db)
    {
        var amenities = Categories.SelectMany(c => c.Amenities).Distinct()
            .ToDictionary(label => label, label => new Amenity { Label = label });

        var categories = Categories.ToDictionary(c => c.Slug, c =>
        {
            var category = new RoomCategory
            {
                Slug = c.Slug, Name = c.Name, GroupCode = c.Group, InteriorKit = c.Kit, Tagline = c.Tagline,
                SurfaceM2 = c.Size, MaxGuests = c.MaxGuests, BedDescription = c.Bed, ViewDescription = c.View,
                PricePerNight = c.Price, Bedrooms = c.Bedrooms,
            };
            foreach (var label in c.Amenities) category.CategoryAmenities.Add(new CategoryAmenity { Amenity = amenities[label] });
            return category;
        });

        var plan = Composition();
        var groupsByLevel = plan.SelectMany(p => p.Value.SelectMany(u => u.Floors.Select(level => (level, categories[u.Slug].GroupCode))))
            .GroupBy(x => x.level)
            .ToDictionary(g => g.Key, g => g.Select(x => x.GroupCode).ToHashSet());

        var floors = Enumerable.Range(0, 24).ToDictionary(n => n, n => new Floor
        {
            Number = (byte)n,
            Kind = n <= 5 ? FloorKind.Public : FloorKind.Rooms,
            Label = n <= 5 ? PublicFloors[n] : RoomsLabel(groupsByLevel.GetValueOrDefault(n)),
        });
        db.Floors.AddRange(floors.Values);

        foreach (var (floor, items) in plan)
        {
            for (var i = 0; i < items.Count; i++)
            {
                var item = items[i];
                var unit = new Unit
                {
                    Number = (floor * 100 + i + 1).ToString(),
                    Category = categories[item.Slug],
                    MainFloor = floors[floor],
                    Theme = item.Slug switch
                    {
                        "signature" => i % 2 == 1 ? SuiteTheme.Litterature : SuiteTheme.Musique,
                        "privilege" => i % 2 == 1 ? SuiteTheme.Cinema : SuiteTheme.Mode,
                        _ => null,
                    },
                };
                foreach (var level in item.Floors)
                    unit.UnitFloors.Add(new UnitFloor { Floor = floors[level], LevelType = level == floor ? FloorLevel.Main : FloorLevel.Upper });
                db.Units.Add(unit);
            }
        }

        await db.SaveChangesAsync();
    }

    private static string RoomsLabel(HashSet<CategoryGroup>? groups) =>
        groups is null ? "Chambres & Suites"
        : groups.Contains(CategoryGroup.Exceptional) ? "Suites d’exception"
        : groups.Contains(CategoryGroup.Signature) ? "Suites Signature"
        : "Chambres & Suites";

    private static SortedDictionary<int, List<UnitSeed>> Composition()
    {
        var plan = new SortedDictionary<int, List<UnitSeed>>();
        void Add(int floor, string slug, params int[] floors) =>
            (plan.TryGetValue(floor, out var list) ? list : plan[floor] = []).Add(new UnitSeed(slug, floors.Length > 0 ? floors : [floor]));
        void AddMany(int floor, string slug, int count) { for (var i = 0; i < count; i++) Add(floor, slug); }

        for (var f = 6; f <= 15; f++)
        {
            if (f <= 14) Add(f, "corner");
            AddMany(f, "deluxe", f <= 10 ? 5 : 4);
            AddMany(f, "premier", f <= 14 ? 4 : 3);
            AddMany(f, "junior-premier", f <= 13 ? 2 : 1);
            if (f <= 14) Add(f, "junior-deluxe");
            if (f >= 10) Add(f, "executive");
        }
        foreach (var f in new[] { 16, 17, 18 })
        {
            Add(f, "junior-deluxe");
            Add(f, "executive");
            AddMany(f, "signature", 2);
            AddMany(f, "privilege", 2);
        }
        Add(19, "vintage");
        Add(19, "prestige-duplex", 19, 20);
        Add(19, "grand-duplex", 19, 20);
        Add(21, "princiere", 21, 22, 23);
        Add(21, "royale", 21, 22, 23);
        return plan;
    }

    private static async Task SeedUserAsync(HotelDbContext db, IPasswordHasher<User> hasher, IConfigurationSection section, UserRole role)
    {
        var email = section["Email"]?.Trim().ToLowerInvariant();
        var password = section["Password"];
        if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(password)) return;
        if (await db.Users.AnyAsync(u => u.Email == email)) return;

        var user = new User { Email = email, FullName = section["FullName"] ?? role.ToString(), Role = role };
        user.PasswordHash = hasher.HashPassword(user, password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
    }
}
