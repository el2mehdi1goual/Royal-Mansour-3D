namespace RoyalMansour.Api.Models;

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string FullName { get; set; } = "";
    public UserRole Role { get; set; } = UserRole.Receptionniste;

    public ICollection<Reservation> HandledReservations { get; set; } = new List<Reservation>();
}
