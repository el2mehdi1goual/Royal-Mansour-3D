using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RoyalMansour.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AjoutEnumerations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "Reservations",
                type: "nvarchar(15)",
                maxLength: 15,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(15)",
                oldMaxLength: 15,
                oldDefaultValue: "Confirmed");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Units_Theme",
                table: "Units",
                sql: "[Theme] IS NULL OR [Theme] IN (N'Musique',N'Littérature',N'Mode',N'Cinéma')");

            migrationBuilder.AddCheckConstraint(
                name: "CK_RoomCategories_InteriorKit",
                table: "RoomCategories",
                sql: "[InteriorKit] IN (N'deluxe',N'premier',N'juniorDeluxe',N'juniorPremier',N'signature',N'exceptional')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Units_Theme",
                table: "Units");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RoomCategories_InteriorKit",
                table: "RoomCategories");

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "Reservations",
                type: "nvarchar(15)",
                maxLength: 15,
                nullable: false,
                defaultValue: "Confirmed",
                oldClrType: typeof(string),
                oldType: "nvarchar(15)",
                oldMaxLength: 15);
        }
    }
}
